# Basket-App Portal

Glossary for the portal's domain language. Implementation lives in code; this file is vocabulary only.

## Language

### Unified auth

**Sibling app**:
Any app living on a `basket-app.com` subdomain (portal, analytics, incidencias, generator, ops hub, facturacion) plus the apex directory. Siblings share one identity — a user logs in once and is recognized everywhere — and one place that says which app each identity may use.
_Avoid_: sub-app, satellite app

**Lanzador**:
The apex page at `basket-app.com` ("Elegí una aplicación") where every signed-in identity lands. It lists only the apps that identity may enter: the portal when its Cuenta admits it, and each sibling it holds a Rol de app in. With nothing else to list it still shows the portal, the door to a Solicitud de acceso.
_Avoid_: selector, directory, landing (in prose)

**Auth server**:
The portal, as the only sibling that logs people in: Google, magic link, sign-out. Every other sibling sends its visitors here to log in and here to log out.
_Avoid_: identity provider, IdP, SSO server

**Session reader**:
A sibling's ability to recognize the shared login without being able to create one. Analytics, incidencias, ops hub and facturacion are readers; the generator is read on its behalf by the App gate.
_Avoid_: auth client, auth instance

**Acceso**:
One identity's Rol de app in one app, the portal included. Having an Acceso is what admits a person to that app; identity alone admits nobody. Granted and revoked from the apex users section or an app's own user management; rows seeded at cutover carry no grantor.
_Avoid_: grant, permiso, allowlist

**Rol de app**:
What an Acceso allows inside its app, in that app's own words: Externo, Productor or Admin in the portal; Colaborador, Coordinador or Admin in facturacion; Lectura, Escritura or Admin elsewhere. Each app declares its roles in the Catálogo de roles and decides what they unlock. Replaced the shared Nivel (lectura/escritura/admin for every app), which is retired.
_Avoid_: Nivel, permission, tier, scope

**Catálogo de roles**:
The Auth DB list of apps and the roles each one declares, ranked within the app, with exactly one admin role per app. Adding a role is a new row, not a code change in every reader.
_Avoid_: role enum, permissions table

**Super admin**:
An identity that is admin in every app without holding an Acceso in each. Their explicit Accesos are kept, so removing super admin restores them; a banned super admin gets only those. Only super admins open the apex users section.
_Avoid_: root, superuser, global admin

**App gate**:
The per-app check answering "may this identity use this app?" by looking up its effective Rol de app (its Acceso, or admin for a Super admin). Identity being valid says nothing about access. The gate runs inside each reader, and in front of the generator.
_Avoid_: access check, permission check (too generic)

**Full-access role**:
The portal roles admin and editor — people who see the whole dashboard. Collaborators are not full-access.
_Avoid_: staff role, elevated role

**Entorno de desarrollo**:
The copy of the portal and cashflow at `dev.<app>.basket-app.com`, with its own data. A login there is not a login in production, and the other way round. It has no Lanzador.
_Avoid_: staging (in prose), dev server, preview

**Generator**:
The promotional-image generator at `generator.basket-app.com` — a static browser tool with no backend of its own. It carries no auth code; its gate is enforced in front of it, not inside it.
_Avoid_: image generator app (when the sibling is meant)

### Access requests

**Solicitud de acceso**:
A self-signup request to enter one app (the portal or a sibling), stored in the Auth DB (ADR 0011) and filed through the portal's `/no-access?app=<key>` form. Lifecycle: `pendiente` → `aprobada` | `rechazada`. One pending request per app, per email and per identity, enforced by the database; pending requests to two different apps never block each other; the first decision wins when two deciders act at once; a resolved request never blocks a new one (revoked access re-enters through the same door). Only a portal Solicitud asks for a Función and, once approved, creates a Cuenta and a ficha.
_Avoid_: pedido de acceso, signup, registro

**Ficha**:
A `people` row — the person as production staff (name, phone, funciones, equipos, assignments). A ficha may exist with no cuenta behind it. Approving a solicitud links the applicant's cuenta to a ficha, reactivating one the approver picks or creating a new one.
_Avoid_: persona (ambiguous with the human), contacto, people row (in Spanish-facing copy)

