# Community

English · **[Español](es/COMMUNITY.md)**

How accounts, profiles, proposals and team review work.

- [Roles and permissions](#roles-and-permissions)
- [Mi Espacio (profiles)](#mi-espacio-profiles)
- [Submissions, exams and review](#submissions-exams-and-review)

## Roles and permissions

Every account has one role. Each role has everything the role above it has.
The server checks the role on every request; the website only hides buttons.

| Role | Can do | Status |
| --- | --- | --- |
| **User** (everyone who signs up) | Read; comment; report comments; «Sugerir un cambio» and «Reportar» on problems and lessons; propose problems and exam folders; edit and delete their own proposals | Done |
| **Editor** | + delete any comment, with a reason; handle every report (Moderación); approve or reject proposals and exam folders and close suggestions (Revisión); reorganize exam folders and fix published problems and community solutions (Edición); edit any problem or lesson | Done. «Panel del equipo» (`/panel`): Moderación, Revisión and Edición, plus a small «Editar» on each problem and lesson. |
| **Admin** | + restore deleted problems; name editors and admins; get notified when an editor changes or reviews something | Done, except restoring: Usuarios (`/panel/usuarios`), Cambios de editores (`/panel/cambios`) and a notification for every editor change or review decision. Restoring deleted problems is still only `npm run review -- restore` ([Submissions, exams and review](#submissions-exams-and-review)) |

Role badges: comments show «Editor» or «Admin» next to the username. Users get
no badge, on comments or on their profile. Profiles show the badge too, and
editors and admins earn a role badge in Insignias.

Profiles have fixed privacy, the same for every role: the email, Actividad,
Mis envíos and private lists are only for their owner, including for editors
and admins. See [Mi Espacio (profiles)](#mi-espacio-profiles).

### Where it lives in the code

- `server/src/lib/permissions.js`: the list of roles (`ROLES`) and the permission
  table (`PERMISSIONS`). Each permission names the lowest role that has it. A
  permission that is not in the table is always denied. `can(user, permission)`
  answers the question.
- Routes use `requireAuth` and then `requirePermission('<permission>')`, both in
  `server/src/middleware/auth.js`.
- `src/lib/roles.js` mirrors the roles on the website, to show or hide buttons.
- Sign-up never accepts a role. New accounts are `user`.

### Accounts with an old role

Before this version there were six roles. Old values still stored in the
database are translated every time they are read, so those accounts keep working:

| Stored value | Read as |
| --- | --- |
| `usuario`, `moderador` | `user` |
| `editor_junior`, `editor_senior` | `editor` |
| `teacherperi` | `admin` |
| no role | `user` |

`npm run db:migrate:roles-users` rewrites the stored values once (see
[Submissions, exams and review](#migration)).

### Changing someone's role

**On the site (admins):** `/panel/usuarios` («Usuarios» in «Panel del equipo»).
Search by username or email, or filter by role. An admin can make a User an
Editor, an Editor an Admin, and move an Editor or another Admin down one role. They
cannot remove their own Admin role, and the last admin always stays. The server
checks all of this (`PUT /api/users/:id/role`), and the person gets a
notification. The same page decides which editors and admins appear in the
rankings (`PUT /api/users/:id/ranking`).

**From a terminal:** use the guarded script. It changes the role of
one account, shows the change first, and writes only with `--apply` and the
database name typed to confirm. Valid roles: `user`, `editor`, `admin`.

```sh
# Shows the change without writing anything:
MONGO_ROLE_URI='<address ending in /teacherperi>' npm run users:set-role -- --user <email or username> --role editor
# Applies it:
MONGO_ROLE_URI='<address ending in /teacherperi>' ROLE_CHANGE_CONFIRM=teacherperi npm run users:set-role -- --user <email or username> --role editor --apply
```

Keep the address in your private shell environment; the script never prints it.
With the private Atlas file (see [DEVELOPMENT.md](DEVELOPMENT.md#atlas-scripts)),
`npm run atlas:set-role:test -- --user <email or username> --role editor` does the
same without typing the address (`atlas:set-role:prod` for the live site; add
`--apply` to write).
The new role applies at once; the person only needs to reload the site.

### Where the team pages are

| Page | Who | What |
| --- | --- | --- |
| `/panel` | Editor, Admin | Start page («Panel del equipo» in the avatar menu) |
| `/panel/moderacion` | Editor, Admin | Reports of inappropriate content: comments, problems and lessons |
| `/panel/problemas/:id/editar`, `/panel/teoria/:id/editar` | Editor, Admin | Edit a problem or a lesson; applies at once |
| `/panel/revision` | Editor, Admin | Proposed problems, changes to problems, exam folders and suggestions on problems and lessons |
| `/panel/edicion` | Editor, Admin | Edición: exam folders (create, rename, move, merge, delete), problem search and published community solutions (permission `folders:edit` for folders) |
| `/panel/usuarios` | Admin | Change roles and choose which team accounts appear in the rankings |
| `/panel/cambios`, `/panel/cambios/:id` | Admin | Every editor change, with before and after, and every decision taken in Revisión |

## Mi Espacio (profiles)

Every account has a profile at `/perfil/<username>`. «Mi Espacio» in the avatar
menu opens your own.

### What is public and what is private

Privacy is fixed; there are no settings. The **server** leaves private data out
of its answers, so it never reaches another person's browser.

| Part | Owner | Everyone else |
| --- | --- | --- |
| @username, avatar, role, description, follower counts, «En números» | ✓ | ✓ |
| Comentarios (visible comments on public problems) | ✓ | ✓ |
| Guardados: public collections | ✓ | ✓ |
| Guardados: private collections («Solo tú») | ✓ | – (404) |
| «Problemas resueltos» (which problems) | ✓ | – (404; visitors see only the number) |
| Insignias | ✓ | ✓ |
| Email | ✓ | – |
| Actividad | ✓ | – (404) |
| Mis envíos (proposed problems and «Sugerir un cambio» suggestions) | ✓ | – |

### The page

- **Left:** the profile card (avatar, @username, role, description, «N seguidores»
  and «N siguiendo», «Editar perfil» or «Seguir»/«Siguiendo», and the email for
  the owner only), then «Buscar usuarios», then «En números»: problems solved,
  comments, proposed problems (published ones) and badges. For the owner the
  solved number is a button that opens «Problemas resueltos».
- **Right:** tabs (`?tab=` in the address). Owner: Actividad, Comentarios,
  Guardados, Mis envíos, Insignias. Visitors: Comentarios, Guardados, Insignias.
  Old links with `?tab=listas` open Guardados. The
  tabs are a real tablist: ←/→ move (and wrap), Home and End jump. Clicking a
  follower count shows that list instead (`?ver=seguidores` or
  `?ver=siguiendo`), with no tab selected and a «Volver» link. The same happens
  for «Problemas resueltos» (`?ver=resueltos`, owner only) and for search
  results (`?buscar=`).
- **Editar perfil:** an avatar (no uploads), one of 13 light background colours for
  it (`AVATAR_COLORS` in `src/lib/avatars.js`) or «Original», and a description of
  up to 160 characters. «π» is the free default avatar; the 17 drawings are bought
  with points ([how points work](#proposed-solutions-points-and-frames)).
  Dark backgrounds are left out because they show a white halo around the drawings.

### Guardados (collections)

«Listas» is the name of the Listas page in Entrenamiento, so the profile and the
save flow never use that word: the tab is «Guardados» and each named group is a
«colección». In the code they are still personal lists (`UserList`,
`UserListItem`, `/api/my-lists`).

- «Guardar» is on every problem page, in the problem window of the library and
  on every lesson. It opens «Guardar en una colección»: your collections as
  checkboxes, plus «Nueva colección». Signed out, it opens sign-in.
- Collections hold problems and lessons today. Experiencias posts have no
  «Guardar» yet; they will use the same button when they can be saved.
- A collection is private when created unless you tick «Pública». The owner
  renames, makes public or private, and deletes collections from the Guardados
  tab. One collection: `/perfil/<username>/colecciones/<id>` (old
  `/perfil/<username>/listas/<id>` links redirect there).
- Limits: 50 collections per person, 500 items per collection, names up to 80
  characters. Only published content can be saved; content that is later
  unpublished is hidden from the collection.

### Problemas resueltos

- Only the owner can open it: the solved number in «En números» is a button
  (keyboard too). Visitors see the plain number, and the API answers 404 to
  anyone but the owner.
- Rows: the statement (no title), the área pill and the date solved, newest
  first, each linking to the problem. Chips at the top filter by área. Only
  published problems are listed, the same ones the number counts.

### Buscar usuarios

- A search box on every profile, between the profile card and «En números».
  Type part of a username (from the start, upper or lower case; a leading «@»
  is ignored). It searches from 2 characters, 300 ms after you stop typing.
- Up to 20 results in the right column, the same rows as followers (avatar,
  @username, role, «Ver perfil»), with «Volver». No match: «No encontramos a
  nadie con ese usuario.»
- The API (`GET /api/profiles?q=`) only returns username, avatar and role,
  never the email. It allows 60 searches per minute from one address.

### «Lo resolví» and badges

- «Lo resolví» on a problem marks it solved. Nothing checks the answer; it is
  the student's own record. Clicking again unmarks it.
- Badges are computed from what you did and stored when your profile or badges
  are read, so past activity counts with its real date. A badge, once earned, is
  never taken away.

| Category | Tiers |
| --- | --- |
| Problemas resueltos («Lo resolví» on published problems) | Primer problema 1 · Constancia 10 · Incansable 50 |
| Comentarios (visible, on published problems) | Primera palabra 1 · Conversador 10 · Voz de la comunidad 50 |
| Problemas aceptados (approved proposals) | Autor 1 · Autor frecuente 5 · Creador de problemas 20 |
| Sugerencias aplicadas («Aplicada» in Revisión) | Ojo atento 1 · Corrector 5 · Revisor de oro 20 |
| Rol | Editor (editors and admins) · Admin |

The Insignias tab shows every earned badge with its date, and the next locked
tier of each category with how many are missing («Te faltan N»; visitors read
«Le faltan N»). The badge set lives in `server/src/lib/badgeRules.js`.

### Links to a comment

Comentarios and Actividad link each comment to
`/entrenamiento/problemas/<id>#comentario-<commentId>`. The problem page now
shows its comments; it scrolls to that comment and highlights it for a moment
(no animation with reduced motion). A deleted comment opens the page at the
comments.

### Code and API

- Pages: `src/pages/PerfilPage.jsx`, `src/pages/UserListPage.jsx`; pieces in
  `src/components/profile/`. Avatars: `src/lib/avatars.js`, drawings in
  `src/assets/avatars/` (256 px square WebP with a transparent background).
- API: `server/src/routes/profiles.routes.js` (`/api/profiles`, including the
  search and `/:username/solved`),
  `userLists.routes.js` (`/api/my-lists`), `solves.routes.js`
  (`/api/problems/:id/solved`) and `GET /api/flags/mine`. See
  [ARCHITECTURE.md](ARCHITECTURE.md#api).
- Models: `Follow`, `UserList`, `UserListItem`, `ProblemSolve`, `UserBadge`, and
  `bio`, `avatar` and `avatarColor` on `User`. **No migration is needed:** the new fields have
  defaults and the API creates the new collections and indexes when it starts.
- Tests: `server/src/__tests__/profiles.test.js`, `profile-solved-search.test.js`,
  `no-lista-text.unit.test.js`, `user-lists.test.js`,
  `badges.test.js`, `badge-rules.unit.test.js`, `profile-ui.unit.test.js`, and
  `tests/browser/mi-espacio.spec.js`.

### Not built yet

Comments on lessons, saving Experiencias posts, privacy settings, avatar
uploads, notifications for new followers, following a Ruta and «continúa donde
te quedaste».

## Submissions, exams and review

Signed-in users (role `user` and up, see [Roles and permissions](#roles-and-permissions)) can propose
problems, propose exam folders and report errors. An editor or admin reviews proposed problems before publication.

### Confirming before sending

Every form that sends content to Revisión asks once more before sending:
proposing a problem, editing your own problem («Mis envíos»), proposing a
community solution, and an author editing their own published solution. The
form's submit button keeps its label and its checks; when they pass, a step
appears under the form: «¿Confirmas el envío? Lo revisará el equipo antes de
publicarse.», with «Confirmar envío» and «Seguir editando».

- While the step is open the fields are locked, so what is confirmed is what
  is sent. «Seguir editando» or Escape unlocks them and returns focus to the
  submit button.
- Only «Confirmar envío» sends. It shows «Enviando…» and cannot send twice. If
  the request fails, the usual error shows and the step stays to try again.
- One shared component, `src/components/ConfirmSubmit.jsx`. Editors' instant
  changes (Panel › Edición, or an editor editing their own solution) publish
  at once and do not ask.

### Problems

- **Propose:** `/entrenamiento/problemas/proponer`. The statement (KaTeX with
  `$…$` and `$$…$$`), áreas and subtemas from the existing vocabulary, and optionally
  «Es un problema de examen» with a folder and a problem number.
- **Stored as:** a `Problem` with `author` and `publicationStatus: draft`, plus a
  `ProblemSubmission` (`kind: create`, `status: pending`) holding the proposal.
  The exam folder supplies the year and appears in the problem metadata. Exam
  submissions accept an optional title. Number 5 defaults to «Problema 5».
  An exam with no number or custom title displays «Problema». Only exam
  submissions offer the title field.
- **Edit:** a draft is updated in place. A published problem keeps its approved
  version public; the change waits as a `ProblemSubmission` (`kind: edit`). There
  is at most one pending submission per problem.
- **Delete:** soft delete (`deletedAt`, `publicationStatus: archived`); pending
  submissions become `withdrawn`. An admin can restore it.
- **«Mis envíos»** (`/mis-envios`, avatar menu) lists the person's problems with
  their state: en revisión, publicado, rechazado (with the reason), or publicado
  with changes in review.
- **Checks** (`server/src/lib/review/checks.js`) run when saving and again at
  review: statement length, KaTeX rendering, unbalanced `$`, vocabulary, exam
  folder, duplicates and near duplicates, links, repeated characters and all caps.
  Errors block saving; warnings are for the reviewer.

Up to 4 images in total may go with the statement or the optional solution (see [Images in problems](#images-in-problems)).

### Solution (optional)

The author may add a solution or just the final answer (`solution`, up to
20 000 characters, with `$…$` formulas checked like the statement). It goes
through review with the rest of the proposal and, once approved, becomes the
problem's «Solución». A proposal without one leaves the live solution as it is.

### Tema and Subtema

The form has five numbered steps: 1 Enunciado, 2 Imágenes, 3 Solución o
respuesta, 4 Tema and 5 Subtema; «Es un problema de examen» follows without a
number. Optional solution images have their own unnumbered field. Statement and image descriptions show «Usa $...$ para LaTeX, por
ejemplo $x^2+1$.» as placeholder.

«Tema» shows the four áreas (Geometría, Álgebra, Teoría de Números,
Combinatoria; one or more). «Subtema (opcional)» lists the subtemas of the
chosen áreas and has a search. Each subtema belongs to one área, and picking
it also marks its área. The técnica de demostración step is gone. Tags are only
offered on staff screens.

The search ignores accents, capitals, punctuation, hyphens and spaces («ma-mg» = «mamg» = «ma mg»), matches other names («palomar» → Principio de casillas) and forgives small typos: 1 change in words of 4–7 letters, 2 in longer ones («casilas», «pitagoras», «congruensias»). With no match it offers the closest subtemas as «¿Quisiste decir…?». Problemas and the Subtema picker use the same rules (`src/lib/topicMatch.js`). Other names come from
`server/src/data/topicAliases.js` plus the `aliases` stored on each `Topic`.

«Crear tema» proposes a subtema under an área (`POST /api/submissions/topics`).
It stays `pending` and only its author sees it. If the área already has a tema
with that name or other name, the server answers 409 with the existing one so
the form can offer it. In Revisión › Temas an editor approves it, renames it,
joins it with an existing tema (the proposed name becomes another name of that
tema, and pending problems switch to it) or rejects it (it is removed from
pending problems). A problem cannot be approved while one of its temas is
still pending.

### Exam folders

Exam folders are `Category` documents with `kind: exam` under one root,
«Exámenes» (created on first use). Example: `Exámenes › OMM Estatal › Jalisco ›
2023`. Users may create a subfolder under any folder they can see; it stays
`pending` and only its author sees it until it is approved. Sibling names are
unique ignoring case and accents. Because they are Categories, choosing a folder
in the Problemas filter includes everything below it.

Editors and admins reorganize the tree in **Panel › Edición › Carpetas**
(`/panel/edicion`, `server/src/lib/review/folders.js`): create a subfolder
(approved at once), rename, move under another folder, merge with another
folder, or delete. Every action is first a dry run that lists what will change.
When a folder's path changes, the automatic credit of every problem inside it
and below it follows («USAMO › USAMO 2021. Propuesto por @ana.»), and community
problems take their competition and year from the new path; hand-written and
official credits are not touched. A merge moves the problems (deleted ones too),
the exam, pending proposals and subfolders into the other folder; the emptied
folder is hidden (`reviewStatus: rejected` with a reason), never deleted. A
folder with content is only deleted by choosing where its content goes (a
merge). A folder cannot move into itself or one of its subfolders. Each action
runs the exam sync for the folders it touched and is listed in «Cambios de
editores».

### Exam folders on the Exámenes page

The Exámenes page groups published exams by their exam-folder path, hiding empty
main folders. Each competition, including «OMM Estatal», is a main folder.

**Exam or carpeta is decided by content, never by the folder's name**
(`src/lib/examBrowse.js`):

- A folder with no subfolders that holds problems **is an exam**. It shows as an
  exam card («EXÁMENES», «N problemas · Sin límite de minutos», «Abrir →») in its
  parent and opens straight to its problems in their original order. `OMM › 2025`
  and `OMM › OMM 2026` both show this way.
- A folder with subfolders is a «Carpeta de exámenes» to open
  (`IGO › 2015` holds the exams «Avanzado», «Elemental», «Intermedio»).
- An empty folder stays a carpeta (hidden on the page until it has an exam).
- A folder with problems AND subfolders is not guessed: it stays a carpeta that
  lists its own exam next to its subfolders, and the repair script reports it.

Cards go newest year first, then by title. The hand-made TeacherPeri exams appear
under «TeacherPeri Originals», ordered by year.

So an exam is exactly **one** folder. Proposing a problem into a new folder name
creates that one folder; when the problem is approved, it gets its one exam. A
problem filed into an existing folder is added to that folder's exam. In a nested
path (`OMM Estatal › Baja California › 2026`) only the last level is an exam.

The folder and `problemNumber` of each problem are the source of truth; the
`Exam` documents on Exámenes follow them (`server/src/lib/examSync.js`).

- Every exam folder that holds published problems has one published `Exam` whose
  `categories` include that folder. It is created when the first problem lands
  there. Its title comes from the folder path: the year is the deepest name that
  is a year, or else the deepest one that contains one; the competition is the
  first other name; the rest is the round. A name never repeats what the
  competition and year already say (`OMM › 2024` → «OMM 2024»; `OMM › OMM 2026`
  → «OMM 2026», not «OMM · OMM 2026»; `OMM Estatal › Jalisco › 2023` → «OMM
  Estatal 2023 · Jalisco»). The breadcrumb shows the full path. The problem's
  year (`año`) follows the same rule.
- Problems are in `problemNumber` order; problems without a number go last.
- It is kept in sync on approval (site and `npm run review`), when an editor
  changes the folder or number, when a problem is deleted or restored, and when a
  folder is renamed. An exam left with no problems is set to `draft`, never
  deleted.
- Hand-made exams are left alone: an exam whose `categories` hold no exam folder
  (the 3 TeacherPeri practice exams) keeps its own list, and a folder whose
  problems such an exam already lists gets no second exam.
- Backfill for problems already in folders: `npm run atlas:sync-exams:test` (or
  `:prod`) prints what it would create; add `-- --apply` to write. A second run
  changes nothing. Locally: `MONGO_EXAM_SYNC_URI=… npm run db:sync:exam-folders`.
- Repair for folders made before the content rule (2026-12):
  `npm run atlas:repair-exams:test` (or `:prod`) is a dry run that lists every
  change; `-- --apply` writes. It collapses a folder whose only content is one
  subfolder repeating it (`IGO 2020 › 2020`: problems and exam move up, the empty
  subfolder is marked rejected, nothing is deleted), sets the year of community
  exam problems from their folder, renames exam titles («OMM · OMM 2026» →
  «OMM 2026») and reports folders with problems and subfolders. Problems keep
  their order, «Problema N» titles and «Propuesto por @usuario» credit. A second
  run changes nothing. Locally: `MONGO_EXAM_REPAIR_URI=… npm run db:repair:exam-folders`
  (`server/src/lib/examRepair.js`).

### Suggestions and reports on problems and lessons

Every problem and lesson page has two actions for signed-in users:

| Action | What it is for | Stored as | Goes to |
| --- | --- | --- | --- |
| «Sugerir un cambio» | A content correction: wrong answer, typo, missing case. A message of 10–1000 characters | `Flag` (`POST /api/flags`) | Revisión |
| «Reportar» | Inappropriate content: spam, offensive, personal data… Same reasons as reporting a comment («otro» needs a note) | `ContentReport` (`POST /api/reports/content`) | Moderación |

One open suggestion and one open report per person per page. Every `Flag` is a
suggestion, including the ones sent before as «Reportar un error», so nothing
needed a migration.

- **Suggestions** are listed with `GET /api/flags` and closed with
  `POST /api/flags/:id/status` (`resolved` is shown as «Aplicada», `dismissed` as
  «Descartada», with an optional note). The review script works too
  (`npm run review -- flags | resolve-flag | dismiss-flag`).
- **Reports** are listed with `GET /api/reports/content` and closed with
  `POST /api/reports/content/:id/status` (resolved or dismissed, with an
  optional note). Comment reports keep their own routes (`/api/reports`).

### Proposed solutions, points and frames

- **«Proponer una solución»** sits under the official solution of every
  published problem. Signed-in users write a solution (20–20 000 characters,
  `$…$` formulas checked like the statement, with a live preview). It is stored
  as a `SolutionProposal` (`POST /api/solutions`), one pending per person per
  problem; many people may propose for the same problem.
- **Review:** Revisión › «Soluciones propuestas» (`GET /api/solutions/pending`,
  `POST /api/solutions/:id/approve | reject`, permission `solutions:review`).
  Editors and admins can edit the solution with a KaTeX preview and restore the
  submitted text with «Revertir a original». Approval publishes the reviewed text
  under the author's name and preserves the original. Both decisions are logged
  in «Cambios de editores» and send the author an in-site notification with a link
  to the problem and any optional message. Rejection also requires a reason.
- **Published:** accepted solutions appear under «Soluciones de la comunidad»
  (closed until opened), each credited «Solución de @usuario» with the author's
  avatar and frame (`GET /api/solutions/problem/:id`). The problem's own
  «Solución» never changes. The author sees their proposals in Mi Espacio ›
  Mis envíos and can withdraw a pending one (`DELETE /api/solutions/:id`).
- **Editing a published solution, by an editor or admin:** «Editar» under the
  solution opens the same editor with live preview, «Revertir a original»,
  «Guardar» and «Cancelar» (`PUT /api/solutions/:id`, permission
  `solutions:edit-any`, checked on the server). The change is public at once,
  the author stays credited, and the solution shows «Editado el <fecha>». The
  author gets an in-site notification (`solution-edited`); other admins get the
  usual «Cambios de editores» entry and notification.
- **Editing a published solution, by its author:** «Editar mi solución», on the
  solution and in Mi Espacio › Mis envíos (`POST /api/solutions/:id/edit`, the
  author only, checked on the server). The public text does not change: the edit
  waits in Revisión › «Soluciones propuestas» labeled «Edición», with a word diff
  against the published text. One pending edit per solution: editing again
  replaces it. Approving uses the same action as a new solution (`approve`, same
  id) and overwrites the published text in place: id, comments, points and credit
  stay, and the solution shows «Editado el <fecha>» (same mark for both kinds of edit; the editor's name stays in «Cambios de editores»). Rejecting needs a reason and leaves the
  published text as it was. The author sees «En revisión» on the solution and
  «Edición en revisión» / «Edición rechazada» in Mis envíos. If an editor edits
  the solution while an author's edit waits, the edit stays and is flagged
  «Conflicto» in Revisión. Storage is additive (`pendingEdit`, `editedBy`,
  `editedAt`, `editRejection` on `SolutionProposal`); older solutions need no
  migration.
- **Deleting a published solution:** «Eliminar» under the solution
  (`DELETE /api/solutions/:id`). The author can delete their own after a
  confirmation. Editors and admins can delete anyone's (permission
  `solutions:delete-any`, checked on the server) and must write a reason: the
  author gets it in an in-site notification (`solution-deleted`) and sees it in
  Mis envíos («Eliminada»); the decision is logged in «Cambios de editores» and
  admins are told when an editor takes it. A deleted solution leaves the page,
  any pending edit goes with it, and it stops counting for points and rankings.
  It is kept in the database with `status: 'deleted'`, `deletedBy`, `deletedAt`
  and `deleteReason`.
- **Points** (`server/src/lib/levels.js`) only come from what the team accepted,
  so nobody climbs by pressing «Resuelto» or posting comments: accepted problem
  +30, accepted solution +25 (only the first per problem), applied suggestion
  +10 (only the first per page). `lib/badges.js`
  recounts them and stores `User.points` whenever a profile or its badges are
  read and right after an approval or an applied suggestion.
- **Frames:** Lápiz (0), Bronce (100), Plata (500), Oro (1000), Olímpico (2000),
  drawn around the avatar everywhere it appears (`src/lib/frames.js`, artwork
  in `src/components/profile/FrameArt.jsx`). In «Editar perfil» a person picks any
  frame they have unlocked (`PUT /api/profiles/me { frame }`, 403 for a locked
  one); without a choice, or if they no longer reach it, the best one shows.
  Insignias shows the points, the progress to the next frame and how to earn
  points. Badges add «Soluciones aceptadas»: Primera solución (1), Solucionador
  (5), Maestro de soluciones (20).

- **Avatars bought with points:** every drawing costs points: the twelve
  original ones 10–25, then Gato de traje 30, Gato pensando 40, Sabelotodo 50,
  Gato gamer 75 and Gatito que se siente león 100 (`AVATAR_PRICES` in
  `server/src/lib/profile.js`, `price` in `src/lib/avatars.js`). The only free
  avatar is «π», the default for new accounts; accounts that had a shape show
  «π». Whoever already had one of the twelve original drawings keeps it for
  free, even after switching away (`freeAvatars`, never counted as spent); the
  rest stay locked. Editors and admins may use every drawing without paying. `POST /api/profiles/me/avatars/:id` buys one if the balance
  (points earned minus points spent) covers it; the owner's profile returns
  `unlockedAvatars` and `level.balance`. Spending never lowers the frame.

### Rankings

- **Page:** `/rankings` («Rankings» in the top bar). Two rankings: «Problemas»
  (published problems someone proposed, by approval date) and «Soluciones»
  (accepted solutions, by review date). «Esta semana» is live, with a
  countdown. «Este mes» covers the last 30 days, today included, so it does not
  empty on the 1st; it has no countdown and no prize. Weeks run Monday to Sunday,
  and both use Mexico City time. The address is `/rankings?periodo=semana|mes`; old
  `?semana=actual|pasada` links still open. `GET /api/rankings?type=problems|solutions&period=week|month`
  (`server/src/lib/rankings.js`, recomputed at most once a minute).
- **Ties:** places are never shared. With the same count, the higher place
  goes to whoever sent first: whose last counted problem or solution was
  submitted earliest (they reached that count first). «Sent» is when it was
  submitted (`createdAt`), not when the team approved it. If that is equal
  too, the earliest first item wins, then the username. The same order sets
  the podium and the stored prizes.
- **Who appears:** everyone with accepted work. Users can hide with «No aparecer
  en los rankings» in «Editar perfil» (`hideFromRankings`). Editors and admins
  appear unless an admin leaves them out in «Usuarios» (`teamRankingIncluded`).
  The page shows only the three podium places. Each person links to their Mi Espacio and can be
  followed from the page.
- **Prizes:** when a week ends, the top 3 of each ranking get a notification
  and no points: the prize is the frame. Places are stored once in
  `WeeklyAward`, so later changes never move them. For the following week they
  may wear a champion frame (`User.championFrame`: oro, plata or bronce, by
  their best place), chosen in «Editar perfil». Weeks are closed the first
  time anything asks after they end (`closeFinishedWeeks`, marked in
  `WeeklyClose`); no scheduled job is needed.

### Review (editors and admins)

**On the site:** `/panel/revision` («Revisión» in «Panel del equipo»), for
editors and admins. It lists new problems, changes to published problems,
proposed exam folders and suggestions, with a filter: «Todo», «Problemas» (new
problems, changes and suggestions on problems), «Teoría» (suggestions on
lessons) and «Carpetas». Open «Revisar» to edit the statement and solution with
a live math preview, keep or remove images, and adjust the classification
and exam details. «Revertir a original» restores both text fields. Each new
submission keeps its original text. Opening the queue captures the current
text of older pending submissions that lack a snapshot.

«Guardar cambios» keeps edits and the optional author message in the pending
submission. «Aprobar» publishes the reviewed version. «Rechazar» asks for a
reason. The avatar menu delivers the decision, optional message and any
rejection reason. Published community problems link the proposer’s avatar and
username to Mi Espacio on cards and on the problem page.

Proposed exam folders can be approved, renamed or rejected. Each suggestion shows the
page (with a link), the person, the message and the date, a link to «Editar
problema» or «Editar lección», and «Aplicada» / «Descartar» with an optional
note. The page calls `/api/review` and `/api/flags`, which run the same functions
in `server/src/lib/review/service.js` as the script, always applied, with the
signed-in person as reviewer.

**History and notifications:** every decision (approve, reject, rename a folder,
close a suggestion), on the site or with the script, is recorded in «Cambios de
editores» (`ContentRevision` with `kind: review`, `server/src/lib/activity.js`).
When an editor takes it, every admin also gets a notification that links to it.
Restoring a deleted problem stays admin-only.

**From a terminal:** `npm run review` (`server/src/scripts/review-submissions.js`)
uses the same functions (they can later run automatically after an upload).
With the private Atlas file, `npm run atlas:review:test -- <command>` and
`npm run atlas:review:prod -- <command>` run it without typing the address
(see [DEVELOPMENT.md](DEVELOPMENT.md#atlas-scripts)):

```sh
npm run review -- list                                   # pending problems and folders, open flags
npm run review -- show U-00001                           # full detail; for edits, what changes
npm run review -- approve U-00001 --as <editor or admin> --topics "Álgebra" [--tags "…"] [--folder "OMM › 2024" | --not-exam] [--number 3] [--title "…"] [--difficulty basico] [--attribution "…"]
npm run review -- reject U-00001 --as <editor or admin> --reason "Lo que debe corregir"
npm run review -- folders | approve-folder <id|path> | reject-folder <id|path> --reason "…" | rename-folder <id|path> --name "…"
npm run review -- flags | resolve-flag <id> [--note "…"] | dismiss-flag <id> [--note "…"]
npm run review -- deleted | restore U-00001
```

Changing commands are a dry run by default (or with `--dry-run`) and print what
would change. `--apply` writes and needs `REVIEW_DATABASE_CONFIRM` equal to the
database name. The target comes only from `MONGO_REVIEW_URI`, which must name
the database; the script never prints it. `--as` must be an editor or
admin account in that database. Approving a problem in a pending folder approves that folder too.
An approved problem is credited «Propuesto por @usuario» (after the exam path for
exam problems); `--attribution` replaces it. The author gets an in-site
notification when a submission is approved or rejected.

### Migration

Applied on 2026-11-21 to the `teacherperi` test database
(`npm run atlas:migrate:test -- --apply`) and to the live `teacherperi_prod`
database (`npm run atlas:migrate:prod -- --apply`); a second run on each changes
nothing.

`npm run db:migrate:roles-users` (dry run by default; `--apply` needs
`MONGO_MIGRATION_TARGET_URI` and `MIGRATION_TARGET_CONFIRM`) rewrites legacy role
values, creates «Exámenes» with the empty folders «OMM», «OMM Estatal», «OMMEB»,
«Centroamericana», «Iberoamericana» and «IMO», and files the problems of
the existing practice exams into «Exámenes › Prácticas TeacherPeri › <round>».
It is additive and idempotent.

### Images in problems

- **Who adds them:** anyone proposing a problem (under the statement or inside the optional solution), and editors
  and admins on `/panel/problemas/:id/editar` (under the statement or inside the
  solution). Up to 4 per problem, each with a required Spanish description (alt
  text, 5–300 characters). Editors and admins see them, with their descriptions, in Revisión.
- **Math in the description:** the description may use `$…$`. It is never shown
  on the page. Writers see a KaTeX preview under the field, and Revisión shows it
  rendered next to each image. The `alt` attribute gets plain text without `$`
  (`src/lib/mathAlt.js`: `\angle` → «ángulo», `^\circ` → «°», `\frac{a}{b}` →
  «a/b»; other commands keep their name). A lone `$` is refused like in the
  statement.
- **Upload:** `POST /api/images` with the file as the body. PNG, JPG or WebP up to
  5 MB, detected from the file's bytes (SVG and anything else is refused). The
  server turns it into WebP, at most 1200 px wide, without metadata (sharp).
- **Storage:** the `ProblemImage` collection in the same MongoDB database, never
  on Render's disk. A problem or proposal keeps `images: [{ image, alt, placement }]`.
  An upload nobody uses is deleted after a day; a picture removed from a draft or
  by an editor is deleted when nothing else uses it. Each person may keep at most
  12 unused uploads.
- **Serving:** `GET /api/images/:id`, public, `Cache-Control: max-age=31536000,
  immutable`. An image never changes: «Reemplazar» uploads a new one.
- **Space:** lesson-style geometry figures are stored at 10–15 KB each (12 KB on
  average, measured on the 9 figures in `public/figuras`), so a problem with one or
  two figures uses about 12–25 KB. The worst possible image (pure noise) is about
  385 KB.
