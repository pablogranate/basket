import type { UserContext } from "@/lib/auth";
import { isDashboardPathAllowedForRole } from "@/lib/constants";
import { DomainError } from "@/lib/errors";

export type DashboardReader = Pick<UserContext, "userId" | "hasAccess" | "role">;

export const DASHBOARD_READ_DENIED_MESSAGE =
  "No tenes permisos para ver esta seccion.";

export type DashboardReadDecision = "allowed" | "no_session" | "no_access" | "forbidden_path";

export function decideDashboardRead(
  reader: DashboardReader,
  path: string,
): DashboardReadDecision {
  if (!reader.userId) {
    return "no_session";
  }

  if (!reader.hasAccess) {
    return "no_access";
  }

  return isDashboardPathAllowedForRole(path, reader.role)
    ? "allowed"
    : "forbidden_path";
}

export function canReadDashboardPath(reader: DashboardReader, path: string) {
  return decideDashboardRead(reader, path) === "allowed";
}

// Loaders call this before touching the DB, so a dashboard dataset never leaves
// the server for someone the layout would have turned away.
export function assertDashboardRead(reader: DashboardReader, path: string) {
  if (!canReadDashboardPath(reader, path)) {
    throw new DomainError(DASHBOARD_READ_DENIED_MESSAGE);
  }
}
