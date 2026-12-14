"use server";

import { withActionLog } from "basket-tv-telemetry/next";
import { revalidatePath } from "next/cache";

import { eq } from "drizzle-orm";

import {
  getRedirectTarget,
  redirectWithNotice,
  rethrowNavigationError,
} from "@/app/actions/helpers";
import { defineAction } from "@/lib/actions/define-action";
import {
  parseFichaPair,
  parsePersonId,
  parseUpdatePersonAccessRole,
  parseUpsertPerson,
} from "@/lib/actions/parse/people";
import {
  getPortalAccess,
  grantPortalRole,
  revokePortalRole,
} from "@/lib/acceso/portal";
import { nameIdentity } from "@/lib/acceso/accesos";
import { linkCuentaIdentity, removeCuenta } from "@/lib/acceso/portal-cuenta";
import { clearProfileCache, requireEditor } from "@/lib/auth";
import { stampInsert, stampUpdate, writeAudit } from "@/lib/audit";
import { requireAccessManager, requireAdmin } from "@/lib/auth-access";
import type { AppRole, ProfileRow } from "@/lib/database.types";
import { can, canGrantRole, type Actor } from "@/lib/roles";
import { db } from "@/lib/db/client";
import { profileColumns } from "@/lib/db/rows";
import {
  people as peopleTable,
  peopleTeams as peopleTeamsTable,
  personFunctions as personFunctionsTable,
  profiles as profilesTable,
} from "@/lib/db/schema";
import { dismissDuplicatePair, restoreDuplicatePair } from "@/lib/people/duplicates";
import { mergeFichas } from "@/lib/people/identity";
import { resolveCheckboxFlag } from "@/lib/utils";
import { DomainError, userErrorMessage } from "@/lib/errors";
import { reportError } from "@/lib/log";

// profiles is the single authorization table now (no Supabase Auth users).
// Match email case-insensitively in JS over the small profiles set to avoid
// SQL LIKE-wildcard false positives on emails containing `_` (mirrors auth.ts).
async function findProfileByEmail(email: string): Promise<ProfileRow | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const rows = (await db.select(profileColumns).from(profilesTable)) as ProfileRow[];

  return (
    rows.find((row) => row.email?.toLowerCase() === normalizedEmail) ?? null
  );
}

// The role the Cuenta holds today: its portal Acceso (a super admin reads as
// admin). A Cuenta without one ranks as the lowest role, so any manager may
// grant it or clean it up.
async function getCurrentPortalRole(profile: ProfileRow): Promise<AppRole> {
  const access = profile.auth_user_id
    ? await getPortalAccess(profile.auth_user_id)
    : null;

  return access?.role ?? "collaborator";
}

// Revoke cuts both the portal Acceso (Auth DB, written first: it is what
// getUserContext reads) and the Cuenta (Domain DB).
async function revokePlatformAccessByEmail(
  email: string,
  manager: Actor & { userId: string | null },
) {
  const profile = await findProfileByEmail(email);

  if (!profile) {
    return false;
  }

  // Productores may only revoke Externo logins; revoking an admin/Productor
  // account needs a higher rank (canGrantRole).
  if (!canGrantRole(manager, await getCurrentPortalRole(profile))) {
    throw new DomainError("Solo un admin puede revocar este acceso.");
  }

  if (profile.auth_user_id) {
    await revokePortalRole(profile.auth_user_id, manager.userId);
  }

  // Deleting the profiles row removes authorization: getUserContext now returns
  // hasAccess:false and any live Better Auth session lands on /no-access. The
  // people row and its whole history stay; only the link is cut (D-13).
  try {
    await removeCuenta(profile.id);
  } catch (error) {
    // The action logs and reports it once; the message names the half-done state.
    throw new Error("portal Acceso revoked but Cuenta not deleted", {
      cause: error,
    });
  }

  clearProfileCache();

  return true;
}

async function findPersonSummaryById(personId: string) {
  const rows = await db
    .select({
      id: peopleTable.id,
      email: peopleTable.email,
      full_name: peopleTable.fullName,
    })
    .from(peopleTable)
    .where(eq(peopleTable.id, personId))
    .limit(1);

  return rows[0] ?? null;
}

// Sibling apps show the login's name, not the ficha's: keep them the same.
async function renameLinkedIdentity(personId: string, fullName: string) {
  const [linked] = await db
    .select({ authUserId: profilesTable.authUserId })
    .from(peopleTable)
    .innerJoin(profilesTable, eq(profilesTable.id, peopleTable.profileId))
    .where(eq(peopleTable.id, personId))
    .limit(1);

  if (linked?.authUserId) {
    await nameIdentity({ userId: linked.authUserId, name: fullName });
  }
}

