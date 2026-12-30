# Desarrollo

**[English](../DEVELOPMENT.md)** · Español

## Preparación

Necesitas Node 22.13 o más nuevo (22, 24 o 26+; `.nvmrc` dice 22.13.0), npm y
MongoDB.

```sh
npm ci
cp .env.example .env
# Genera una clave y ponla en JWT_SECRET dentro de .env:
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
npm run server     # API en http://localhost:4000
npm run dev        # sitio en http://localhost:5173 (en otra terminal)
```

La API arranca con la base de datos vacía. Para cargar el contenido real (Rutas,
lecciones, problemas), sigue [LOCAL_MVP.md](LOCAL_MVP.md). En resumen:
`npm run db:local:start` inicia un replica set de MongoDB local en el puerto
27018, `npm run content:import` carga el contenido y `npm run content:check`
muestra lo que ve la API.

Nunca apuntes tu `.env` local a la base de datos del sitio publicado.

### Configuración (`.env`)

| Variable | Qué es |
| --- | --- |
| `MONGO_URI` | La base de datos que usa la API |
| `JWT_SECRET` | Clave secreta que firma las sesiones. Obligatoria |
| `PORT` | Puerto de la API (4000) |
| `CLIENT_ORIGIN` | La dirección del sitio de la que la API acepta peticiones (`http://localhost:5173`) |
| `VITE_API_URL` | La dirección de la API a la que llama el sitio (`http://localhost:4000`). Es pública: nunca pongas un secreto en una variable `VITE_*` |
| `TRUST_PROXY_HOPS` | Solo en producción detrás de un proxy (ver [DEPLOYMENT.md](DEPLOYMENT.md)). Déjala vacía en local |

## Revisiones antes de un pull request

```sh
npm run content:validate   # los archivos de contenido oficial son coherentes
npm run lint
npm run test:unit
npm run build
```

Las pruebas de base de datos necesitan MongoDB corriendo como replica set en tu
computadora y una base desechable llamada `teacherperi_test` (o
`teacherperi_test_<sufijo>`). La borran al terminar:

```sh
MONGO_TEST_URI=mongodb://127.0.0.1:27017/teacherperi_test npm run test:integration
```

Las pruebas de navegador (escritorio y celular) usan respuestas falsas de la API,
así que no necesitan base de datos:

```sh
npx playwright install chromium
npm run test:browser
```

GitHub Actions (`.github/workflows/ci.yml`) corre todo esto en cada push y cada
pull request, además de una importación real de contenido a una base nueva en
Linux y macOS.

## Lección de prueba

`npm run dev` agrega una página que no existe en el sitio publicado:
`/dev/teoria-prueba`. Muestra todos los bloques de lección, para revisar un
cambio a la página de lección sin tocar contenido real.

## Reiniciar una base local

`npm run db:reset:dev` **borra** los problemas y carpetas de una base local y la
llena con problemas de ejemplo antiguos. Casi nunca lo necesitas:
`content:import` es la forma normal de tener contenido. Solo corre con las tres
variables de abajo, solo en una base de tu computadora llamada `teacherperi_dev`,
y se niega si la base tiene comentarios. Las cuentas se conservan.

```sh
NODE_ENV=development MONGO_DEV_RESET_URI=mongodb://127.0.0.1:27017/teacherperi_dev RESET_DATABASE_CONFIRM=teacherperi_dev npm run db:reset:dev
```

## Scripts de npm