**Cuenta**:
A `profiles` row — the portal login that domain rows point at (created_by, owners, reports). Its portal access is the portal Acceso, not the Cuenta itself. Distinct from the ficha it may be linked to. One cuenta per email.
_Avoid_: perfil, usuario (when the login is meant), profile (in Spanish-facing copy)

**Ciudad**:
Where a person is based, stored as one "Ciudad, País" string. A Solicitud requires one; a ficha may have none. Both take it from the same country → city picker, which also lets someone type an unlisted city under its country. Approving a Solicitud copies its Ciudad onto the ficha. Owned by `src/lib/ciudad.ts`.
_Avoid_: localidad, ubicación, a city without its country

**Fusión de fichas**:
Folding a duplicate ficha into a survivor: every referrer (assignments, owned matches, notification logs, equipos, funciones) is repointed onto the survivor, then the duplicate is soft-deleted pointing at it, so the Grilla sync sends the old name to the survivor. Never a hard delete — the old row can own past grillas. The ficha with a cuenta survives; two fichas with a cuenta are never fused (which login stays is a Solicitud decision). A pair an admin marks as "No es la misma persona" is no longer suggested as a duplicate.
_Avoid_: merge, dedupe, borrar duplicado

### Data ownership

**Domain DB**:
The database holding portal's own data — matches, people, teams, grid, reports. Portal is its only writer. Siblings read only the Catálogo publicado, never its tables (ADR 0012). Distinct from the Auth DB.
_Avoid_: "the database" (ambiguous), portal DB (when the Auth DB might be meant)

**Catálogo publicado**:
The read-only part of the Domain DB that siblings may see: Partidos, Partidos de fixture, Clubs, Equipos, Ligas, Ediciones. It is a contract — the portal may reshape its tables, not what the catalog shows.
_Avoid_: API, shared tables, export

**Auth DB**:
The shared identity store: users, sessions and every Acceso. Domain data never lives here. Its availability gates login for all siblings, so it changes rarely and deliberately, unlike the weekly-churning Domain DB.
_Avoid_: user DB, sessions DB

### Notifications

**Send time**:
The instant a match's assigned people are notified, computed per match from its kickoff clock time in Argentina time (noon-inclusive): kickoff at or after 12:00 → 11:00 the same day; kickoff before 12:00 → 22:00 the day before. An hourly tick fires every match whose send time has passed; `day_notified_at` marks a match as already notified so it is not sent twice.
_Avoid_: notification time, blast time

**Enviar notificación a todos**:
The manual per-match action (match detail header) that immediately sends WhatsApp + email to every current assignee, behind a confirmation dialog. It always sends regardless of whether the automatic send already fired, and (re)stamps `day_notified_at`.

### Reports (grid statistics)

**Asignación contada**:
For statistics, an assignment counts only when a person fills the slot — a slot row with no person is not an assignment. All statuses of match count equally (Pendiente, Confirmado, Realizado) and the `confirmed` flag is ignored: confirmation is attendance workflow, not assignment fact.
_Avoid_: slot (when the filled sense is meant)

**Veces asignada**:
How many distinct matches a person appears in within a period — not how many slot rows. A person holding two roles in one match was assigned once.

**Ficha por persona**:
The statistics export block that lists, for every person in the filtered range, each match they were assigned to and the roles they covered there, headed by their Veces asignada and Asignación contada totals. People follow the on-screen Personas order.

**Planilla por partido**:
The statistics export block with one row per match in the filtered range and one column per role filled in that range, holding who covered it. A role filter narrows the columns.

### Grid sync

**Local**:
The home team of a match. Source of truth is the `Local` column in the "Grilla Producción 25/26" Google Sheet. Maps to `matches.home_team`. A row with a blank `Local` is not a real match (spacer/empty) and is skipped by the sync.
_Avoid_: home (in Spanish-facing copy), equipo local

**Visitante**:
The away team of a match. Source of truth is the `Visitante` column in the sheet. Maps to `matches.away_team`.
_Avoid_: away (in Spanish-facing copy), equipo visitante

**Sync window**:
The rolling 30-day span the grid sync operates on: `[start-of-today, start-of-today + 30 days)`, evaluated in the sheet timezone (`America/Argentina/Buenos_Aires`). The sync fetches whichever month tabs that span touches (1–3 tabs) and only creates/updates matches whose kickoff falls inside it. Matches before today or beyond the horizon are left untouched.
_Avoid_: sync range, sync horizon