const upsertPerson = defineAction({
  name: "upsertPersonAction",
  fallbackRedirect: "/people",
  authz: requireEditor,
  parse: parseUpsertPerson,
  revalidate: ["/people"],
  async run(ctx, { personId, payload, selectedFunctions, selectedTeamIds }) {
    let rows: { id: string }[];

    if (personId) {
      const stamped = stampUpdate(ctx, payload);
      rows = await db
        .update(peopleTable)
        .set({
          fullName: stamped.full_name,
          phone: stamped.phone,
          email: stamped.email,
          notes: stamped.notes,
          active: stamped.active,
          updatedBy: stamped.updated_by,
          updatedAt: stamped.updated_at,
        })
        .where(eq(peopleTable.id, personId))
        .returning({ id: peopleTable.id });
    } else {
      const stamped = stampInsert(ctx, payload);
      rows = await db
        .insert(peopleTable)
        .values({
          fullName: stamped.full_name,
          phone: stamped.phone,
          email: stamped.email,
          notes: stamped.notes,
          active: stamped.active,
          createdBy: stamped.created_by,
          updatedBy: stamped.updated_by,
          createdAt: stamped.created_at,
          updatedAt: stamped.updated_at,
        })
        .returning({ id: peopleTable.id });
    }

    const row = rows[0];
    if (!row) {
      throw new DomainError("No se encontró el registro de personal.");
    }
    const savedPersonId = row.id;

    if (personId) {
      await renameLinkedIdentity(savedPersonId, payload.full_name);
    }

    // Replace-all the person's functions (matches the stateless form-submit pattern).
    await db
      .delete(personFunctionsTable)
      .where(eq(personFunctionsTable.personId, savedPersonId));

    if (selectedFunctions.length) {
      // person_functions carries only created_by (no updated_by); set explicitly.
      await db.insert(personFunctionsTable).values(
        selectedFunctions.map((functionKey) => ({
          personId: savedPersonId,
          functionKey,
          createdBy: ctx.profileId,
        })),
      );
    }

    // Replace-all the person's team ("Club") links, mirroring functions above.
    await db
      .delete(peopleTeamsTable)
      .where(eq(peopleTeamsTable.personId, savedPersonId));

    if (selectedTeamIds.length) {
      await db.insert(peopleTeamsTable).values(
        selectedTeamIds.map((teamId) => ({
          personId: savedPersonId,
          teamId,
          createdBy: ctx.profileId,
        })),
      );
    }

    await writeAudit(ctx, {
      table: "people",
      recordId: savedPersonId,
      action: personId ? "UPDATE" : "INSERT",
      before: null,
      after: {
        id: savedPersonId,
        ...payload,
        functions: selectedFunctions,
        teams: selectedTeamIds,
      },
    });

    return {
      notice: personId
        ? "Registro de personal actualizado."
        : "Registro de personal creado.",
    };
  },
});

export async function upsertPersonAction(formData: FormData) {
  await upsertPerson(formData);
}

const deletePerson = defineAction({
  name: "deletePersonAction",
  fallbackRedirect: "/people",
  authz: requireAdmin,
  parse: parsePersonId,
  revalidate: ["/people"],
  async run(context, { personId }) {
    const person = await findPersonSummaryById(personId);

    if (!person) {
      throw new DomainError("No se encontró el usuario a eliminar.");
    }

    if (can(context, "admin") && person.email) {
      await revokePlatformAccessByEmail(person.email, context);
    }

    await db.delete(peopleTable).where(eq(peopleTable.id, personId));

    await writeAudit(context, {
      table: "people",
      recordId: personId,
      action: "DELETE",
      before: { id: person.id, full_name: person.full_name },
      after: null,
    });

    return { notice: "Usuario eliminado." };
  },
});

export async function deletePersonAction(formData: FormData) {
  await deletePerson(formData);
}

const mergePeople = defineAction({
  name: "mergePeopleAction",
  fallbackRedirect: "/people",
  authz: requireAdmin,
  authzFailureNotice: true,
  parse: parseFichaPair,
  revalidate: ["/people", "/notifications/solicitudes", "/grid", "/mi-jornada"],
  async run(context, input) {
    const merged = await db.transaction((tx) =>
      mergeFichas(tx, { ...input, actor: context }),
    );

    await writeAudit(context, {
      table: "people",
      recordId: merged.mergedId,
      action: "UPDATE",
      before: { id: merged.mergedId, merged_into_id: null },
      after: { id: merged.mergedId, merged_into_id: merged.survivorId },
    });

    return { notice: "Fichas fusionadas." };
  },
});

export async function mergePeopleAction(formData: FormData) {
  await mergePeople(formData);
}

// "No es la misma persona" on the duplicates review, and its undo.
const dismissPair = defineAction({
  name: "dismissDuplicatePairAction",
  fallbackRedirect: "/notifications/solicitudes",
  authz: requireAdmin,
  authzFailureNotice: true,
  parse: parseFichaPair,
  revalidate: ["/notifications/solicitudes"],
  async run(context, input) {
    await dismissDuplicatePair(db, { ...input, actor: context });

    await writeAudit(context, {
      table: "people_merge_dismissals",
      recordId: input.personId,
      action: "INSERT",
      before: null,
      after: { person_id: input.personId, other_person_id: input.otherPersonId },
    });

    return { notice: "Listo: no se van a volver a sugerir como duplicadas." };
  },
});