| Script | Qué hace |
| --- | --- |
| `dev`, `build`, `preview` | Sitio: servidor de desarrollo, versión de producción, vista previa de esa versión |
| `server`, `start` | API: con recarga automática, o normal (producción) |
| `lint` | ESLint |
| `test`, `test:unit`, `test:integration`, `test:browser` | Pruebas (`test` corre las unitarias y las de integración) |
| `content:validate` | Revisa los archivos de contenido sin base de datos |
| `content:import` | Carga el contenido oficial a una base ([CONTENT_IMPORT.md](CONTENT_IMPORT.md)) |
| `content:revise-theory` | Publica lecciones reescritas ([CONTENT_IMPORT.md](CONTENT_IMPORT.md#revisar-lecciones-reescritas)) |
| `content:check` | Muestra qué contenido tiene la base de la API (solo lectura) |
| `content:import-exams` | Importa problemas de exámenes oficiales desde archivos preparados, como los regionales de la OMM, la OMCC y la PAGMO ([CONTENT_IMPORT.md](CONTENT_IMPORT.md#importar-problemas-de-exámenes-oficiales)) |
| `users:set-role` | Cambia el rol de una cuenta ([ROLES.md](ROLES.md)) |
| `review` | Revisa propuestas, carpetas de examen y reportes de errores ([SUBMISSIONS.md](SUBMISSIONS.md)) |
| `db:migrate:roles-users` | Migración única para los tres roles y las carpetas de examen ([SUBMISSIONS.md](SUBMISSIONS.md#migración)) |
| `db:migrate:ruta-temas` | Migración única: las rutas reciben sus temas y rutas y exámenes pierden las etiquetas ([RUTAS_TEMAS.md](RUTAS_TEMAS.md#migración)) |
| `db:migrate:solution-notes` | Migración única: un problema cuya solución es solo una línea «Nota:» la pasa a `sourceNote` y se queda sin solución ([CONTENT_IMPORT.md](CONTENT_IMPORT.md)) |
| `db:add:external-resources` | Agrega los recursos externos de `mvpManifest.js` que faltan en la base de datos; nunca cambia ni borra uno |
| `atlas:<herramienta>:test`, `atlas:<herramienta>:prod` | Corren `migrate`, `review`, `set-role`, `revise-theory`, `import`, `sync-exams`, `repair-exams`, `import-exams`, `clean-topics`, `ruta-temas`, `solution-notes` o `external-resources` contra Atlas con el archivo privado de Atlas ([abajo](#scripts-de-atlas)) |
| `db:local:start` | Inicia un replica set de MongoDB local ([LOCAL_MVP.md](LOCAL_MVP.md)) |
| `db:reset:dev` | **Borra** los problemas y carpetas de una base local `teacherperi_dev` y la llena con problemas de ejemplo antiguos. Solo local |
| `curriculum:preview:omm`, `curriculum:preview:omm-content` | Imprimen la Ruta OMM y su contenido sin base de datos |
| `db:apply:omm-curriculum`, `db:apply:omm-content-batch1`, `db:backfill:problem-categories` | Migraciones locales antiguas, de antes de `content:import` |

Los scripts que escriben en una base corren como simulación a menos que pases
`--apply` y confirmes el nombre de la base. Ve las reglas de seguridad en
[ARCHITECTURE.md](ARCHITECTURE.md#reglas-de-seguridad-dentro-del-código).

## Scripts de Atlas

Los scripts `atlas:*` corren un script protegido contra una base de Atlas sin
escribir su dirección. Leen un archivo privado que vive fuera del repositorio y
de OneDrive, `~/.config/teacherperi/atlas.env` (`chmod 600`), con dos líneas:

```sh
ATLAS_TEST_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>/teacherperi?<opciones>
ATLAS_PROD_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>/teacherperi_prod?<opciones>
```

Un archivo anterior con una sola línea `ATLAS_URI=` también funciona: los scripts
lo apuntan a la base correcta. El envoltorio (`server/src/scripts/atlas.js`)
rechaza una dirección cuya base no coincide con su destino, nunca imprime una
dirección y se la pasa a la herramienta por la variable propia de esa herramienta.

| Script | Herramienta |
| --- | --- |
| `atlas:migrate:test`, `atlas:migrate:prod` | `db:migrate:roles-users` |
| `atlas:review:test`, `atlas:review:prod` | `review` |
| `atlas:set-role:test`, `atlas:set-role:prod` | `users:set-role` |
| `atlas:revise-theory:test`, `atlas:revise-theory:prod` | `content:revise-theory` |
| `atlas:import:test`, `atlas:import:prod` | `content:import` |
| `atlas:sync-exams:test`, `atlas:sync-exams:prod` | `db:sync:exam-folders` (un examen por carpeta de examen en Exámenes) |
| `atlas:repair-exams:test`, `atlas:repair-exams:prod` | `db:repair:exam-folders` (repara carpetas de examen creadas antes de la regla «examen o carpeta por contenido») |
| `atlas:import-exams:test`, `atlas:import-exams:prod` | `content:import-exams` (la carpeta con los archivos del examen va después de `--`) |
| `atlas:clean-topics:test`, `atlas:clean-topics:prod` | Limpieza de subtemas y reclasificación de problemas (`server/src/scripts/clean-up-topics.js`, [CONTENT.md](CONTENT.md#áreas-y-subtemas)) |
| `atlas:ruta-temas:test`, `atlas:ruta-temas:prod` | `db:migrate:ruta-temas` (temas de las rutas, [RUTAS_TEMAS.md](RUTAS_TEMAS.md#migración)) |
| `atlas:solution-notes:test`, `atlas:solution-notes:prod` | `db:migrate:solution-notes` (notas de la fuente guardadas como solución) |
| `atlas:external-resources:test`, `atlas:external-resources:prod` | `db:add:external-resources` (tarjetas nuevas de «Recursos externos») |

Cada uno es simulación (o solo lectura) salvo que `--apply` vaya después de `--`,
por ejemplo `npm run atlas:migrate:test -- --apply`. Con `--apply` el envoltorio
confirma el nombre de la base a la herramienta. Escribir en `teacherperi_prod`
necesita primero el visto bueno del dueño.
