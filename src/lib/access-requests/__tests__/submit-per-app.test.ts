import { describe, expect, it } from "vitest";

import { requestAsksFuncion, resolveRequestApps } from "@/lib/acceso/catalog";
import {
  buildNoAccessPath,
  resolveNoAccessView,
} from "@/lib/access-requests/no-access";
import {
  checkAccessRequestFuncion,
  parseSubmitAccessRequest,
} from "@/lib/actions/parse/access-requests";

const CATALOG = ["portal", "analytics", "incidencias", "facturacion"];

// A Solicitud belongs to the app it asks for (basket#198). The apps arrive
// from a URL and hidden fields, so anything unknown is dropped; nothing left
// means the person still has to pick.
describe("resolveRequestApps", () => {
  it("keeps the apps the catalog knows, once, case-insensitively", () => {
    expect(resolveRequestApps(["portal", " Facturacion ", "portal"], CATALOG)).toEqual([
      "portal",
      "facturacion",
    ]);
  });

  it("drops unknown apps, leaving nothing to file when none is known", () => {
    expect(resolveRequestApps(["evil", "facturacion"], CATALOG)).toEqual(["facturacion"]);
    expect(resolveRequestApps(["", "evil"], CATALOG)).toEqual([]);
  });
});

describe("resolveNoAccessView", () => {
  const standing = (app: string, holds = false, pending = false) => ({ app, holds, pending });

  it("asks the person to pick when no app was named", () => {
    expect(resolveNoAccessView([])).toEqual({ kind: "pick" });
  });

  it("forwards someone who already holds every app asked for", () => {
    expect(resolveNoAccessView([standing("facturacion", true, true)])).toEqual({
      kind: "forward",
      app: "facturacion",
    });
  });

  it("shows the form for the apps left without a Solicitud", () => {
    expect(
      resolveNoAccessView([standing("portal", true), standing("facturacion")]),
    ).toEqual({ kind: "form", apps: ["facturacion"] });
    expect(
      resolveNoAccessView([standing("portal", false, true), standing("facturacion")]),
    ).toEqual({ kind: "form", apps: ["facturacion"] });
  });

  it("reads as in review once every app left is pending", () => {
    expect(
      resolveNoAccessView([standing("portal", false, true), standing("facturacion", false, true)]),
    ).toEqual({ kind: "pending", apps: ["portal", "facturacion"] });
  });

  it("keeps every app in the path, and none for the picker", () => {
    expect(buildNoAccessPath("facturacion")).toBe("/no-access?app=facturacion");
    expect(buildNoAccessPath(["portal", "facturacion"])).toBe(
      "/no-access?app=portal&app=facturacion",
    );
    expect(buildNoAccessPath([])).toBe("/no-access");
  });
});

describe("Función per app", () => {
  it("is asked only for the portal", () => {
    expect(requestAsksFuncion("portal")).toBe(true);
    expect(requestAsksFuncion("facturacion")).toBe(false);
  });

  it("is required for the portal", () => {
    expect(checkAccessRequestFuncion({ app: "portal", funcion: null })).toEqual({
      ok: false,
      error: "Elegí una función de la lista.",
    });
    expect(checkAccessRequestFuncion({ app: "portal", funcion: "Relator" })).toEqual({
      ok: true,
      funcion: "Relator",
    });
  });

  it("is never stored for another app, even when submitted", () => {
    expect(checkAccessRequestFuncion({ app: "facturacion", funcion: null })).toEqual({
      ok: true,
      funcion: null,
    });
    expect(
      checkAccessRequestFuncion({ app: "facturacion", funcion: "Relator" }),
    ).toEqual({ ok: true, funcion: null });
  });
});

function submitForm(entries: Record<string, string>) {
  const formData = new FormData();
  const values: Record<string, string> = {
    fullName: "Ana Pérez",
    phone: "+5491122334455",
    pais: "AR",
    ciudad: "Córdoba",
    ...entries,
  };
  for (const [key, value] of Object.entries(values)) {
    formData.set(key, value);
  }
  return formData;
}

describe("parseSubmitAccessRequest", () => {
  it("accepts a form without Función and carries every app as submitted", () => {
    const formData = submitForm({ app: "facturacion" });
    formData.append("app", "portal");
    const result = parseSubmitAccessRequest(formData);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.input).toMatchObject({ apps: ["facturacion", "portal"], funcion: null });
    expect(result.input.ciudad).toBe("Córdoba, Argentina");
  });

  it("still rejects a Función outside the list", () => {
    expect(parseSubmitAccessRequest(submitForm({ funcion: "Presidente" }))).toEqual({
      ok: false,
      error: "Elegí una función de la lista.",
    });
  });

  it("still asks for Ciudad and phone for every app", () => {
    expect(
      parseSubmitAccessRequest(submitForm({ app: "facturacion", ciudad: "", pais: "" })).ok,
    ).toBe(false);
    expect(
      parseSubmitAccessRequest(submitForm({ app: "facturacion", phone: "123" })).ok,
    ).toBe(false);
  });
});
