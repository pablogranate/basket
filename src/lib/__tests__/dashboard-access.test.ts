import { describe, expect, it, vi } from "vitest";

import { makeGuestContext, makeUserContext } from "@/test/fixtures/user-context";

const dbTouched = vi.fn();

vi.mock("@/lib/db/client", () => ({
  db: new Proxy(
    {},
    {
      get: () => {
        dbTouched();
        throw new Error("the loader reached the DB");
      },
    },
  ),
}));

vi.mock("@/lib/acceso/portal", () => ({ listPortalRolesByUser: vi.fn() }));

import { decideDashboardRead } from "@/lib/dashboard-access";
import {
  type GridFilters,
  getGridData,
  getMatchDetailData,
  getPeopleContactList,
  getPeopleData,
  getRolesData,
} from "@/lib/data/dashboard";

const noAccess = { ...makeUserContext({ role: "admin" }), hasAccess: false };

describe("decideDashboardRead", () => {
  it("lets each role read the paths the layout lets it open", () => {
    expect(decideDashboardRead(makeUserContext({ role: "admin" }), "/roles")).toBe("allowed");
    expect(decideDashboardRead(makeUserContext({ role: "editor" }), "/people")).toBe("allowed");
    expect(decideDashboardRead(makeUserContext({ role: "collaborator" }), "/mi-jornada")).toBe(
      "allowed",
    );
  });

  it("denies a path outside the role, a missing Acceso and a missing session", () => {
    expect(decideDashboardRead(makeUserContext({ role: "editor" }), "/roles")).toBe(
      "forbidden_path",
    );
    expect(decideDashboardRead(makeUserContext({ role: "collaborator" }), "/people")).toBe(
      "forbidden_path",
    );
    expect(decideDashboardRead(noAccess, "/grid")).toBe("no_access");
    expect(decideDashboardRead(makeGuestContext(), "/grid")).toBe("no_session");
  });
});

const GRID_FILTERS = {} as GridFilters;

describe("dashboard loaders", () => {
  const collaborator = makeUserContext({ role: "collaborator" });

  it.each([
    ["getGridData", () => getGridData(collaborator, GRID_FILTERS)],
    ["getMatchDetailData", () => getMatchDetailData(collaborator, "x")],
    ["getPeopleData", () => getPeopleData(collaborator)],
    ["getPeopleContactList", () => getPeopleContactList(collaborator)],
    ["getRolesData", () => getRolesData(makeUserContext({ role: "editor" }))],
    ["getPeopleData without Acceso", () => getPeopleData(noAccess)],
    ["getPeopleData without session", () => getPeopleData(makeGuestContext())],
  ])("%s refuses a reader the dashboard would turn away", async (_name, load) => {
    await expect(load()).rejects.toThrow("No tenes permisos para ver esta seccion.");
    expect(dbTouched).not.toHaveBeenCalled();
  });
});
