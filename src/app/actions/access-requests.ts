"use server";

import { addFields } from "basket-tv-telemetry/log";
import { eq } from "drizzle-orm";

import {
  checkAccessRequestFuncion,
  parseApproveAccessRequest,
  parseLinkProfileToPerson,
  parseRejectAccessRequest,
  parseSubmitAccessRequest,
} from "@/lib/actions/parse/access-requests";
import { defineAction } from "@/lib/actions/define-action";
import { listCatalogApps } from "@/lib/acceso/accesos";
import { resolveRequestApps } from "@/lib/acceso/catalog";
import { PORTAL_APP } from "@/lib/acceso/portal";
import { buildNoAccessPath } from "@/lib/access-requests/no-access";
import { notifyAccessRequest } from "@/lib/access-requests/notify";
import {
  approvePortalAccessRequest,
  approvePortalAccessRequestMovingFicha,
  rejectInFavorOfExistingAccount,
  rejectPortalAccessRequest,
} from "@/lib/access-requests/portal-approval";
import { submitAccessRequest } from "@/lib/access-requests/requests";
import { clearProfileCache, requireUserContext } from "@/lib/auth";
import {
  requireAccessRequestApprover,
  requireAdmin,
} from "@/lib/auth-access";
import type { AppRole } from "@/lib/database.types";
import { canGrantRole } from "@/lib/roles";
import { writeAudit } from "@/lib/audit";
import { authDb } from "@/lib/db/auth-client";
import { db } from "@/lib/db/client";
import { roles as rolesTable } from "@/lib/db/schema";
import {
  sendCollaboratorInviteEmail,
  sendUseExistingAccountEmail,
} from "@/lib/email/mailer";
import { appEnv } from "@/lib/env";
import { linkProfileToPerson } from "@/lib/people/identity";
import { telemetry } from "@/lib/telemetry";
import { DomainError } from "@/lib/errors";
import { reportError } from "@/lib/log";

type SubmittedRequest = Parameters<typeof submitAccessRequest>[1];

const REQUEST_REVALIDATE_PATHS = [
  "/",
  "/no-access",
  "/notifications/solicitudes",
  "/people",
];

const submit = defineAction({
  name: "submitAccessRequestAction",
  fallbackRedirect: "/no-access",
  authz: requireUserContext,
  parse: parseSubmitAccessRequest,
  revalidate: REQUEST_REVALIDATE_PATHS,
  async run(ctx, input) {
    if (!ctx.userId || !ctx.email) {
      throw new DomainError("Necesitás iniciar sesión para pedir acceso.");
    }

    const catalog = await listCatalogApps();
    const apps = resolveRequestApps(
      input.apps,
      catalog.map((entry) => entry.key),
    );
    const redirectTo = buildNoAccessPath(apps);

    if (apps.length === 0) {
      return { error: "Elegí a qué querés entrar.", redirectTo };
    }

    const requests: Array<Omit<SubmittedRequest, "userId" | "email">> = [];
    for (const app of apps) {
      const funcion = checkAccessRequestFuncion({ app, funcion: input.funcion });

      if (!funcion.ok) {
        return { error: funcion.error, redirectTo };
      }

      requests.push({
        app,
        fullName: input.fullName,
        phone: input.phone,
        funcion: funcion.funcion,
        ciudad: input.ciudad,
        mensaje: input.mensaje,
      });
    }

    const userId = ctx.userId;
    const email = ctx.email;
    // One form, one Solicitud per app: all of them or none.
    const submitted = await authDb.transaction(async (tx) => {
      const rows = [];
      for (const request of requests) {
        rows.push(await submitAccessRequest(tx, { ...request, userId, email }));
      }
      return rows;
    });

    for (const [index, request] of requests.entries()) {
      telemetry.trackServerEvent("access_request_submitted", userId, {
        app: request.app,
        role: request.funcion,
      });

      // The request is persisted; the notification is best-effort on purpose.
      try {
        await notifyAccessRequest({
          ...request,
          appLabel: catalog.find((entry) => entry.key === request.app)?.label ?? request.app,
          email: submitted[index]!.email,
        });
      } catch (error) {
        reportError(error, "submitAccessRequestAction");
      }
    }
    addFields({ access_request: { apps: apps.join(","), count: apps.length } });

    return {
      notice: "Solicitud enviada. Te avisamos por correo cuando se apruebe.",
      redirectTo,
    };
  },
});

export async function submitAccessRequestAction(formData: FormData) {
  await submit(formData);
}

// The portal bell decides portal Solicitudes only: the claim is scoped to the
// portal, so a request for another app can't be settled from here.
const reject = defineAction({
  name: "rejectAccessRequestAction",
  fallbackRedirect: "/grid",
  authz: requireAccessRequestApprover,
  // A permission error surfaces as a notice instead of an unhandled action
  // rejection (mirrors revokePersonAccessAction).
  authzFailureNotice: true,
  parse: parseRejectAccessRequest,
  revalidate: REQUEST_REVALIDATE_PATHS,
  async run(ctx, { requestId }) {
    await rejectPortalAccessRequest({ requestId, deciderId: ctx.userId });

    await writeAudit(ctx, {
      table: "access_requests",
      recordId: requestId,
      action: "UPDATE",
      before: { status: "pendiente" },
      after: { status: "rechazada" },
    });

    return { notice: "Solicitud rechazada." };
  },
});

export async function rejectAccessRequestAction(formData: FormData) {
  await reject(formData);
}

