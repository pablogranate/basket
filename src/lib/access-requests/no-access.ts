import { reportAuthEvent } from "@/lib/telemetry";

// What /no-access shows for the apps asked for (`?app=`, repeatable). No app
// means nobody named one: the person picks. Apps the person already holds
// drop out; any app left without a Solicitud gets the form, and once every
// app left is pending the page reads as "in review". Pending-ness is the
// lifecycle module's call (getOwnAccessRequest), never a status comparison.
export type AppStanding = { app: string; holds: boolean; pending: boolean };

export type NoAccessView =
  | { kind: "pick" }
  | { kind: "forward"; app: string }
  | { kind: "pending"; apps: string[] }
  | { kind: "form"; apps: string[] };

export function resolveNoAccessView(standings: ReadonlyArray<AppStanding>): NoAccessView {
  const [first] = standings;

  if (!first) {
    return { kind: "pick" };
  }

  const open = standings.filter((standing) => !standing.holds);
  const toAsk = open.filter((standing) => !standing.pending).map((standing) => standing.app);

  if (toAsk.length > 0) {
    return { kind: "form", apps: toAsk };
  }

  if (open.length > 0) {
    return { kind: "pending", apps: open.map((standing) => standing.app) };
  }

  return { kind: "forward", app: first.app };
}

export function buildNoAccessPath(apps: string | ReadonlyArray<string>): string {
  const query = new URLSearchParams();
  for (const app of typeof apps === "string" ? [apps] : apps) {
    query.append("app", app);
  }
  const search = query.toString();
  return search ? `/no-access?${search}` : "/no-access";
}

// A hit on /no-access is friction (basket-telemetry SPEC §11.5): report it
// with each app asked for and who asked, unless the person is sent on.
export function reportNoAccess({
  userId,
  view,
}: {
  userId: string;
  view: NoAccessView;
}): void {
  if (view.kind === "forward") {
    return;
  }

  const apps = view.kind === "pick" ? [null] : view.apps;
  for (const app of apps) {
    reportAuthEvent({ type: "no_access", userId, app, detail: { view: view.kind } });
  }
}
