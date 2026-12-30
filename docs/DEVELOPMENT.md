# Development

English · **[Español](es/DEVELOPMENT.md)**

## Setup

You need Node 22.13 or newer (22, 24 or 26+; `.nvmrc` says 22.13.0), npm and
MongoDB.

```sh
npm ci
cp .env.example .env
# Make a secret and put it in JWT_SECRET inside .env:
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm run server     # API on http://localhost:4000
npm run dev        # website on http://localhost:5173 (in a second terminal)
```

The API starts with an empty database. To load the real content (Rutas, lessons,
problems), follow [Run the site with the real content](#run-the-site-with-the-real-content). In short:
`npm run db:local:start` starts a local MongoDB replica set on port 27018,
`npm run content:import` loads the content, and `npm run content:check` shows
what the API sees.

Never point your local `.env` at the live database.

### Settings (`.env`)

| Variable | What it is |
| --- | --- |
| `MONGO_URI` | The database the API uses |
| `JWT_SECRET` | Secret that signs sign-in tokens. Required |
| `PORT` | API port (4000) |
| `CLIENT_ORIGIN` | The website address the API accepts requests from (`http://localhost:5173`) |
| `VITE_API_URL` | The API address the website calls (`http://localhost:4000`). Public: never put a secret in a `VITE_*` variable |
| `TRUST_PROXY_HOPS` | Only in production behind a proxy (see [Deployment](#deployment)). Leave it unset locally |

## Checks before a pull request

```sh
npm run content:validate   # the official content files are consistent
npm run lint
npm run test:unit
npm run build
```

Database tests need MongoDB running as a replica set on your own computer and a
throwaway database named `teacherperi_test` (or `teacherperi_test_<suffix>`).
They erase that database when they finish:

```sh
MONGO_TEST_URI=mongodb://127.0.0.1:27017/teacherperi_test npm run test:integration
```

Browser tests (desktop and phone) use fake API answers, so they need no database:

```sh
npx playwright install chromium
npm run test:browser
```

GitHub Actions (`.github/workflows/ci.yml`) runs all of these on every push and
pull request, plus a real content import into a fresh database on Linux and macOS.

## Test lesson

`npm run dev` adds a page that is not in the live site: `/dev/teoria-prueba`.
It shows every lesson block, so you can check a change to the lesson page
without touching real content.

## Resetting a local database

`npm run db:reset:dev` **erases** the problems and folders of a local database
and fills it with old sample problems. You rarely need it: `content:import` is
the normal way to get content. It only runs with all three settings below, only
on a database on your own computer named `teacherperi_dev`, and refuses a
database that holds comments. Accounts are kept.

```sh
NODE_ENV=development MONGO_DEV_RESET_URI=mongodb://127.0.0.1:27017/teacherperi_dev RESET_DATABASE_CONFIRM=teacherperi_dev npm run db:reset:dev
```

## npm scripts

| Script | What it does |
| --- | --- |
| `dev`, `build`, `preview` | Website: dev server, production build, preview the build |
| `server`, `start` | API: with auto-reload, or plain (production) |
| `lint` | ESLint |
| `test`, `test:unit`, `test:integration`, `test:browser` | Tests (`test` runs unit and integration) |
| `content:validate` | Checks the content files without a database |
| `content:import` | Loads the official content into a database ([Importing content](CONTENT.md#importing-content)) |
| `content:revise-theory` | Publishes rewritten lessons ([Importing content](CONTENT.md#revising-rewritten-theory-lessons)) |
| `content:check` | Shows what content the API's database has (read-only) |
| `content:import-exams` | Imports official exam problems from prepared files, such as the OMM regional exams, the OMCC and the PAGMO ([Importing content](CONTENT.md#importing-official-exam-problems)) |
| `users:set-role` | Changes one account's role ([Roles and permissions](COMMUNITY.md#roles-and-permissions)) |
| `review` | Reviews proposals, exam folders and error reports ([Submissions, exams and review](COMMUNITY.md#submissions-exams-and-review)) |
| `db:migrate:roles-users` | One-time migration for the three roles and exam folders ([Submissions, exams and review](COMMUNITY.md#migration)) |
| `db:migrate:ruta-temas` | One-time migration: rutas get their temas, rutas and exams lose etiquetas ([Temas per ruta](CONTENT.md#ruta-temas-migration)) |
| `db:migrate:solution-notes` | One-time migration: a problem whose solution is only a «Nota:» line gets it in `sourceNote` and loses the solution ([Importing content](CONTENT.md#importing-content)) |
| `db:add:external-resources` | Adds the external resources of `mvpManifest.js` that the database lacks; never changes or deletes one |
| `atlas:<tool>:test`, `atlas:<tool>:prod` | Run `migrate`, `review`, `set-role`, `revise-theory`, `import`, `sync-exams`, `repair-exams`, `import-exams`, `clean-topics`, `ruta-temas`, `solution-notes` or `external-resources` against Atlas using the private Atlas file ([below](#atlas-scripts)) |
| `db:local:start` | Starts a local MongoDB replica set ([Run the site with the real content](#run-the-site-with-the-real-content)) |
| `db:reset:dev` | **Erases** the problems and folders of a local `teacherperi_dev` database and fills it with old sample problems. Local only |
| `curriculum:preview:omm`, `curriculum:preview:omm-content` | Print the OMM Ruta and its content without a database |
| `db:apply:omm-curriculum`, `db:apply:omm-content-batch1`, `db:backfill:problem-categories` | Older one-time local migrations from before `content:import` |

Scripts that write to a database run as a dry run unless you pass `--apply` and
confirm the database name. See the safety rules in
[ARCHITECTURE.md](ARCHITECTURE.md#safety-rules-built-into-the-code).

## Atlas scripts

The `atlas:*` scripts run a guarded database script against one Atlas database
without typing its address. They read a private file that lives outside the
repository and OneDrive, `~/.config/teacherperi/atlas.env` (`chmod 600`), with
two lines:

```sh
ATLAS_TEST_URI=mongodb+srv://<user>:<password>@<cluster>/teacherperi?<options>
ATLAS_PROD_URI=mongodb+srv://<user>:<password>@<cluster>/teacherperi_prod?<options>
```

An older file with a single `ATLAS_URI=` line also works: the scripts point it at
the right database. The wrapper (`server/src/scripts/atlas.js`) refuses a string
whose database name does not match its target, never prints a string, and hands
it to the tool through the tool's own variable.

| Script | Tool |
| --- | --- |
| `atlas:migrate:test`, `atlas:migrate:prod` | `db:migrate:roles-users` |
| `atlas:review:test`, `atlas:review:prod` | `review` |
| `atlas:set-role:test`, `atlas:set-role:prod` | `users:set-role` |
| `atlas:revise-theory:test`, `atlas:revise-theory:prod` | `content:revise-theory` |
| `atlas:import:test`, `atlas:import:prod` | `content:import` |
| `atlas:sync-exams:test`, `atlas:sync-exams:prod` | `db:sync:exam-folders` (one exam per exam folder on Exámenes) |
| `atlas:repair-exams:test`, `atlas:repair-exams:prod` | `db:repair:exam-folders` (repairs exam folders made before the «exam or carpeta by content» rule) |
| `atlas:import-exams:test`, `atlas:import-exams:prod` | `content:import-exams` (give the folder with the exam files after `--`) |
| `atlas:clean-topics:test`, `atlas:clean-topics:prod` | Subtema cleanup and problem re-classification (`server/src/scripts/clean-up-topics.js`, [CONTENT.md](CONTENT.md#áreas-and-subtemas)) |
| `atlas:ruta-temas:test`, `atlas:ruta-temas:prod` | `db:migrate:ruta-temas` (ruta temas, [Temas per ruta](CONTENT.md#ruta-temas-migration)) |
| `atlas:solution-notes:test`, `atlas:solution-notes:prod` | `db:migrate:solution-notes` (source notes that were stored as solutions) |
| `atlas:external-resources:test`, `atlas:external-resources:prod` | `db:add:external-resources` (new cards for «Recursos externos») |

Each one is a dry run (or read only) unless `--apply` follows `--`, for example
`npm run atlas:migrate:test -- --apply`. With `--apply` the wrapper confirms the
database name for the tool. Writes to `teacherperi_prod` need the owner's OK first.

## Run the site with the real content

The content lives in files in the repository, but the API reads MongoDB, not
those files. A dry run that reports `create:1148` means none of the 1148 records
are loaded yet. A standalone MongoDB allows the dry run but refuses `--apply`,
because the importer uses a transaction. Do not remove that protection.

### Local setup without touching your existing MongoDB

You need `mongod` installed and on your PATH (the usual MongoDB install on macOS
or Linux). From the repository root:

```sh
npm ci
npm run db:local:start
```

This starts a dedicated replica set, bound only to `127.0.0.1:27018`, with its
data in `.local/mongodb` inside the repository (ignored by Git). It does not
touch a MongoDB already running on `27017`. You can run it again: it checks the
running process before setting anything up. If another process uses `27018`, it
stops without changing it. Do not delete `.local/mongodb`; it is this project's
local database. The command uses a separate Node process instead of
`mongod --fork`, which MongoDB refuses on macOS. If it fails before creating
`mongod.log`, the startup error is saved in `.local/mongodb/startup.log` and shown
in the terminal.

In your private `.env`, use **the same address** for the API and the importer:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27018/teacherperi_dev?directConnection=true
MONGO_CONTENT_IMPORT_URI=mongodb://127.0.0.1:27018/teacherperi_dev?directConnection=true
```

Keep your `JWT_SECRET`, `PORT=4000`, `CLIENT_ORIGIN=http://localhost:5173` and
`VITE_API_URL=http://localhost:4000`. This database starts empty; accounts you
created in another local database stay there and are not copied.

```sh
npm run content:import -- --dry-run
CONTENT_IMPORT_CONFIRM=teacherperi_dev npm run content:import -- --apply
npm run content:import -- --dry-run
npm run content:check
```

The second dry run must report `create:0`, `promote:0` and `keep:1148` for a fresh
import of the current content. `content:check` reads **MONGO_URI**, the database
the API uses, without writing. It must show `atomicImportSupported:true` and
`ommRoot:"published"`.

Restart `npm run server` and `npm run dev` after editing `.env` (in separate
terminals). Then open:

- http://localhost:5173/rutas/preparacion-para-la-omm
- http://localhost:4000/api/paths/preparacion-para-la-omm

The API address must answer with the Ruta. If the API works and the page does
not, check `VITE_API_URL` and restart Vite. If `content:check` sees content but
the API does not, restart the server: it may still use the old address.

The database process keeps running after the command ends. To stop it cleanly,
from the repository root run `mongod --shutdown --dbpath "$PWD/.local/mongodb"`
if your version supports it, or send SIGTERM to the PID shown in
`.local/mongodb/mongod.log`. Do not stop the service on `27017`. Run
`npm run db:local:start` again after restarting your computer.

For the live site, see [Deployment](#deployment) and the importer guide
[Importing content](CONTENT.md#importing-content). This local database must never be exposed
to the internet or used as production infrastructure.

## Deployment

The site is live. Every merge to `main` redeploys the website and the API
automatically.

| Part | Host | Address |
| --- | --- | --- |
| Website | Vercel (Hobby plan), project `teacherperi` | https://www.teacherperi.com (`teacherperi.com` and `teacherperi.vercel.app` redirect to it) |
| API | Render (free plan, US East), service `teacherperi-api` | https://teacherperi-api.onrender.com |
| Database | MongoDB Atlas (free M0 cluster), database `teacherperi_prod` | — |

The free Render plan sleeps when nobody uses it, so the first request after a
quiet period can take about a minute.

Vercel also builds a preview of every pull request; its link appears in the pull
request checks.

### Settings

Secrets live only in the hosts' dashboards, never in the repository, a pull
request or a `VITE_*` variable.

**Render (API):** `NODE_ENV=production`, `MONGO_URI` (a database user that can
only read and write `teacherperi_prod`), `JWT_SECRET`,
`CLIENT_ORIGIN=https://www.teacherperi.com` and `TRUST_PROXY_HOPS=3`.
Build with `npm ci`; start with `npm start`.

`TRUST_PROXY_HOPS` tells the API how many proxies sit in front of it, so the
request limits count each visitor and not the proxy. On Render it must be 3
(Cloudflare plus two Render relays). It was measured: with 3, the general
request limit counter (300 per 15 minutes on `/api`) drops by exactly one per
request from one computer, and a fake
`X-Forwarded-For` header does not reset it. With 1 or 2 the counter splits
across several addresses. If the hosting changes, measure again with the same
two checks (watch the `RateLimit-Remaining` response header).

**Vercel (website):** `VITE_API_URL=https://teacherperi-api.onrender.com` (no
trailing slash), build `npm run build`, output `dist`. `vercel.json` sends every
page address to `index.html`, so refreshing a deep link such as `/rutas/...`
works.

### Changing data on the live database

Only through the guarded scripts ([CONTENT.md](CONTENT.md),
[Roles and permissions](COMMUNITY.md#roles-and-permissions), [Submissions, exams and review](COMMUNITY.md#submissions-exams-and-review)): dry run first, then
apply with the database name confirmed. Try them on the test database
`teacherperi` before `teacherperi_prod`. Take a backup before a large change.
Never run `db:reset:dev` against Atlas.

### Sitemap

`npm run build` generates `dist/sitemap.xml` after Vite. Production builds
(`VERCEL_ENV=production`) read the public API and include problems, lessons,
exams, lists, resources and public Rutas, with modification dates when available.
All result pages are fetched and duplicate addresses are removed. Lesson-only
Rutas are omitted, matching the catalog.

Preview builds keep `public/sitemap.xml`. To test the full sitemap locally, run
`SITEMAP=1 npm run build`. `VITE_API_URL` selects the API and `SITE_URL` selects
the canonical domain; both default to production. If the API fails after two
attempts, the static sitemap remains and deployment continues. New content is
included on the next production deployment.

After deployment, check `https://www.teacherperi.com/sitemap.xml` and submit that
URL in Search Console. Tests are included in `npm run test:unit`.

### After a deploy

Open https://www.teacherperi.com on a computer and a phone and check: the
libraries load with their math, a Ruta opens from a direct link, an unknown
address shows «Página no encontrada», and the browser console has no errors.

A tab opened before a deploy asks for page files that no longer exist. The site
reloads that tab once to get the new build (`src/lib/staleBuild.js`). It does not
retry within 10 seconds, or at all when the browser blocks storage.
