# Features

English · **[Español](es/FEATURES.md)**

Everything TeacherPeri does today or aims to do. Each feature has a status:

- **Done:** live on https://teacherperi.vercel.app.
- **In progress:** being built; the note says where (branch or pull request).
- **Partial:** part of it is live; the note says which part.
- **Planned:** agreed, not started. **Today** says what the site does instead.

Update this file, and [es/FEATURES.md](es/FEATURES.md), in the same pull request
that changes a feature (see [CONTRIBUTING.md](CONTRIBUTING.md)).

_Last updated: 2026-12-01._

## Inicio (home)

| Feature | Status | Notes |
| --- | --- | --- |
| Home page: mission, «¿Cómo empiezo?», links to every section | Done | |
| «Problema del día» | Done | Picks a problem by the date in Mexico City. Shows the statement, never a title |
| Thanks to collaborators on Inicio | Planned | **Today:** `/colaboradores` is a «Próximamente» page that no menu links to |

## Rutas (study paths)

A Ruta is an ordered path through existing material. See
[CONTENT.md](CONTENT.md#rutas) for how it works.

| Feature | Status | Notes |
| --- | --- | --- |
| Rutas page with search and a tema filter | Done | `/rutas` shows a search box and the tiles «Todas», Álgebra, Combinatoria, Geometría, Teoría de números, Demostraciones and General, each with its count; `?tema=` opens one. A ruta can have several temas. Etiquetas are gone from Rutas. See [RUTAS_TEMAS.md](RUTAS_TEMAS.md) |
| Ruta pages: breadcrumbs, «En la Ruta» strip, previous and next step | Done | The address follows the path you took, e.g. `/rutas/preparacion-para-la-omm/...` |
| Mark a step complete; progress of parent Rutas | Done | Signed-in users only. Progress never locks content |
| OMM Ruta: Preparación (18 lessons) and Ciclo 1 (17 lessons) | Done | |
| OMM Ruta: Ciclo 2 | Partial | 2 of 13 lessons are live (modular arithmetic and linear congruences). The rest show «Próximamente» |
| OMM Ruta: Ciclos 3–5 | Planned | **Today:** their titles show «Próximamente» |
| Follow a Ruta, save it for later | Planned | Part of Mi Espacio. **Today:** only completed steps are saved; lessons can be saved to collections («Guardados» in Mi Espacio) |
| Universidad Ruta (applying to universities in the US and Canada) | Planned | Will use the same Ruta engine. **Today:** `/estudia-en-el-extranjero` is a «Próximamente» page («Universidad» in the footer) |

## Entrenamiento (libraries)

| Feature | Status | Notes |
| --- | --- | --- |
| Problemas: search, filters (área › subtema), pagination | Done | 330 problems in the content catalog; the live total may include community additions. A problem opens in a window with its comments |
| Simpler library filters: «Palabras clave» and Área › subtema | Done | Problemas and Teoría show one card: a keyword box that ignores accents and capitals (it also searches statements, tags and subtema names, and offers matching subtemas as shortcuts), then the 4 áreas as tiles; choosing one opens its subtemas. «Otros temas» holds «Cómo entrenar»… when they have items (Problemas leaves out «Demostraciones»). Exam folders are browsed on Exámenes; Problemas has no folder filter. The search box ignores accents, capitals, punctuation, hyphens and spaces («ma-mg» = «mamg» = «ma mg»), matches other names («palomar» → Principio de casillas) and forgives small typos: 1 change in words of 4–7 letters, 2 in longer ones («casilas», «pitagoras», «congruensias»). With no match it offers the closest subtemas as «¿Quisiste decir…?». Problemas and the Subtema picker use the same rules (`src/lib/topicMatch.js`). The «Tema curricular», «Etiqueta», «Nivel», «Año», «Colección» filters are gone. The API takes `?area=<name>` (matches the Topic tree or the older `tema`) and `GET /api/topics/counts` |
| Problemas: hints (each behind its own toggle) and solutions | Done | |
| Problem page with a stable link | Done | `/entrenamiento/problemas/:id` |
| Exam folder tree (e.g. Exámenes › OMM › OMM Estatal › Jalisco › 2023), usable as a filter | Done | The tree, the «Carpeta o examen» filter and new folders proposed by users work. «Exámenes» holds OMM (including OMM Estatal), OMMEB, Centroamericana, Iberoamericana, IMO and «Prácticas TeacherPeri» with the 3 practice exams (14 problems); added on the live database on 2026-11-21 |
| Teoría: 37 lessons with math, examples and practice | Done | Live site. The code also has the 12 missing Ciclo 2 lessons (49 lessons before Ciclo 3) |
| Teoría: new lesson format (definitions, theorems, figures, exercise boxes) | Done | All 49 lessons before Ciclo 3 use the new format in the code, with figures computed by scripts in `server/src/scripts/figures/`. `content:revise-theory` publishes them lesson by lesson: it revises the 37 existing ones, creates the 12 new Ciclo 2 lessons, and skips any lesson edited on the live site unless that exact version is accepted with `--accept-live`. Not yet run on any database |
| Local theory draft preview | In progress | Development only: `/dev/teoria-borrador/<lesson-slug>` renders rewrite data and collections without a database, with the lesson’s curriculum label and level |
| «Sugerir un cambio» and «Reportar» on lessons | Done | Same two actions as on problems (see below) |
| Exámenes: browse by competition and subfolder | Done | The page shows main folders as descriptive cards, only when they contain published exams, such as «TeacherPeri Originals» and «OMM»; «OMM Estatal» is inside «OMM». Opening a folder shows its exam cards directly, without an extra year button; other subfolders appear as folder cards. New competitions such as OMMEB appear automatically when they contain published exams. The only filter is the text search; the etiqueta filter is gone. |
| Exámenes: 3 practice exams | Done | Original TeacherPeri practice, not official OMM papers |
| Exámenes: OMM regional exams (Sureste, Occidente, Centro) | Done | 33 exams, 192 problems in «Exámenes › OMM Regional › <región> › <año>»: Sureste 2015–2021 and 2023–2025, Occidente 2016–2025, Centro 2007–2012, 2014–2016 and 2018–2021. Exams found only in English are translated into Spanish. 3 problems whose figure or statement is missing in the source stay as drafts. Problems show «Regional Sureste 2024 · Problema 3» and the credit «Olimpiada Mexicana de Matemáticas, Regional Sureste». Loaded with `content:import-exams` ([CONTENT_IMPORT.md](CONTENT_IMPORT.md#importing-official-exam-problems)) |
| Exámenes: OMCC (Centroamericana) and PAGMO | Done | Added on the live database on 2026-11-24. 27 OMCC exams (1999–2025) in «Exámenes › Centroamericana › <año>» and 5 PAGMO exams (2021–2025) in the new top-level folder «Exámenes › PAGMO › <año>»: 192 problems. OMCC 2008–2023 and PAGMO 2021–2024 carry the solutions published in Revista Tzaloa, each credited to its author when one is named (the Tzaloa issue number is not in the credit yet). Exams found only in English are translated into Spanish. Loaded with `content:import-exams` ([CONTENT_IMPORT.md](CONTENT_IMPORT.md#importing-official-exam-problems)) |
| Exámenes: one exam per exam folder, built from its problems | Done | Each exam folder that holds published problems gets one exam on Exámenes, titled from the folder path without repeats («OMM 2024», «OMM › OMM 2026» → «OMM 2026», «OMM Estatal 2023 · Jalisco»). Exam or carpeta is decided by content: a folder with no subfolders that holds problems shows as an exam card (whatever its name); a folder with subfolders is a «Carpeta de exámenes». Problems go in number order (no number goes last). It updates by itself when a problem is approved (site or `npm run review`), moved, renumbered, deleted or restored, or a folder is renamed; an exam with no problems left is unpublished, not deleted. The 3 practice exams are not touched. `npm run atlas:sync-exams:<test\|prod>` fills in folders that already had problems; `npm run atlas:repair-exams:<test\|prod>` repairs folders made before the content rule (dry run unless `-- --apply`). See [SUBMISSIONS.md](SUBMISSIONS.md#exam-folders-on-the-exámenes-page) On an exam page, a numbered problem shows its original number even when the exam is incomplete. |
| Images in problems (geometry) | Done | Up to 4 per problem, each with a required Spanish description. Users add them to the statement or optional solution when proposing; editors and admins see them in Revisión; editors add, replace or remove them (statement or solution). The description can use $…$ math: writers see a live preview, reviewers see it rendered next to each image, and the page never shows it (the `alt` text gets a plain version). Stored in MongoDB as WebP (max 1200 px), about 12 KB per figure. See [SUBMISSIONS.md](SUBMISSIONS.md#images-in-problems) |
| Global search across all libraries | Planned | **Today:** each library has its own search |
| Visual refresh of Inicio, Rutas, Entrenamiento, Listas, Contacto and lessons («cómic» style, penguin logo) | Done | Pull requests #18, #20 and #21 |
| Two mascots: TeacherPeri (penguin) and TeacherCath (cat) | Done | Together in «Sobre TeacherPeri» and the link preview; the footer word takes turns between TeacherPeri and TeacherCath; they take turns on the 404 page and «no results» notes. See [DESIGN.md](DESIGN.md) |
| Problem card presentation | Done | Problem cards show their area and one available subtopic as text in the colored strip, followed by the statement. Keep topic names in full, allowing them to wrap when necessary. The local-only `/dev/tarjetas-problemas` preview shows sample problem and exam cards with illustrative subtopics. Community exam problems show their custom title or «Problema N». Other contest headings identify the source problem. Problem difficulty is not displayed in public problem views or lesson practice boxes. |
| Problem subtopics | Done | November 2026 cleanup: each subtema belongs to one área ([CONTENT.md](CONTENT.md#áreas-and-subtemas) has the list), old cross-área labels were merged or removed, and every published problem was re-read so each of its áreas has a subtema of its own list. `npm run atlas:clean-topics:<test\|prod>` (guarded, backup first, re-runnable) applied it to the test and live databases. |

## Listas

| Feature | Status | Notes |
| --- | --- | --- |
| Exercise lists inside Entrenamiento | Done | «Listas» (`/entrenamiento/listas`) groups direct applications of theory by topic, with statements, hints and solutions in an ordered list. An exercise may appear in several lists. «Problemas» excludes classified exercises, while direct links and exam references continue to work. «Recursos externos» keeps links to other publishers. See [EXERCISE_LISTS.md](EXERCISE_LISTS.md) for classification and maintenance. |
| Collections («Guardar») | Done | «Guardar» on problem pages, the problem window and lessons opens «Guardar en una colección»: tick your collections or create one. Private unless marked «Pública»; rename, make public or private, delete from Mi Espacio › Guardados; one collection at `/perfil/<username>/colecciones/<id>` (old `/listas/` links redirect). The word «lista» is kept for the Listas page only. Problems and lessons only; Experiencias posts come later. See [PROFILES.md](PROFILES.md#guardados-collections) |

## Community

| Feature | Status | Notes |
| --- | --- | --- |
| Comments on problems: replies up to 3 levels, math with `$...$`, role badges | Done | Shown in the problem window and, since Mi Espacio, on the problem page too. Each comment has a link (`#comentario-<id>`) that scrolls to it and highlights it. Usernames link to profiles |
| Report a comment; delete a comment with a reason | Done | Authors delete their own comments. Editors and admins delete any comment and must give a reason |
| «@ Mencionar» and «Enlazar problema» buttons in the comment box | Planned | **Today:** the comment box has only the «$ LaTeX» button |
| Figures in comments | Planned | **Today:** text and math only |
| Propose a problem (statement, áreas, tags, optional exam folder and number) | Done | `/entrenamiento/problemas/proponer`. Goes live only after an admin approves it. See [SUBMISSIONS.md](SUBMISSIONS.md) |
| Propose an exam folder | Done | Only its author sees it until an admin approves it |
| «Mis envíos»: see, edit and delete your proposals | Done | `/mis-envios`, in the avatar menu |
| Confirmation step before sending to Revisión | Done | Proposing a problem, editing your own problem, proposing a community solution and editing your own published solution: the submit button opens «¿Confirmas el envío?» under the form, fields lock, and only «Confirmar envío» sends (once). «Seguir editando» or Escape go back. See [SUBMISSIONS.md](SUBMISSIONS.md#confirming-before-sending) |
| Credit on approved problems («Propuesto por @usuario») | Done | |
| «Sugerir un cambio» and «Reportar» on problems and lessons | Done | «Sugerir un cambio» is a content correction (wrong answer, typo, missing case): a message of 10–1000 characters that goes to Revisión. «Reportar» is for inappropriate content (same reasons as reporting a comment) and goes to Moderación. Signed-in users only; one open of each per person and page. Suggestions sent earlier as «Reportar un error» appear in Revisión as suggestions, with no migration |
| In-site notifications (proposal approved or rejected) | Done | In the avatar menu |
| Automatic review when a problem is proposed | Planned | **Today:** automatic checks run when saving; an editor or admin approves or rejects on `/panel/revision` (or with `npm run review`) |
| Moderation page for reports of inappropriate content | Done | `/panel/moderacion`, editors and admins. Only reports: comments, and problems and lessons reported with «Reportar». A reported problem or lesson links to the page and to «Editar», and is marked resolved or dismissed with an optional note. Reported comments are dismissed with a note, or deleted with a reason. Filters: open, resolved, dismissed. Content corrections are not here: they go to Revisión |
| Suggest changes to official problems and lessons | Done | «Sugerir un cambio» (message only). Editors and admins see them in Revisión, open «Editar problema» or «Editar lección» from there, and mark each one «Aplicada» or «Descartar» with an optional note |
| Review community solutions | Done | Editors and admins can preview solution text and attachments, remove images, restore the original draft, and include a message with the decision. The read-only review command (`npm run review -- solutions --json`) lists pending solution text, image URLs and descriptions. |
| Images in community solutions | Done | The solution form shares the problem proposal’s text and image fields. Up to four PNG, JPG or WebP files of 5 MB each, with an accessibility description for each image. Approved images appear with the solution. Authors can edit their attachments through Revisión; editors and admins can edit them directly in Edición. |
| Edit published community solutions | Done | Editors and admins: «Editar» in Panel › Edición › Soluciones changes any published solution at once («Editado el <fecha>»); the author is notified and admins see it in «Cambios de editores». Authors: «Editar mi solución» (on the solution and in Mi Espacio › Mis envíos) sends the change to Revisión as an «Edición» with a diff; the published text and images stay until the edit is approved, then it is replaced in place («Editado el <fecha>»). One pending edit per solution; a conflicting editor change is flagged. «Eliminar»: authors delete their own; editors and admins delete anyone's (Panel › Edición › Soluciones) with a reason the author is told; it stops counting for points. See [SUBMISSIONS.md](SUBMISSIONS.md#proposed-solutions-points-and-frames) |
| Follow other users | Done | «Seguir» / «Siguiendo» on a profile; follower and following lists on each profile. No notification for new followers yet |
| Threads (a forum separate from problem comments) | Planned | **Today:** discussion happens only in the comments under each problem |

## Accounts and roles

| Feature | Status | Notes |
| --- | --- | --- |
| Sign up and log in with email and password | Done | |
| Three roles: User, Editor, Admin | Done | See [ROLES.md](ROLES.md). Accounts saved with the old six roles are read as the new ones |
| Editor screens: see every report, edit any problem or lesson | Done | «Panel del equipo» in the avatar menu (`/panel`). A small «Editar» next to «Sugerir un cambio» and «Reportar» (editors and admins only) opens a problem in `/panel/problemas/:id/editar` (title, statement, hints, solution, áreas, tags, exam folder and number, with live math preview; the folder picker can create an approved folder; moving a community problem to another folder also moves its automatic credit and year). The same «Editar» on a lesson opens `/panel/teoria/:id/editar` (title, summary and lesson text, with the real lesson renderer as preview, including its problem boxes). The lesson text is still plain markup, but each box, heading and formula is colored the way it looks on the page. A toolbar above it inserts markup at the cursor or around the selection: «Bloque» (every box, plus Figura and Tabla), «Título» (section or subsection), «Problema» (searches the problem bank and inserts a box with the chosen problems) and «$ LaTeX». Changes publish at once; each save records who, when and every field before and after |
| Panel › Edición: fix approved or pending content | Done | `/panel/edicion`, editors and admins, three tabs. **Carpetas**: the whole exam-folder tree (approved and pending) with search; per folder «Crear subcarpeta», «Renombrar», «Mover a…», «Fusionar con…» and «Eliminar». Each action first lists what will change, then applies. Renaming, moving or merging carries the automatic credit of the problems inside («USAMO › USAMO 2021. Propuesto por @…») and, for community problems, their competition and year. «Fusionar» moves problems, the exam, pending proposals and subfolders into the other folder and hides the emptied one (never deleted). «Eliminar» hides an empty folder and asks for a destination when it holds anything. A folder cannot move into itself or one of its subfolders, sibling names stay unique, and Exámenes updates after every action. **Problemas**: search by statement, folder or @author, any status; «Ver problemas» on a folder lists its problems. Problems are named by folder and number («USAMO › USAMO 2021 · Problema 1»), never by internal code. «Editar» opens «Editar problema»; «Soluciones (N)» shows that problem's published community solutions with «Editar» and «Eliminar». **Soluciones**: published community solutions by problem or @author, with «Editar» and «Eliminar» (same rules as on the problem page). Every action is listed in «Cambios de editores» and notifies the admins when an editor does it. Public pages look the same for everyone except the small «Editar». See [SUBMISSIONS.md](SUBMISSIONS.md#exam-folders) |
| Review screen (editors and admins) and admin screens | Done | `/panel/revision`, editors and admins: every proposal in one list, with a «Todo / Problemas / Teoría / Carpetas» filter. Edit and preview the statement and solution, restore the original, adjust classification and exam details, and save a pending review. The proposer receives the decision and optional message. Reviewers can also approve, rename or reject proposed exam folders; close suggestions. Same logic as `npm run review`, which still works. Every decision shows in «Cambios de editores»; when an editor takes it, admins get a notification. |
| Panel › Usuarios | Done | Admins can combine a username or email search with a role filter and see the total matching accounts. They can promote Editors to Admin and demote other Admins. Self-demotion and demotion of the last Admin are blocked. Role changes appear in «Cambios de editores» and notify the affected account. |
| Admins notified when an editor changes something | Done | In-site notification to every other admin («@edith editó TP-M03 «…»: pistas»), linking to `/panel/cambios/:id` with the before and after of each field. `/panel/cambios` lists every change |
| Sign in with Google | Planned | |
| Email verification | Planned | Needs an email service and our own domain |

## Mi Espacio (personal area)

| Feature | Status | Notes |
| --- | --- | --- |
| Profile page `/perfil/<username>` («Mi Espacio» in the avatar menu) | Done | Profile card, «En números» and tabs: Actividad, Comentarios, Guardados, Mis envíos, Insignias. Visitors see only Comentarios, Guardados and Insignias. The email, Actividad, the solved list, Mis envíos and private collections are only sent to the owner by the server. Only Editors and Admins have role badges on profiles, comment threads, author credits, and community solutions. See [PROFILES.md](PROFILES.md) |
| «Editar perfil»: preset avatars and a short description | Done | 12 preset avatars (no uploads) and up to 160 characters. Shown in the navbar, on comments and in follower lists |
| «Lo resolví» on problems | Done | The student marks a problem solved (nothing checks the answer). Counts as «problemas resueltos». The owner clicks that number to see which ones (statement, área, date; filter by área); visitors only see the number |
| «Buscar usuarios» on every profile | Done | Username search from 2 characters (prefix, any case), up to 20 results with avatar, role and «Ver perfil». Public fields only, rate limited. See [PROFILES.md](PROFILES.md#buscar-usuarios) |
| Earned badges | Done | Problems solved (1/10/50), comments (1/10/50), accepted problems (1/5/20), applied suggestions (1/5/20), and Editor/Admin. Never taken away. See [PROFILES.md](PROFILES.md#lo-resolví-and-badges) |
| Followed Rutas, «continue where you left off» | Planned | **Today:** Actividad lists your recent comments, saves, solves, proposals and suggestions |

## Other pages

| Feature | Status | Notes |
| --- | --- | --- |
| Recursos: external resources by category | Done | `/recursos`. No menu links to it yet. A tag filter is planned |
| Contacto | Done | Title «Contáctanos». The contact form works for signed-in users; choosing «Otro» in «¿Quién eres?» or «Motivo del mensaje» shows a required text field (up to 100 characters) to describe it. «Correo» opens contacto@teacherperi.com and Instagram opens @teacherperi_. LinkedIn has no page yet, so it leads to «Página no encontrada» |
| Colabora (how to collaborate) | Planned | **Today:** use Contacto |
| Experiencias (blog by past olympians) | Planned | **Today:** «Próximamente» page |
| Rankings (weekly league: podium and last week's champions) | Done | `/rankings` is public. Problems and Solutions show only the three podium places for both weeks. The ranking started November 23, 2026 ends December 6; normal weeks resume December 7. Last week’s view omits the empty podium notice and the prompt to submit when you have no place. Editors and Admins are included by default. An Admin can exclude individual team accounts from the Problems and Solutions rankings for either week in «Usuarios». Account statistics are preserved. Regular users keep their existing profile privacy preference. |
| Equipo (team page) | Done | `/equipo`: two cards, Elías (TeacherPeri) and Catherine (TeacherCath), each opening their own page (`/equipo/elias`, `/equipo/catherine`, one file each in `src/pages/equipo/`), which each of them decorates. Linked from «Conócenos» in Inicio. `/equipo/elias/recruiter` is Elías's portfolio page (`EliasRecruiterPage.jsx`, Peri's workshop; its words are in `eliasRecruiterContent.js`): only reachable by its URL, not in the navbar, the sitemap or any link on the site. It is the only page in Spanish and English: `?lang=es` or `?lang=en`, then the visitor's last choice, then the browser's language, with an ES / EN switch at the top right. The CV button shows once `CV_URL` points to a file in `public/cv/`. `/equipo/elias/recruiter/v3` (`EliasRecruiterV3Page.jsx`, words in `eliasRecruiterV3Content.js`) is a proposal with another layout to compare: the six sections load on the first screen as Peri's armour is built and become links when ready, «Estudios» is a hangar where the jet is built part by part and leaves through the window, and the tools open from the four parts of a reactor. One of the two will be removed once Elías picks |

## Site and hosting

| Feature | Status | Notes |
| --- | --- | --- |
| «Cómic refinado» design system | Done | Colors, fonts and shared styles in `src/index.css`. Rules in [DESIGN.md](DESIGN.md) |
| Works on phones (375 px and up) | Done | |
| Hosting: Vercel (website), Render (API), MongoDB Atlas (database) | Done | See [DEPLOYMENT.md](DEPLOYMENT.md) |
| Own domain | Planned | **Today:** teacherperi.vercel.app |

Problem credits use the full competition name and, only when known, the original proposer; TeacherPeri originals show their concise source. Exercise lists omit internal codes, and theory cards and pages omit difficulty.
