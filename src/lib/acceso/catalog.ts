// Sibling apps: the pure half of the Acceso model (CONTEXT.md "Unified auth").
// Dependency-free so parsers and client components import it. Their keys are
// rows of auth_app (ADR 0010); roles live in auth_app_role.
export const SIBLING_APPS = [
  "analytics",
  "incidencias",
  "generator",
  "ops",
  "facturacion",
  "monitor",
  "cashflow",
] as const;

// Users-matrix select value meaning "revoke"; never a catalog role key.
export const NO_ROLE_OPTION = "none";

export type SiblingApp = (typeof SIBLING_APPS)[number];

export function isSiblingApp(value: string): value is SiblingApp {
  return (SIBLING_APPS as ReadonlyArray<string>).includes(value);
}

export const SIBLING_APP_LABELS: Record<SiblingApp, string> = {
  analytics: "Analytics",
  incidencias: "Incidencias",
  generator: "Generador",
  ops: "Operaciones",
  facturacion: "Facturación",
  monitor: "Monitor",
  cashflow: "Cashflow",
};

// What the apex launcher lists for one person: the portal when their Cuenta
// admits them, then each sibling they hold a role in. `apps` comes from
// auth_effective_access, so a super admin already has every app. Someone with
// no app gets an empty list; the apex sends them to the Solicitud form.
export type LauncherApp = "portal" | SiblingApp;

export function launcherApps({
  hasPortalAccess,
  superAdmin = false,
  apps,
}: {
  hasPortalAccess: boolean;
  superAdmin?: boolean;
  apps: ReadonlyArray<string>;
}): LauncherApp[] {
  const siblings = SIBLING_APPS.filter((app) => apps.includes(app));

  if (hasPortalAccess || superAdmin) {
    return ["portal", ...siblings];
  }

  return siblings;
}

// "Volver" and "Elegir aplicación" lead to the apex directory. With fewer than
// two apps there is nothing to choose there, so no app shows them.
export function directoryLinkFor({
  apps,
  apexUrl,
}: {
  apps: ReadonlyArray<LauncherApp>;
  apexUrl: string | null;
}): string | null {
  return apps.length >= 2 ? apexUrl : null;
}

// Subdomains are not always the app key: the ops hub lives at op.
export const APP_SUBDOMAINS: Record<LauncherApp, string> = {
  portal: "portal",
  analytics: "analytics",
  incidencias: "incidencias",
  generator: "generator",
  ops: "op",
  facturacion: "facturacion",
  monitor: "monitor",
  cashflow: "cashflow",
};

export function appSubdomain(app: string): string {
  return APP_SUBDOMAINS[app as LauncherApp] ?? app;
}

// The apps a newcomer picks from on /no-access when nothing named one: they
// can ask for one or both in a single Solicitud form.
export const PICKABLE_REQUEST_APPS = [
  { app: "portal", label: "Portal de producción" },
  { app: "facturacion", label: "Facturación" },
] as const;

export function pickableRequestLabel(app: string): string | null {
  return PICKABLE_REQUEST_APPS.find((entry) => entry.app === app)?.label ?? null;
}

// The apps a Solicitud asks for come from `/no-access?app=` (repeatable) and
// the form's hidden fields, both user-editable: anything the auth_app catalog
// doesn't know is dropped, and an empty list means "ask the person". Never an
// authorization input: every Solicitud still needs an approval.
export function resolveRequestApps(
  raw: ReadonlyArray<string>,
  knownApps: ReadonlyArray<string>,
): string[] {
  const apps = raw.map((value) => value.trim().toLowerCase());
  return [...new Set(apps)].filter((app) => knownApps.includes(app));
}

// Función feeds the portal's grilla and its notification routing; no other app
// asks for it.
export function requestAsksFuncion(app: string): boolean {
  return app === "portal";
}
