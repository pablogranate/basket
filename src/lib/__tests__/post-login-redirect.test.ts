import { describe, expect, it } from "vitest";

import {
  resolvePostLoginDestination,
  sanitizeRedirectTo,
  sanitizeRelativePath,
} from "@/lib/constants";
import { sanitizeRedirectTo as sanitizeActionRedirect } from "@/lib/search-params";

describe("sanitizeRedirectTo", () => {
  it("keeps a relative in-app path but rejects an external absolute URL", () => {
    expect(sanitizeRedirectTo("/grid")).toBe("/grid");
    expect(sanitizeRedirectTo("https://evil.com/phish")).toBeNull();
  });

  it("allows absolute URLs within the basket-app domain", () => {
    expect(sanitizeRedirectTo("https://basket-app.com/")).toBe(
      "https://basket-app.com/",
    );
    expect(sanitizeRedirectTo("https://analytics.basket-app.com/x")).toBe(
      "https://analytics.basket-app.com/x",
    );
  });

  // Session readers send unauthenticated visitors to the portal login and back
  // to the page they asked for (ADR 0009); the round-trip must survive the gate.
  it.each([
    "https://op.basket-app.com/clubs?tab=activos",
    "https://incidencias.basket-app.com/partidos/123",
    "http://op.basket-app.localhost:3006/",
    "http://incidencias.basket-app.localhost:3002/reportes",
  ])("accepts the ops hub and incidencias hosts as login round-trip targets: %s", (target) => {
    expect(sanitizeRedirectTo(target)).toBe(target);
  });

  it("rejects protocol-relative and javascript URLs", () => {
    expect(sanitizeRedirectTo("//evil.com")).toBeNull();
    expect(sanitizeRedirectTo("javascript:alert(1)")).toBeNull();
  });

  it("rejects look-alike domains that merely contain the base host", () => {
    expect(sanitizeRedirectTo("https://basket-app.com.evil.com/")).toBeNull();
    expect(sanitizeRedirectTo("https://notbasket-app.com/")).toBeNull();
  });

  it.each([
    "/\\evil.com",
    "/\\/evil.com",
    "/%5Cevil.com",
    "/%5C%5Cevil.com",
    "/%2F/evil.com",
    "/%2f%2fevil.com",
    "/%252F%252Fevil.com",
    "/%09/evil.com",
    "/\t/evil.com",
    "/%0d%0a/evil.com",
    "/ /evil.com",
    " /grid",
    "/grid%E0%A4%A",
  ])("rejects a path that could leave the origin: %j", (target) => {
    expect(sanitizeRedirectTo(target)).toBeNull();
    expect(sanitizeRelativePath(target)).toBeNull();
  });

  it("keeps ordinary paths with encoded query values", () => {
    expect(sanitizeRedirectTo("/people?q=juan%20perez&tab=1")).toBe(
      "/people?q=juan%20perez&tab=1",
    );
    expect(sanitizeRedirectTo("/match/abc#notas")).toBe("/match/abc#notas");
  });

  it("rejects plain http, credentials and unsafe characters on absolute URLs", () => {
    expect(sanitizeRedirectTo("http://portal.basket-app.com/grid")).toBeNull();
    expect(sanitizeRedirectTo("https://user@portal.basket-app.com/")).toBeNull();
    expect(sanitizeRedirectTo("https://evil.com\\@portal.basket-app.com/")).toBeNull();
    expect(sanitizeRedirectTo("https://portal.basket-app.com/%0d%0aSet-Cookie:x")).toBeNull();
  });

  it("treats missing input as no redirect", () => {
    expect(sanitizeRedirectTo(undefined)).toBeNull();
    expect(sanitizeRedirectTo("")).toBeNull();
  });
});

const APEX_LANDING = "https://basket-app.com/";

describe("resolvePostLoginDestination", () => {
  it("honors a safe explicit target over the apex", () => {
    expect(
      resolvePostLoginDestination({ redirectTo: "/mi-jornada/m1/reportar", apexUrl: APEX_LANDING }),
    ).toBe("/mi-jornada/m1/reportar");
    expect(
      resolvePostLoginDestination({
        redirectTo: "https://facturacion.basket-app.com/admin",
        apexUrl: APEX_LANDING,
      }),
    ).toBe("https://facturacion.basket-app.com/admin");
  });

  // basket#199: the directory, never a role dashboard.
  it("defaults to the apex directory when there is no safe target", () => {
    expect(resolvePostLoginDestination({ redirectTo: null, apexUrl: APEX_LANDING })).toBe(APEX_LANDING);
    expect(
      resolvePostLoginDestination({ redirectTo: "https://evil.com", apexUrl: APEX_LANDING }),
    ).toBe(APEX_LANDING);
  });

  it("falls back to portal / off the basket-app hosts, where there is no apex", () => {
    expect(resolvePostLoginDestination({ redirectTo: null, apexUrl: null })).toBe("/");
  });
});

describe("action redirect targets", () => {
  it("falls back when the target could leave the origin", () => {
    expect(sanitizeActionRedirect("/\\evil.com", "/grid")).toBe("/grid");
    expect(sanitizeActionRedirect("//evil.com", "/grid")).toBe("/grid");
    expect(sanitizeActionRedirect("https://evil.com", "/grid")).toBe("/grid");
    expect(sanitizeActionRedirect("/people?tab=2", "/grid")).toBe("/people?tab=2");
  });
});
