import { afterEach, describe, expect, it, vi } from "vitest";

import {
  isSectionAllowedForContext,
  resolveSectionAiContext,
} from "@/lib/ai/section-context";
import { getUserContext } from "@/lib/auth";
import { getGeminiRuntimeConfig } from "@/lib/settings";
import { makeGuestContext, makeUserContext } from "@/test/fixtures/user-context";
import { noParams } from "@/test/fixtures/route-context";

vi.mock("@/lib/auth", () => ({
  getUserContext: vi.fn(),
}));

vi.mock("@/lib/settings", () => ({
  getGeminiRuntimeConfig: vi.fn(),
}));

// Stub the two server-side helpers so the route never touches the DB. The real
// `sectionRefSchema` (from @/lib/ai/section-keys) stays in play, so the route
// validates section refs exactly as it does in production.
vi.mock("@/lib/ai/section-context", () => ({
  isSectionAllowedForContext: vi.fn(),
  resolveSectionAiContext: vi.fn(),
}));

const mockedGetUserContext = vi.mocked(getUserContext);
const mockedGetGeminiRuntimeConfig = vi.mocked(getGeminiRuntimeConfig);
const mockedIsSectionAllowed = vi.mocked(isSectionAllowedForContext);
const mockedResolveContext = vi.mocked(resolveSectionAiContext);

const geminiConfigWithoutKey = {
  apiKey: "",
  model: "gemini-2.5-flash" as const,
  source: "env" as const,
  hasGeminiKey: false,
  hasPersonalGeminiKey: false,
  hasPortalGeminiKey: false,
  hasEnvGeminiKey: false,
};

function buildRequest(body: Record<string, unknown>) {
  return new Request("https://portal.basket-app.test/api/ai/section", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

function refBody(overrides: Record<string, unknown> = {}) {
  return {
    section: "Producción",
    question: "¿Qué partidos hay hoy?",
    contextLabel: "Grilla visible",
    contextRef: { section: "grid", params: {} },
    ...overrides,
  };
}

describe("api/ai/section POST", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a caller without a session (401)", async () => {
    mockedGetUserContext.mockResolvedValue(makeGuestContext());
    const { POST } = await import("../route");

    const response = await POST(buildRequest(refBody()), noParams);

    expect(response.status).toBe(401);
    expect(mockedResolveContext).not.toHaveBeenCalled();
    expect(mockedGetGeminiRuntimeConfig).not.toHaveBeenCalled();
  });

  it("rejects a signed-in caller without the portal Acceso (403)", async () => {
    mockedGetUserContext.mockResolvedValue({
      ...makeUserContext({ role: "admin" }),
      hasAccess: false,
    });
    const { POST } = await import("../route");

    const response = await POST(buildRequest(refBody()), noParams);

    expect(response.status).toBe(403);
    expect(mockedResolveContext).not.toHaveBeenCalled();
    expect(mockedGetGeminiRuntimeConfig).not.toHaveBeenCalled();
  });

  it("rejects a section the caller is not authorized to see (403)", async () => {
    mockedGetUserContext.mockResolvedValue(makeUserContext({ role: "collaborator" }));
    mockedIsSectionAllowed.mockReturnValue(false);
    const { POST } = await import("../route");

    const response = await POST(
      buildRequest(refBody({ contextRef: { section: "people" } })),
      noParams,
    );

    expect(response.status).toBe(403);
    expect(mockedResolveContext).not.toHaveBeenCalled();
    expect(mockedGetGeminiRuntimeConfig).not.toHaveBeenCalled();
  });

  it("rebuilds the context server-side when the section is allowed", async () => {
    mockedGetUserContext.mockResolvedValue(makeUserContext({ role: "editor" }));
    mockedIsSectionAllowed.mockReturnValue(true);
    mockedResolveContext.mockResolvedValue([{ partido: "A vs B" }]);
    mockedGetGeminiRuntimeConfig.mockResolvedValue(geminiConfigWithoutKey);
    const { POST } = await import("../route");

    const response = await POST(buildRequest(refBody()), noParams);

    // No client blob is trusted: the route derived the dataset itself.
    expect(mockedResolveContext).toHaveBeenCalledTimes(1);
    // Missing Gemini key short-circuits to 400 after the rebuild.
    expect(response.status).toBe(400);
  });

  it("rejects a malformed contextRef via the real schema (400)", async () => {
    mockedGetUserContext.mockResolvedValue(makeUserContext({ role: "editor" }));
    const { POST } = await import("../route");

    const response = await POST(
      buildRequest(refBody({ contextRef: { section: "bogus-section" } })),
      noParams,
    );

    expect(response.status).toBe(400);
    expect(mockedIsSectionAllowed).not.toHaveBeenCalled();
    expect(mockedResolveContext).not.toHaveBeenCalled();
  });

  it("still accepts a legacy client-posted context (no contextRef)", async () => {
    mockedGetUserContext.mockResolvedValue(makeUserContext({ role: "editor" }));
    mockedGetGeminiRuntimeConfig.mockResolvedValue(geminiConfigWithoutKey);
    const { POST } = await import("../route");

    const response = await POST(
      buildRequest({
        section: "Incidencias",
        question: "¿Cuántas incidencias hay?",
        contextLabel: "Incidencias visibles",
        context: [{ incidencia: "A" }],
      }),
      noParams,
    );

    expect(mockedIsSectionAllowed).not.toHaveBeenCalled();
    expect(mockedResolveContext).not.toHaveBeenCalled();
    expect(mockedGetGeminiRuntimeConfig).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(400);
  });
});
