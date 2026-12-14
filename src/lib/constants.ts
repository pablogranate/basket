import type { AppRole, Database } from "@/lib/database.types";
import { BUSINESS_LABELS, PRODUCT_COPY } from "@/lib/copy";
import { isDevEnvironmentHost, stripDevLabel, withDevLabel } from "@/lib/environment";
import { can } from "@/lib/roles";

export const APP_NAME = PRODUCT_COPY.appName;
export const APP_PORTAL_LABEL = PRODUCT_COPY.portalLabel;
export const PRODUCTION_SHORT_LABEL = BUSINESS_LABELS.productionShort;
export const RESPONSIBLE_DISPLAY_LABEL = BUSINESS_LABELS.responsible;
export const RELATOS_DISPLAY_LABEL = BUSINESS_LABELS.relatos;
export const DEFAULT_TIMEZONE =
  process.env.NEXT_PUBLIC_APP_TIMEZONE ?? "America/Bogota";
export const DEFAULT_MATCH_DURATION_MINUTES = 150;
export const ADMIN_DEFAULT_DASHBOARD_HREF = "/grid";
export const COLLABORATOR_DEFAULT_DASHBOARD_HREF = "/mi-jornada";

// Where a Partido came from (ADR 0013). The Grilla sync only creates, patches
// and deletes `grilla` rows; a `manual` one, made by hand in the portal or in
// incidencias, is never touched by it.
export const MATCH_SOURCES = ["grilla", "manual"] as const;

export type MatchSource = (typeof MATCH_SOURCES)[number];

export const MATCH_STATUS_OPTIONS: Database["public"]["Enums"]["match_status"][] =
  ["Pendiente", "Confirmado", "Realizado"];

export const PRODUCTION_MODE_OPTIONS = [
  "Encoder",
  "Offtube Remoto",
  "En Cancha",
  "Envio FDC/TYC",
  "Envio FDC/DTV",
] as const;

export const COMMENTARY_PLAN_OPTIONS = [
  "Relatos en Cancha",
  "Offtube Remoto",
] as const;

export type ProductionModeOption = (typeof PRODUCTION_MODE_OPTIONS)[number];

const PRODUCTION_MODE_ALIASES = new Map<string, ProductionModeOption>([
  ["cancha", "En Cancha"],
]);

export function normalizeProductionMode(
  value: string | null | undefined,
): ProductionModeOption | null {
  const normalized = value?.trim();

  if (!normalized) {
    return null;
  }

  const exactOption = PRODUCTION_MODE_OPTIONS.find(
    (option) => option.toLowerCase() === normalized.toLowerCase(),
  );

  if (exactOption) {
    return exactOption;
  }

  return PRODUCTION_MODE_ALIASES.get(normalized.toLowerCase()) ?? null;
}

export function getProductionModeLabel(value: string | null | undefined) {
  const normalized = normalizeProductionMode(value);

  if (normalized) {
    return normalized;
  }

  return value?.trim() ?? "";
}

export function normalizeCommentaryPlan(
  value: string | null | undefined,
): (typeof COMMENTARY_PLAN_OPTIONS)[number] | "" {
  const normalized = value?.trim();

  if (!normalized) {
    return "";
  }

  return (
    COMMENTARY_PLAN_OPTIONS.find(
      (option) => option.toLowerCase() === normalized.toLowerCase(),
    ) ?? ""
  );
}

const COLLABORATOR_ALLOWED_DASHBOARD_PREFIXES = ["/mi-jornada"] as const;

const PRODUCTOR_DENIED_DASHBOARD_PREFIXES = [
  "/roles",
  "/settings",
  "/notifications",
] as const;

