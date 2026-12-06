# Community submissions, exam folders and error reports

English · **[Español](es/SUBMISSIONS.md)**

Signed-in users (role `user` and up, see [ROLES.md](ROLES.md)) can propose
problems, propose exam folders and report errors. An editor or admin reviews proposed problems before publication.

## Confirming before sending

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

## Problems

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

## Solution (optional)

The author may add a solution or just the final answer (`solution`, up to
20 000 characters, with `$…$` formulas checked like the statement). It goes
through review with the rest of the proposal and, once approved, becomes the
problem's «Solución». A proposal without one leaves the live solution as it is.

## Tema and Subtema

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

## Exam folders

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

## Exam folders on the Exámenes page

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

## Suggestions and reports on problems and lessons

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

## Proposed solutions, points and frames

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

## Weekly rankings

- **Page:** `/rankings` («Rankings» in the top bar). Two rankings: «Problemas»
  (published problems someone proposed, by approval date) and «Soluciones»
  (accepted solutions, by review date). «Esta semana» is live, with a
  countdown; «Semana pasada» shows the champions. Weeks run Monday to Sunday
  in Mexico City time. `GET /api/rankings?type=problems|solutions&period=week|last`
  (`server/src/lib/rankings.js`, recomputed at most once a minute).
- **Ties:** places are never shared. With the same count, the higher place
  goes to whoever sent first: whose last counted problem or solution was
  submitted earliest (they reached that count first). «Sent» is when it was
  submitted (`createdAt`), not when the team approved it. If that is equal
  too, the earliest first item wins, then the username. The same order sets
  the podium and the stored prizes.
- **Who appears:** students only. Editors and admins are left out, and anyone
  can hide with «No aparecer en los rankings» in «Editar perfil»
  (`hideFromRankings`). Each person links to their Mi Espacio and can be
  followed from the page.
- **Prizes:** when a week ends, the top 3 of each ranking get a notification
  and no points: the prize is the frame. Places are stored once in
  `WeeklyAward`, so later changes never move them. For the following week they
  may wear a champion frame (`User.championFrame`: oro, plata or bronce, by
  their best place), chosen in «Editar perfil». Weeks are closed the first
  time anything asks after they end (`closeFinishedWeeks`, marked in
  `WeeklyClose`); no scheduled job is needed.

## Review (editors and admins)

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
the database; the script never prints it. `--as` must be an admin account in
that database. Approving a problem in a pending folder approves that folder too.
An approved problem is credited «Propuesto por @usuario» (after the exam path for
exam problems); `--attribution` replaces it. The author gets an in-site
notification when a submission is approved or rejected.

## Migration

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


## Images in problems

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
