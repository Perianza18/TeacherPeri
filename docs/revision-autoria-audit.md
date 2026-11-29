# Community problem review audit

Baseline `e809da0` on `main`. This audit describes the application code. Atlas record counts require a migration dry run.

## Submission and publication

| User action | Implementation |
| --- | --- |
| Propose or update a problem | `src/pages/ProponerProblemaPage.jsx` opens `src/components/submissions/ProblemSubmissionForm.jsx`. The form uses `MathText` for both previews, `ImagesField`, `VocabularyPicker` and `ExamFolderPicker`. |
| Review a problem | `src/pages/panel/RevisionPage.jsx` contains `SubmissionCard`, `ReviewForm` and `ReviewFields`. Decisions pass through `server/src/routes/review.routes.js` to `server/src/lib/review/service.js`. |
| Read a problem | `src/components/training/LibraryCard.jsx` renders library cards. `src/pages/LibraryDetailPage.jsx` renders the problem page and the problem rows for lists and exams. `src/pages/ExerciseListsPage.jsx` renders exercise-list rows separately. |
| View a solution author | `SolutionItem` in `src/components/solutions/CommunitySolutions.jsx` renders `Avatar` and links the username with `profilePath`. |
| Receive a review decision | `server/src/models/Notification.js` addresses a single user. The review service already sends approval and rejection messages to the submitter. `server/src/routes/notifications.routes.js` serves the account's inbox and `src/components/Navbar.jsx` displays its unread count. |

`server/src/routes/submissions.routes.js` writes the authenticated user's ID to both `Problem.author` and `ProblemSubmission.author`. The submission references the draft by `ProblemSubmission.problem`. Approval updates that same problem, preserving its author. It does not repair a missing author. A backfill can use approved creation submissions to distinguish the proposer from someone who edited a published problem. The library's nested problem projection currently omits author information. Contest credits in `src/lib/problemPresentation.js` use the verified original author recorded in the source attribution.

## Titles

`derivedProblemFields` in `server/src/lib/submissions.js` joins the exam folder names with “ · ” and appends “Problema N” when the number exists. Without a number it saves the path alone. It gives community non-exam drafts the internal title “Problema propuesto”. Review can override the derived title at approval. The proposal schema has no title input field. `sourceProblemTitle` in `src/lib/problemPresentation.js` only shows recognized source titles or reconstructs a heading from contest metadata and a number. Exam lists also use `examProblemTitle` in `src/lib/libraryPaths.js`.

## Classification

This table records the classification system at the time of the authorship audit. The subsequent Rutas and Exámenes changes are documented in [Temas por ruta](RUTAS_TEMAS.md). Paths are relative to the directory in the first column.

| Directory | Readers and writers |
| --- | --- |
| `server/src/models` | `Topic.js` stores áreas and subtemas as a parent-child tree. `Tag.js` stores a separate controlled vocabulary. `Problem.js` stores legacy `tema`, topic IDs and tag IDs. `ProblemSubmission.js` stores proposed topic and tag IDs. `Theory.js` and `List.js` use both vocabularies. `Exam.js` and `Path.js` have tags and no topics field. |
| `server/src/routes` | `tags.routes.js` and `topics.routes.js` expose vocabulary and topic counts. `library.utils.js` handles keyword lookup, area, descendants and population. `problems.routes.js`, `theory.routes.js`, `lists.routes.js`, `exams.routes.js`, `paths.routes.js` and `paths.utils.js` serve library filters or metadata. `profiles.routes.js` projects problem metadata. `submissions.routes.js`, `review.routes.js` and `editor.routes.js` handle creation and changes. |
| `server/src/lib` | `submissions.js`, `topics.js`, `contentEdits.js`, `review/checks.js` and `review/service.js` load, validate or write classification. `topicCleanup.js` plans existing vocabulary and problem updates. |
| `src/components` | `submissions/ProblemSubmissionForm.jsx` and `submissions/VocabularyPicker.jsx` read and submit both vocabularies. The picker hides the reserved team tag from ordinary users. Training uses `training/LibraryCollection.jsx`, `training/LibraryCard.jsx` and `training/filters/{AreaFilters.jsx,FilterParts.jsx,areaTree.js}`. |
| `src/pages` and `src/lib` | Submission and editing consumers include `ProponerProblemaPage.jsx`, `MisEnviosPage.jsx`, `panel/RevisionPage.jsx` and `panel/EditarProblemaPage.jsx`. Other readers include `Problemas.jsx`, `LibraryDetailPage.jsx`, `ExerciseListsPage.jsx`, `HomePage.jsx`, `RutasPage.jsx` and `PathPage.jsx`. Shared helpers include `submissions.js`, `topics.js`, `topicMatch.js` and `problemPresentation.js`. Rutas fetches the shared tags endpoint for its own filter. |
| `server/src/data` and `server/src/seed.js` | The development seed inserts `problemasReales.js` records with legacy área values. `mvpManifest.js` creates the reserved “Original TeacherPeri” tag and assigns it to content. `validateMvpContent.js` checks references. Other relevant inputs include `ommLaunchContent.identity.js`, `topicAliases.js`, `topicCleanup.js` and `problemTopicFixes.js`. |
| `server/src/migrations` and `server/src/scripts` | `import-mvp-content.js`, `apply-omm-launch-content.js` and `revise-theory-lessons.js` account for tags when constructing or matching content. The exam importer `import-exam-problems.js` resolves input `subtopics` to tags and `subtopicTopics` to children of the specified área. `clean-up-topics.js` runs topic cleanup, `review-submissions.js` exposes review vocabulary fixes, and `atlas.js` selects the target for supported commands. |

The requested migration covers problems. Removing the shared tag model or endpoint also affects non-problem libraries, including Rutas and Exámenes, which have no área field for the proposed mapping. “Original TeacherPeri” records provenance. It needs to appear in the unmapped report if it occurs on test problems. Confirm the intended library scope before implementation.
