import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ChevronLeft, Clock3, LogOut, ShieldAlert, Video } from "lucide-react";

import { AccessRequestForm } from "@/components/access-requests/access-request-form";
import { AppPickerClient } from "@/components/access-requests/app-picker-client";
import { PageMessage } from "@/components/ui/page-message";
import {
  getEffectiveAccess,
  listCatalogApps,
  listEffectiveAccessForUser,
} from "@/lib/acceso/accesos";
import {
  appSubdomain,
  launcherApps,
  pickableRequestLabel,
  requestAsksFuncion,
  resolveRequestApps,
} from "@/lib/acceso/catalog";
import { PORTAL_APP } from "@/lib/acceso/portal";
import {
  reportNoAccess,
  resolveNoAccessView,
  type NoAccessView,
} from "@/lib/access-requests/no-access";
import { getOwnAccessRequest } from "@/lib/access-requests/requests";
import { getUserContext } from "@/lib/auth";
import {
  APP_NAME,
  buildApexUrl,
  buildAppUrlFromAnyHost,
  getDefaultDashboardHrefForRole,
  getRequestHost,
  LOGOUT_PATH,
} from "@/lib/constants";
import { authDb } from "@/lib/db/auth-client";
import { parseNotice } from "@/lib/search-params";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// The Solicitud form for every app (the portal is the only auth server, ADR
// 0009). `?app=` (repeatable) comes from the sibling that sent the person
// here or from the picker; it only picks which Solicitudes to show or file,
// never what anyone may enter. Without it, the person picks.
export default async function NoAccessPage({ searchParams }: PageProps) {
  const context = await getUserContext();

  if (!context.userId) {
    redirect("/login");
  }

  const userId = context.userId;
  const resolvedSearchParams = await searchParams;
  const { intent, notice } = parseNotice(resolvedSearchParams);
  const catalog = await listCatalogApps();
  const asked = resolvedSearchParams.app;
  const apps = resolveRequestApps(
    asked === undefined ? [] : typeof asked === "string" ? [asked] : asked,
    catalog.map((entry) => entry.key),
  );
  const labelOf = (app: string) =>
    pickableRequestLabel(app) ?? catalog.find((entry) => entry.key === app)?.label ?? app;

  const [standings, access] = await Promise.all([
    Promise.all(
      apps.map(async (app) => {
        const [holds, own] = await Promise.all([
          app === PORTAL_APP
            ? context.hasAccess
            : getEffectiveAccess(userId, app).then(Boolean),
          getOwnAccessRequest(authDb, { userId, app }),
        ]);
        return { app, holds, pending: own.pending, request: own.request };
      }),
    ),
    listEffectiveAccessForUser(userId),
  ]);
  const view = resolveNoAccessView(standings);
  reportNoAccess({ userId, view });
  const host = getRequestHost(await headers());

  if (view.kind === "forward") {
    redirect(
      view.app === PORTAL_APP
        ? getDefaultDashboardHrefForRole(context.role)
        : (buildAppUrlFromAnyHost(host, appSubdomain(view.app)) ?? "/"),
    );
  }

  const shownApps = view.kind === "pick" ? [] : view.apps;
  const request =
    view.kind === "pending"
      ? (standings.find((standing) => standing.pending)?.request ?? null)
      : null;
  const appsLabel = shownApps.map(labelOf).join(" y ");
  // Asking for some apps never hides the others: the directory lists them.
  const holdsOtherApps = launcherApps({
    hasPortalAccess: context.hasAccess,
    apps: access.map((row) => row.app),
  }).some((held) => !apps.includes(held));
  const directoryUrl = holdsOtherApps ? buildApexUrl(host) : null;
  const canChange =
    view.kind === "form" && shownApps.every((app) => pickableRequestLabel(app));

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-6 py-8">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[var(--foreground)] text-white">
            <Video className="size-5" />
          </div>
          <p className="text-xl font-extrabold tracking-tight text-[var(--foreground)]">
            {APP_NAME}
          </p>
        </div>

        <div className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-7 text-center shadow-[0_12px_34px_rgba(28,13,16,0.05)] sm:p-8">
          {canChange ? (
            <a
              href="/no-access"
              className="-mt-2 mb-4 flex items-center gap-1 text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              <ChevronLeft className="size-4" />
              Cambiar
            </a>
          ) : null}

          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            {view.kind === "pending" ? (
              <Clock3 className="size-7" />
            ) : (
              <ShieldAlert className="size-7" />
            )}
          </div>

          <h1 className="text-[1.6rem] font-black leading-tight tracking-tight text-[var(--foreground)]">
            {headingFor(view, appsLabel)}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            {subheadingFor(view, shownApps, appsLabel)}
          </p>

          <div className="mt-5 text-left">
            <PageMessage intent={intent} message={notice} />
          </div>

          {view.kind === "pick" ? (
            <div className="mt-5">
              <AppPickerClient />
            </div>
          ) : null}

          {view.kind === "pending" && request ? (
            <dl className="mt-5 space-y-2 rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--background-soft)] px-4 py-3 text-left text-sm">
              <PendingRow label="Aplicación" value={appsLabel} />
              <PendingRow label="Nombre" value={request.full_name} />
              <PendingRow label="Correo" value={request.email} />
              <PendingRow label="Teléfono" value={request.phone} />
              {request.funcion ? (
                <PendingRow label="Función" value={request.funcion} />
              ) : null}
              {request.ciudad ? (
                <PendingRow label="Ciudad" value={request.ciudad} />
              ) : null}
              {request.mensaje ? (
                <PendingRow label="Mensaje" value={request.mensaje} />
              ) : null}
            </dl>
          ) : null}

          {view.kind === "form" ? (
            <div className="mt-5">
              <AccessRequestForm
                email={context.email ?? ""}
                apps={view.apps}
                asksFuncion={view.apps.some(requestAsksFuncion)}
              />
            </div>
          ) : null}

          <div className="mt-6 flex flex-col items-center gap-3">
            {directoryUrl ? (
              <a
                href={directoryUrl}
                className="text-sm font-semibold text-[var(--accent)] hover:underline"
              >
                Ir a mis aplicaciones
              </a>
            ) : null}
            <a
              href={LOGOUT_PATH}
              className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[var(--panel-radius)] border border-[var(--border)] bg-[var(--foreground)] text-[15px] font-bold text-white transition hover:opacity-90"
            >
              <LogOut className="size-5" />
              Cerrar sesión
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function headingFor(view: NoAccessView, appsLabel: string): string {
  if (view.kind === "pick") {
    return "¿A qué necesitás entrar?";
  }

  if (view.kind === "pending") {
    return view.apps.length > 1 ? "Solicitudes en revisión" : "Solicitud en revisión";
  }

  return `Pedí acceso a ${appsLabel}`;
}

function subheadingFor(
  view: NoAccessView,
  apps: ReadonlyArray<string>,
  appsLabel: string,
): string {
  if (view.kind === "pick") {
    return "Podés elegir una o las dos.";
  }

  const [only] = apps;
  const deciders =
    apps.length > 1
      ? "quien administra cada aplicación"
      : only === PORTAL_APP
        ? "un productor o admin"
        : `un admin de ${appsLabel}`;

  return view.kind === "pending"
    ? `La tiene que aprobar ${deciders}. Te avisamos por correo cuando esté lista.`
    : `Completá tus datos y ${deciders} va a revisar tu solicitud.`;
}

function PendingRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-24 shrink-0 text-xs font-black uppercase tracking-[0.14em] text-[var(--n-500)]">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 font-medium text-[var(--foreground)]">
        {value}
      </dd>
    </div>
  );
}