function matchesPrefix(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

// Path gating is role-only by design: it runs after requireAccess has already
// bounced hasAccess:false contexts, and client nav components only hold the
// role. Everything else should ask can(ctx, ...) directly.
function asActor(role?: AppRole | null) {
  return role ? { role, hasAccess: true } : null;
}

export function hasFullDashboardAccessRole(role?: AppRole | null) {
  return can(asActor(role), "dashboard.full");
}

export function isAdminDashboardRole(role?: AppRole | null) {
  return can(asActor(role), "admin");
}

export function isCollaboratorLimitedRole(role?: AppRole | null) {
  return !hasFullDashboardAccessRole(role);
}

export function isDashboardPathAllowedForRole(
  pathname: string,
  role?: AppRole | null,
) {
  if (isAdminDashboardRole(role)) {
    return true;
  }

  if (hasFullDashboardAccessRole(role)) {
    return !PRODUCTOR_DENIED_DASHBOARD_PREFIXES.some((prefix) =>
      matchesPrefix(pathname, prefix),
    );
  }

  return COLLABORATOR_ALLOWED_DASHBOARD_PREFIXES.some((prefix) =>
    matchesPrefix(pathname, prefix),
  );
}

export function isDashboardNavHrefAllowedForRole(
  href: string,
  role?: AppRole | null,
) {
  return isDashboardPathAllowedForRole(href, role);
}

export function getDefaultDashboardHrefForRole(role?: AppRole | null) {
  if (hasFullDashboardAccessRole(role)) {
    return ADMIN_DEFAULT_DASHBOARD_HREF;
  }

  return COLLABORATOR_DEFAULT_DASHBOARD_HREF;
}

const BASKET_APP_DOMAIN = "basket-app.com";
const LOCAL_BASKET_APP_DOMAIN = "basket-app.localhost";
const BASKET_APP_DOMAINS = [BASKET_APP_DOMAIN, LOCAL_BASKET_APP_DOMAIN];

function isWithinDomain(hostname: string, domain: string) {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function isAllowedAbsoluteOrigin(url: URL) {
  if (url.username || url.password) {
    return false;
  }

  if (url.protocol === "https:") {
    return (
      isWithinDomain(url.hostname, BASKET_APP_DOMAIN) ||
      isWithinDomain(url.hostname, LOCAL_BASKET_APP_DOMAIN)
    );
  }

  return (
    url.protocol === "http:" &&
    isWithinDomain(url.hostname, LOCAL_BASKET_APP_DOMAIN)
  );
}

const MAX_DECODE_PASSES = 3;
const SAME_ORIGIN_PROBE = "https://same-origin.invalid";

// Fully percent-decodes, so encoded slashes, backslashes and control
// characters are judged the way a lenient browser or proxy would read them.
function decodeRepeatedly(raw: string): string | null {
  let current = raw;

  for (let pass = 0; pass < MAX_DECODE_PASSES; pass += 1) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return null;
    }

    if (next === current) {
      return current;
    }
    current = next;
  }

  return current;
}