**Plan de sync**:
The pure, computed outcome of a grid sync before anything is written: matches to create/update/delete, assignment changes, people to create or resurrect, plus errors and warnings. What the manual sync previews and what the apply step executes. A warning (e.g. a person assigned a función they don't hold in the portal) never blocks; an error (duplicate production code) excludes its rows and cancels the delete pass.
_Avoid_: dry-run (the plan is also the real input to apply), diff (too generic)

**Columna Partido** (retired):
The legacy single sheet column that held both teams as `"Local vs Visitante"`, split apart at parse time. Retired as of the Julio 26 tab — the sheet now ships `Local` and `Visitante` as separate columns. No longer read by the sync, and tabs before Julio 26 are never fetched.

### Clubs and teams

**Club**:
The institution — its name, crest, stadium, manager and social links. Identity lives here and is shared across every category it fields. One club per name (`clubs.name` is unique).
_Avoid_: equipo (when the institution is meant), team (in Spanish-facing copy)

**Equipo**:
A club in one category (`mayores`, `proximo`, `femenino`) — a club fielding both a first and a women's squad is two equipos, one club. This, not the club, is what a person is linked to and what `/teams` lists. A bare club name means its `mayores` equipo.
_Avoid_: club (when the category-level entity is meant)

**Responsable de cancha**:
A person linked to an equipo (`people_teams`) as its on-site contact — the ficha's "Club" field. The link is per equipo, picked from the leagues it plays this season; an equipo in no league is listed under "Sin liga". Lookups that find a match's responsable go by the equipo's name.
_Avoid_: encargado, contacto del club

**Alias de club**:
An alternative spelling that resolves to a club already loaded — `Atlético Pilar` for `Club Atlético Pilar`. Recorded when an operator confirms two names are the same club during a contacts sync, and honoured everywhere a club name is read afterwards. An alias belongs to exactly one club.
_Avoid_: sinónimo, nombre alternativo

**Listas**:
The tab of the production spreadsheet holding the two controlled vocabularies the contacts sheet validates against: `Funciones` in column A and `Clubes` in column B. Column B is the source of truth for which clubs exist — a name there that the portal does not know is a team to create, not an error.
_Avoid_: ClubesValidos (that is the named range inside the tab, not the tab)

**Contacto de club**:
A person on a club's side we deal with — manager, press, venue staff. Belongs to one Club, never works for us, and is not a ficha.
_Avoid_: contacto (bare), contact

**Equipo incompleto**:
An equipo created from `Listas` with nothing but its name: no league membership, no crest, no stadium. It is a real equipo people can be linked to, but it shows in `/teams` only with no league filter applied, until an editor fills it in.
_Avoid_: equipo provisorio, borrador

### Leagues and games

**Partido**:
A game we cover, identified by the Grilla's ID column (its production code). Every app refers to a Partido by that id. A game without one is not a Partido.
_Avoid_: match (in Spanish-facing copy), producción, contenido

**Partido de fixture**:
A game on an Edición's schedule, covered or not. When we cover it, its Partido points back to it; until then it is just a fixture entry.
_Avoid_: fixture (bare, means the whole schedule), partido (when coverage is not implied)

**Liga**:
A competition we cover, across seasons — Liga Nacional, Liga Argentina, Liga Metropolitana. A Liga is identified by its slug, which never changes; its name is only what people read, and an editor can rename it from `/teams`. Anything that matches a Liga by name (the Grilla's "Liga" text, a tab's colour) falls back to the slug, so a rename does not break it. A Liga has a tab in `/teams` when it is marked for the directory (`in_team_directory`) or has equipos.
_Avoid_: torneo, competición, tournament

**Liga terminada**:
A Liga whose season is over on `/fixtures`, marked by dragging its chip into the "Terminadas" folder. One list everyone shares, keyed by the chip label; it only takes the chip out of the row and its partidos out of "Todas", and every change is recorded in the audit log.
_Avoid_: liga archivada (the folder's "desarchivar" is the gesture, not the state)

**Temporada**:
A season label shared by every Liga that plays in it, such as `2026` or `25/26`.
_Avoid_: season (in Spanish-facing copy), año

**Edición**:
One Liga in one Temporada — what equipos enter, what a fixture belongs to, and what carries per-season terms such as coverage requirements and broadcast authorization.
_Avoid_: competition season, torneo
