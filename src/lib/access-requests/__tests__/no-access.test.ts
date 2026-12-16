import { afterEach, describe, expect, it, vi } from "vitest";

import { reportNoAccess } from "@/lib/access-requests/no-access";
import { reportAuthEvent } from "@/lib/telemetry";

vi.mock("@/lib/telemetry", () => ({ reportAuthEvent: vi.fn() }));

describe("reportNoAccess", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it.each(["form", "pending"] as const)(
    "reports no_access once per app asked for, with the user id (%s)",
    (kind) => {
      reportNoAccess({ userId: "user-test-1", view: { kind, apps: ["portal", "facturacion"] } });

      expect(vi.mocked(reportAuthEvent)).toHaveBeenCalledTimes(2);
      expect(vi.mocked(reportAuthEvent)).toHaveBeenCalledWith({
        type: "no_access",
        userId: "user-test-1",
        app: "facturacion",
        detail: { view: kind },
      });
    },
  );

  it("reports the picker without an app", () => {
    reportNoAccess({ userId: "user-test-1", view: { kind: "pick" } });

    expect(vi.mocked(reportAuthEvent)).toHaveBeenCalledWith({
      type: "no_access",
      userId: "user-test-1",
      app: null,
      detail: { view: "pick" },
    });
  });

  it("reports nothing when the person holds the app and is sent on", () => {
    reportNoAccess({ userId: "user-test-1", view: { kind: "forward", app: "portal" } });

    expect(vi.mocked(reportAuthEvent)).not.toHaveBeenCalled();
  });
});
