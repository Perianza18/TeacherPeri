# TeacherPeri

English · **[Español](README.es.md)**

**A free, Spanish-language training site for math olympiad students.**
Theory, problems, past exams and guided study paths, in one place.

**[Visit www.teacherperi.com](https://www.teacherperi.com)**

![TeacherPeri home page, with the problem of the day](docs/images/home.webp)

## Why we built it

Good olympiad material in Spanish is scattered across PDFs, old web pages and
personal folders. We trained for the Mexican Math Olympiad (OMM) that way, and
TeacherPeri is the site we wish we had found when we started. Anyone can read
everything without an account.

On the live site in December 2026:

| Problems | Exams | Theory lessons | Exercise lists |
| --- | --- | --- | --- |
| 1,300+ | 177 | 49 | 49 |

## What you can do on it

- **Follow a study path.** The OMM path orders the lessons and saves your progress.
- **Search problems** by area, subtopic or keyword. The search accepts missing
  accents and small typos, so «pitagoras» and «casilas» both work.
- **Read illustrated lessons** with definitions, proofs, figures and practice.
- **Practice with past exams**, including Mexican regionals, OMCC and PAGMO.
- **Take part.** Students propose problems and solutions, comment, save
  collections, earn badges and appear in the weekly rankings.
- **Run the site as a team.** Editors review proposals, handle reports and fix
  content from their own panel, and every direct edit is recorded.

| A theory lesson | The problem library |
| --- | --- |
| ![Lesson on Ceva's theorem with a figure](docs/images/lesson.webp) | ![Problem cards with rendered math](docs/images/problems.webp) |

## How it is built

```
Browser ──► React site (Vercel) ──► Express API (Render) ──► MongoDB Atlas
```

| Part | Tools |
| --- | --- |
| Website | React 19, React Router, Vite, Tailwind CSS v4, KaTeX |
| API | Node.js, Express 5, Mongoose, JSON Web Tokens |
| Database | MongoDB Atlas |
| Tests | Vitest, Supertest, Playwright, GitHub Actions |

Some parts worth a look in the code:

- **Permissions checked on the server.** There are three roles and one permission
  table. The API reads the role from the database on every request, so a role
  change applies at once. ([permissions.js](server/src/lib/permissions.js))
- **One review flow, two ways in.** The team panel and a command-line tool share
  the same review code, and the tool can show each change before saving it.
  ([service.js](server/src/lib/review/service.js))
- **Typo-tolerant search.** Topic matching uses an edit distance that also counts
  swapped letters, with a limit that depends on word length.
  ([topicMatch.js](src/lib/topicMatch.js))
- **Exams that build themselves.** When a problem is approved, moved or
  renumbered, the exam for its folder updates too.
  ([examSync.js](server/src/lib/examSync.js))
- **Guarded content imports.** Scripts preview their changes by default, ask for
  the database name before writing, and save the import in one transaction.
  ([import-mvp-content.js](server/src/migrations/import-mvp-content.js))
- **Tests at three levels.** More than 600 unit and database tests, plus browser
  tests that run at desktop and phone sizes. GitHub Actions runs them on every push.

[ARCHITECTURE.md](docs/ARCHITECTURE.md) covers the folders, API and data model.

## Who builds it

- **Elías Perianza Robles**: [GitHub](https://github.com/Perianza18) ·
  [portfolio](https://www.teacherperi.com/equipo/elias/recruiter?lang=en)
- **Catherine González**: [GitHub](https://github.com/catherinegd7) ·
  [team page](https://www.teacherperi.com/equipo/catherine)

## What comes next

Later cycles of the OMM path, a blog by past olympians («Experiencias») and a
guide to applying to universities abroad. These pages say «Próximamente» today.

## Run it on your computer

You need Node 22.13 or newer, npm and MongoDB.

```sh
npm ci
cp .env.example .env     # then set JWT_SECRET
npm run server           # API on http://localhost:4000
npm run dev              # website on http://localhost:5173, in a second terminal
```

The database starts empty. [DEVELOPMENT.md](docs/DEVELOPMENT.md) explains how to
[load the real content](docs/DEVELOPMENT.md#run-the-site-with-the-real-content), run the tests and deploy.

## More documentation

| Guide | What it covers |
| --- | --- |
| [ARCHITECTURE](docs/ARCHITECTURE.md) | Folders, pages, API and data model |
| [DEVELOPMENT](docs/DEVELOPMENT.md) | Setup, tests, scripts and deployment |
| [CONTENT](docs/CONTENT.md) | Writing, classifying and importing lessons, problems and exams |
| [COMMUNITY](docs/COMMUNITY.md) | Roles, profiles, proposals, review and rankings |
| [DESIGN](docs/DESIGN.md) | The design guide every screen follows |
| [CONTRIBUTING](docs/CONTRIBUTING.md) | Branches, pull requests and rules |