export async function dismissDuplicatePairAction(formData: FormData) {
  await dismissPair(formData);
}

const restorePair = defineAction({
  name: "restoreDuplicatePairAction",
  fallbackRedirect: "/notifications/solicitudes",
  authz: requireAdmin,
  authzFailureNotice: true,
  parse: parseFichaPair,
  revalidate: ["/notifications/solicitudes"],
  async run(context, input) {
    await restoreDuplicatePair(db, input);

    await writeAudit(context, {
      table: "people_merge_dismissals",
      recordId: input.personId,
      action: "DELETE",
      before: { person_id: input.personId, other_person_id: input.otherPersonId },
      after: null,
    });

    return { notice: "El par vuelve a la lista de posibles duplicadas." };
  },
});

export async function restoreDuplicatePairAction(formData: FormData) {
  await restorePair(formData);
}

const revokePersonAccess = defineAction({
  name: "revokePersonAccessAction",
  fallbackRedirect: "/people",
  authz: requireAccessManager,
  // A permission error surfaces as a notice instead of an unhandled action
  // rejection.
  authzFailureNotice: true,
  parse: parsePersonId,
  revalidate: ["/people"],
  async run(ctx, { personId }) {
    const person = await findPersonSummaryById(personId);

    if (!person) {
      throw new DomainError("No se encontró el usuario.");
    }

    if (!person.email) {
      throw new DomainError("Este usuario no tiene correo asociado.");
    }

    const revoked = await revokePlatformAccessByEmail(person.email, ctx);

    if (!revoked) {
      throw new DomainError("No se encontró acceso de plataforma para revocar.");
    }

    return { notice: "Acceso a la plataforma revocado." };
  },
});

export async function revokePersonAccessAction(formData: FormData) {
  await revokePersonAccess(formData);
}

// Re-tier an existing platform login without revoking it first: only the
// portal Acceso changes, so no invite email is re-sent.
const updatePersonAccessRole = defineAction({
  name: "updatePersonAccessRoleAction",
  fallbackRedirect: "/people",
  authz: requireAccessManager,
  authzFailureNotice: true,
  parse: parseUpdatePersonAccessRole,
  async run(ctx, { personId, requestedAccessRole }) {
    const person = await findPersonSummaryById(personId);

    if (!person) {
      throw new DomainError("No se encontró el usuario.");
    }

    if (!person.email) {
      throw new DomainError("Este usuario no tiene correo asociado.");
    }

    const profile = await findProfileByEmail(person.email);

    if (!profile) {
      throw new DomainError("Este usuario no tiene acceso activo a la plataforma.");
    }

    const currentRole = await getCurrentPortalRole(profile);

    // Both the current and the target tier must rank below the manager, so a
    // productor cannot promote an Externo nor touch an admin/Productor.
    if (
      !canGrantRole(ctx, currentRole) ||
      !canGrantRole(ctx, requestedAccessRole)
    ) {
      throw new DomainError("Solo un admin puede cambiar este nivel de acceso.");
    }

    // Self-demotion would lock the current admin out on the next request.
    if (profile.id === ctx.profileId && requestedAccessRole !== currentRole) {
      throw new DomainError("No podés cambiar tu propio nivel de acceso.");
    }

    const userId = await linkCuentaIdentity({
      id: profile.id,
      email: profile.email,
      authUserId: profile.auth_user_id,
    });
    const access = await getPortalAccess(userId);

    if (access?.role === requestedAccessRole) {
      return { notice: "El nivel de acceso ya estaba actualizado." };
    }

    await grantPortalRole({
      userId,
      role: requestedAccessRole,
      grantedBy: ctx.userId,
    });

    return {
      notice: "Nivel de acceso actualizado.",
      revalidate: ["/people"],
    };
  },
});

export async function updatePersonAccessRoleAction(formData: FormData) {
  await updatePersonAccessRole(formData);
}

// Holdout from defineAction: the success path stays on the page (revalidate
// only, no redirect); only failures redirect with a notice.
export const togglePersonActiveAction = withActionLog("togglePersonActiveAction", async (formData: FormData) => {
  const ctx = await requireEditor();

  const personId = String(formData.get("personId") ?? "").trim();
  const nextActive = resolveCheckboxFlag(formData, "active", false);

  try {
    const stamped = stampUpdate(ctx, { active: nextActive });
    await db
      .update(peopleTable)
      .set({
        active: stamped.active,
        updatedBy: stamped.updated_by,
        updatedAt: stamped.updated_at,
      })
      .where(eq(peopleTable.id, personId));

    await writeAudit(ctx, {
      table: "people",
      recordId: personId,
      action: "UPDATE",
      before: null,
      after: { id: personId, active: nextActive },
    });

    revalidatePath("/people");
  } catch (error) {
    rethrowNavigationError(error);
    reportError(error, "togglePersonActiveAction");
    const redirectTo = getRedirectTarget(formData, "/people");
    redirectWithNotice({
      redirectTo,
      intent: "error",
      notice: userErrorMessage(error),
    });
  }
});