function hasBackslashOrControlChar(value: string) {
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (char === "\\" || code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

function hasUnsafeRedirectChars(raw: string) {
  if (/\s/.test(raw) || hasBackslashOrControlChar(raw)) {
    return true;
  }

  const decoded = decodeRepeatedly(raw);
  return decoded === null || hasBackslashOrControlChar(decoded);
}

export function sanitizeRelativePath(raw?: string | null): string | null {
  if (!raw || !raw.startsWith("/") || hasUnsafeRedirectChars(raw)) {
    return null;
  }

  const decoded = decodeRepeatedly(raw);
  if (!decoded || decoded.startsWith("//")) {
    return null;
  }

  const resolved = new URL(raw, SAME_ORIGIN_PROBE);
  return resolved.origin === SAME_ORIGIN_PROBE ? raw : null;
}

export function sanitizeRedirectTo(raw?: string | null): string | null {
  if (!raw) {
    return null;
  }

  if (raw.startsWith("/")) {
    return sanitizeRelativePath(raw);
  }

  if (hasUnsafeRedirectChars(raw)) {
    return null;
  }

  try {
    return isAllowedAbsoluteOrigin(new URL(raw)) ? raw : null;
  } catch {
    return null;
  }
}

const APEX_HOSTS = new Set(["basket-app.com", "basket-app.localhost"]);

// The public host of the request. After a Server Action redirect, Next renders
// the target through an internal fetch to localhost that drops Host but keeps
// x-forwarded-host (set by Next from the original Host), so read that first.
export function getRequestHost(requestHeaders: Pick<Headers, "get">) {
  const forwarded = requestHeaders.get("x-forwarded-host")?.split(",")[0]?.trim();
  return forwarded || requestHeaders.get("host") || "";
}

export function isApexHost(host: string) {
  const hostname = host.split(":")[0];
  return APEX_HOSTS.has(hostname);
}

// An explicit target (the page the login interrupted) wins; otherwise the apex
// directory, which forwards to the person's only app. Off basket-app hosts
// there is no apex: portal `/` forwards by role.
export function resolvePostLoginDestination({
  redirectTo,
  apexUrl,
}: {
  redirectTo?: string | null;
  apexUrl: string | null;
}): string {
  return sanitizeRedirectTo(redirectTo) ?? apexUrl ?? "/";
}

export function buildSiblingAppUrl(host: string, subdomain: string) {
  const [hostname, port] = host.split(":");
  const isLocal = hostname === "localhost" || hostname.endsWith(".localhost");
  const protocol = isLocal ? "http" : "https";
  const suffix = isLocal && port ? `:${port}` : "";
  return `${protocol}://${subdomain}.${hostname}${suffix}`;
}

// Resolve the apex landing URL from the current request host. Returns null for
// unrecognized hosts (raw IP, preview domains) so callers never render a broken
// link. Mirrors buildSiblingAppUrl's local-vs-prod protocol/port handling.
export function buildApexUrl(host: string): string | null {
  // The Entorno de desarrollo has no Lanzador: the apex is production's.
  return isDevEnvironmentHost(host) ? null : findApexUrl(host);
}

function findApexUrl(host: string): string | null {
  const [hostname, port] = host.split(":");
  const apex = BASKET_APP_DOMAINS.find(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
  if (!apex) {
    return null;
  }
  const isLocal = apex.endsWith(".localhost") || apex === "localhost";
  const protocol = isLocal ? "http" : "https";
  const suffix = isLocal && port ? `:${port}` : "";
  return `${protocol}://${apex}${suffix}`;
}

// One app's origin from any basket-app host (apex or a sibling subdomain), so
// a portal page can link to facturación without building
// facturacion.portal.basket-app.com. Null for unrecognized hosts.
// From the Entorno de desarrollo, links stay in it (dev.<app>.basket-app.com).
export function buildAppUrlFromAnyHost(host: string, subdomain: string): string | null {
  const apexUrl = findApexUrl(stripDevLabel(host));

  if (!apexUrl) {
    return null;
  }

  const url = new URL(apexUrl);
  url.hostname = `${subdomain}.${url.hostname}`;
  return isDevEnvironmentHost(host) ? withDevLabel(url.origin) : url.origin;
}

export type ApexDestination<App extends string = string> =
  | { kind: "redirect"; path: string }
  | { kind: "render-landing" }
  | { kind: "open-app"; app: App }
  | { kind: "request-access" };

// `apps` is what the directory would list (launcherApps). A directory with one
// app is a detour and an empty one a dead end, so both skip it; super admins
// always get it, it holds their users section.
export function resolveApexDestination<App extends string>({
  hasSession,
  superAdmin = false,
  apps = [],
}: {
  hasSession: boolean;
  superAdmin?: boolean;
  apps?: ReadonlyArray<App>;
}): ApexDestination<App> {
  if (!hasSession) {
    return { kind: "redirect", path: "/login" };
  }

  if (superAdmin || apps.length >= 2) {
    return { kind: "render-landing" };
  }

  const [only] = apps;
  return only ? { kind: "open-app", app: only } : { kind: "request-access" };
}

// The users section (ADR 0010) exists on the apex only; everywhere else it is
// a 404 so the route is invisible off basket-app.com.
export const USUARIOS_PATH = "/usuarios";

// The one sign-out path (#203). A full navigation, never a server action: an
// action's redirect renders with the request's old cookies, which the
// cookieCache still accepts.
export const LOGOUT_PATH = "/logout";

export function isUsuariosPath(pathname: string) {
  return pathname === USUARIOS_PATH || pathname.startsWith(`${USUARIOS_PATH}/`);
}

export type UsuariosDestination =
  | { kind: "not-found" }
  | { kind: "redirect"; path: string }
  | { kind: "allow" };

// Host first, so a non-apex host never reveals whether the caller would pass.
export function resolveUsuariosDestination({
  host,
  hasSession,
  superAdmin,
}: {
  host: string;
  hasSession: boolean;
  superAdmin: boolean;
}): UsuariosDestination {
  if (!isApexHost(host)) {
    return { kind: "not-found" };
  }

  if (!hasSession) {
    return { kind: "redirect", path: "/login" };
  }

  if (!superAdmin) {
    return { kind: "redirect", path: "/no-access" };
  }

  return { kind: "allow" };
}

export const ROLE_SEED = [
  { name: "Responsable", category: "Coordinacion", sortOrder: 10 },
  { name: "Realizador", category: "Produccion", sortOrder: 20 },
  { name: "Operador de Control", category: "Produccion", sortOrder: 30 },
  { name: "Operador de Grafica", category: "Produccion", sortOrder: 35 },
  { name: "Soporte tecnico", category: "Produccion", sortOrder: 40 },
  { name: "Productor", category: "Produccion", sortOrder: 50 },
  { name: "Relator", category: "Talento", sortOrder: 60 },
  { name: "Comentario 1", category: "Talento", sortOrder: 70 },
  { name: "Comentario 2", category: "Talento", sortOrder: 80 },
  { name: "Campo", category: "Talento", sortOrder: 90 },
  { name: "Encoder", category: "Transmision", sortOrder: 100 },
  { name: "Ingenieria", category: "Transmision", sortOrder: 110 },
  { name: "Camara 1", category: "Camaras", sortOrder: 120 },
  { name: "Camara 2", category: "Camaras", sortOrder: 130 },
  { name: "Camara 3", category: "Camaras", sortOrder: 140 },
  { name: "Camara 4", category: "Camaras", sortOrder: 150 },
  { name: "Camara 5", category: "Camaras", sortOrder: 160 },
] as const;

export const ROLE_CATEGORY_ORDER = [
  "Coordinacion",
  "Produccion",
  "Talento",
  "Transmision",
  "Camaras",
] as const;

// The transmission reports live in incidencias; the portal nav links out to them.
export const INCIDENCIAS_REPORTES_URL = "https://incidencias.basket-app.com/reportes";