const approve = defineAction({
  name: "approveAccessRequestAction",
  fallbackRedirect: "/grid",
  authz: requireAccessRequestApprover,
  authzFailureNotice: true,
  parse: parseApproveAccessRequest,
  revalidate: REQUEST_REVALIDATE_PATHS,
  async run(
    ctx,
    {
      requestId,
      fullName,
      phone,
      roleId,
      personId,
      mergePersonId,
      requestedTier,
      existingAccount,
    },
  ) {
    // Productores can only mint Externo logins; downgrade anything higher rather
    // than trusting the submitted tier.
    const accessRole: AppRole = canGrantRole(ctx, requestedTier)
      ? requestedTier
      : "collaborator";

    if (roleId) {
      const roleRows = await db
        .select({ id: rolesTable.id })
        .from(rolesTable)
        .where(eq(rolesTable.id, roleId))
        .limit(1);

      if (!roleRows[0]) {
        throw new DomainError("La función elegida ya no existe.");
      }
    }

    if (existingAccount?.resolution === "keepExisting") {
      const kept = await rejectInFavorOfExistingAccount({
        requestId,
        deciderId: ctx.userId,
        existingPersonId: existingAccount.personId,
        accessRole,
      });

      clearProfileCache();

      await writeAudit(ctx, {
        table: "access_requests",
        recordId: requestId,
        action: "UPDATE",
        before: { status: "pendiente" },
        after: {
          status: "rechazada",
          reason: "cuenta existente",
          email: kept.applicantEmail,
          existing_person_id: existingAccount.personId,
          existing_email: kept.existingEmail,
          regranted: kept.regranted,
        },
      });

      let keptNotice = "";
      try {
        await sendUseExistingAccountEmail({
          to: kept.applicantEmail,
          existingEmail: kept.existingEmail,
          loginUrl: `${appEnv.portalBaseUrl}/login`,
        });
      } catch {
        // The mailer reported it.
        keptNotice = " No pudimos enviarle el correo de aviso.";
      }

      return {
        notice: `Solicitud rechazada: va a entrar con ${kept.existingEmail}.${keptNotice}`,
      };
    }

    if (existingAccount?.resolution === "keepNew") {
      const moved = await approvePortalAccessRequestMovingFicha({
        requestId,
        deciderId: ctx.userId,
        actor: ctx,
        fullName,
        phone,
        roleId,
        accessRole,
        existingPersonId: existingAccount.personId,
      });

      clearProfileCache();

      const accessRequest = { app: PORTAL_APP, role: accessRole };
      telemetry.trackServerEvent("access_request_approved", ctx.userId, accessRequest);
      addFields({ access_request: accessRequest });

      await writeAudit(ctx, {
        table: "access_requests",
        recordId: requestId,
        action: "UPDATE",
        before: { status: "pendiente" },
        after: {
          status: "aprobada",
          email: moved.email,
          full_name: fullName,
          phone,
          role_id: roleId,
          access_role: accessRole,
          profile_id: moved.profileId,
          person_id: moved.personId,
          moved_from_auth_user_id: moved.retiredAuthUserId,
        },
      });

      let movedNotice = "";
      try {
        await sendCollaboratorInviteEmail({
          to: moved.email,
          loginUrl: `${appEnv.portalBaseUrl}/login`,
        });
      } catch {
        // The mailer reported it.
        movedNotice = " No pudimos enviarle el correo de aviso.";
      }

      return {
        notice: `Solicitud aprobada: la ficha pasó a ${moved.email}.${movedNotice}`,
      };
    }

    const result = await approvePortalAccessRequest({
      requestId,
      deciderId: ctx.userId,
      actor: ctx,
      fullName,
      phone,
      roleId,
      personId,
      mergePersonId,
      accessRole,
    });

    clearProfileCache();

    const accessRequest = { app: PORTAL_APP, role: accessRole };
    telemetry.trackServerEvent("access_request_approved", ctx.userId, accessRequest);
    addFields({ access_request: accessRequest });

    await writeAudit(ctx, {
      table: "access_requests",
      recordId: requestId,
      action: "UPDATE",
      before: { status: "pendiente" },
      after: {
        status: "aprobada",
        email: result.email,
        full_name: fullName,
        phone,
        role_id: roleId,
        access_role: accessRole,
        profile_id: result.profileId,
        person_id: result.personId,
        merged_person_id: mergePersonId,
      },
    });

    // The approval is committed: a failing invite must not undo it.
    let emailNotice = "";
    try {
      await sendCollaboratorInviteEmail({
        to: result.email,
        loginUrl: `${appEnv.portalBaseUrl}/login`,
      });
    } catch {
      // The mailer reported it.
      emailNotice = " No pudimos enviarle el correo de aviso.";
    }

    return { notice: `Solicitud aprobada.${emailNotice}` };
  },
});

export async function approveAccessRequestAction(formData: FormData) {
  await approve(formData);
}

// Resolves one row of the 0034 backfill review list: link a cuenta to the ficha
// an admin confirms is the same person (D-09). Admin-only — the review list
// lives on an admin-only page.
const link = defineAction({
  name: "linkProfileToPersonAction",
  fallbackRedirect: "/notifications/solicitudes",
  authz: requireAdmin,
  authzFailureNotice: true,
  parse: parseLinkProfileToPerson,
  revalidate: REQUEST_REVALIDATE_PATHS,
  async run(ctx, { profileId, personId }) {
    await linkProfileToPerson(db, { profileId, personId, actor: ctx });

    await writeAudit(ctx, {
      table: "people",
      recordId: personId,
      action: "UPDATE",
      before: null,
      after: { id: personId, profile_id: profileId },
    });

    clearProfileCache();

    return { notice: "Cuenta vinculada a la ficha." };
  },
});

export async function linkProfileToPersonAction(formData: FormData) {
  await link(formData);
}
