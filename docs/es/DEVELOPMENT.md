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
lecciones, problemas), sigue [Correr el sitio con el contenido real](#correr-el-sitio-con-el-contenido-real). En resumen:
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
| `TRUST_PROXY_HOPS` | Solo en producción detrás de un proxy (ver [Despliegue](#despliegue)). Déjala vacía en local |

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
| `content:import` | Carga el contenido oficial a una base ([Importar contenido](CONTENT.md#importar-contenido)) |
| `content:revise-theory` | Publica lecciones reescritas ([Importar contenido](CONTENT.md#revisar-lecciones-reescritas)) |
| `content:check` | Muestra qué contenido tiene la base de la API (solo lectura) |
| `content:import-exams` | Importa problemas de exámenes oficiales desde archivos preparados, como los regionales de la OMM, la OMCC y la PAGMO ([Importar contenido](CONTENT.md#importar-problemas-de-exámenes-oficiales)) |
| `users:set-role` | Cambia el rol de una cuenta ([Roles y permisos](COMMUNITY.md#roles-y-permisos)) |
| `review` | Revisa propuestas, carpetas de examen y reportes de errores ([Envíos, exámenes y revisión](COMMUNITY.md#envíos-exámenes-y-revisión)) |
| `db:migrate:roles-users` | Migración única para los tres roles y las carpetas de examen ([Envíos, exámenes y revisión](COMMUNITY.md#migración)) |
| `db:migrate:ruta-temas` | Migración única: las rutas reciben sus temas y rutas y exámenes pierden las etiquetas ([Temas por ruta](CONTENT.md#migración-de-temas)) |
| `db:migrate:solution-notes` | Migración única: un problema cuya solución es solo una línea «Nota:» la pasa a `sourceNote` y se queda sin solución ([Importar contenido](CONTENT.md#importar-contenido)) |
| `db:add:external-resources` | Agrega los recursos externos de `mvpManifest.js` que faltan en la base de datos; nunca cambia ni borra uno |
| `atlas:<herramienta>:test`, `atlas:<herramienta>:prod` | Corren `migrate`, `review`, `set-role`, `revise-theory`, `import`, `sync-exams`, `repair-exams`, `import-exams`, `clean-topics`, `ruta-temas`, `solution-notes` o `external-resources` contra Atlas con el archivo privado de Atlas ([abajo](#scripts-de-atlas)) |
| `db:local:start` | Inicia un replica set de MongoDB local ([Correr el sitio con el contenido real](#correr-el-sitio-con-el-contenido-real)) |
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
| `atlas:ruta-temas:test`, `atlas:ruta-temas:prod` | `db:migrate:ruta-temas` (temas de las rutas, [Temas por ruta](CONTENT.md#migración-de-temas)) |
| `atlas:solution-notes:test`, `atlas:solution-notes:prod` | `db:migrate:solution-notes` (notas de la fuente guardadas como solución) |
| `atlas:external-resources:test`, `atlas:external-resources:prod` | `db:add:external-resources` (tarjetas nuevas de «Recursos externos») |

Cada uno es simulación (o solo lectura) salvo que `--apply` vaya después de `--`,
por ejemplo `npm run atlas:migrate:test -- --apply`. Con `--apply` el envoltorio
confirma el nombre de la base a la herramienta. Escribir en `teacherperi_prod`
necesita primero el visto bueno del dueño.

## Correr el sitio con el contenido real

El contenido vive en archivos del repositorio, pero la API lee MongoDB, no esos
archivos. Una simulación que reporta `create:1148` significa que todavía no se ha
cargado ninguno de los 1148 registros. Un MongoDB standalone permite la
simulación, pero rechaza `--apply`, porque el importador usa una transacción. No
quites esa protección.

### Preparación local sin cambiar tu MongoDB actual

Necesitas `mongod` instalado y en tu PATH (la instalación normal de MongoDB en
macOS o Linux). Desde la raíz del repositorio:

```sh
npm ci
npm run db:local:start
```

Esto inicia un replica set dedicado, enlazado solo a `127.0.0.1:27018`, con sus
datos en `.local/mongodb` dentro del repositorio (Git lo ignora). No toca un
MongoDB que ya esté corriendo en `27017`. Puedes repetirlo: revisa el proceso
antes de configurar nada. Si otro proceso usa `27018`, se detiene sin cambiarlo.
No borres `.local/mongodb`; es la base local de este proyecto. El comando usa un
proceso de Node aparte en vez de `mongod --fork`, que MongoDB rechaza en macOS.
Si falla antes de crear `mongod.log`, el error de arranque se guarda en
`.local/mongodb/startup.log` y se muestra en la terminal.

En tu `.env` privado, usa **la misma dirección** para la API y el importador:

```dotenv
MONGO_URI=mongodb://127.0.0.1:27018/teacherperi_dev?directConnection=true
MONGO_CONTENT_IMPORT_URI=mongodb://127.0.0.1:27018/teacherperi_dev?directConnection=true
```

Conserva tu `JWT_SECRET`, `PORT=4000`, `CLIENT_ORIGIN=http://localhost:5173` y
`VITE_API_URL=http://localhost:4000`. Esta base empieza vacía; las cuentas que
creaste en otra base local se quedan allá y no se copian.

```sh
npm run content:import -- --dry-run
CONTENT_IMPORT_CONFIRM=teacherperi_dev npm run content:import -- --apply
npm run content:import -- --dry-run
npm run content:check
```

La segunda simulación debe decir `create:0`, `promote:0` y `keep:1148` en una
importación nueva del contenido actual. `content:check` lee **MONGO_URI**, la
base que usa la API, sin escribir. Debe mostrar `atomicImportSupported:true` y
`ommRoot:"published"`.

Reinicia `npm run server` y `npm run dev` después de editar `.env` (en terminales
separadas). Luego abre:

- http://localhost:5173/rutas/preparacion-para-la-omm
- http://localhost:4000/api/paths/preparacion-para-la-omm

La dirección de la API debe responder con la Ruta. Si la API funciona y la página
no, revisa `VITE_API_URL` y reinicia Vite. Si `content:check` ve contenido pero la
API no, reinicia el servidor: puede seguir usando la dirección anterior.

El proceso de la base sigue corriendo cuando termina el comando. Para detenerlo
de forma ordenada, desde la raíz del repositorio usa
`mongod --shutdown --dbpath "$PWD/.local/mongodb"` si tu versión lo permite, o
manda SIGTERM al PID que aparece en `.local/mongodb/mongod.log`. No detengas el
servicio de `27017`. Vuelve a correr `npm run db:local:start` después de
reiniciar tu computadora.

Para el sitio publicado, ve [Despliegue](#despliegue) y la guía del
importador [Importar contenido](CONTENT.md#importar-contenido). Esta base local nunca debe
quedar expuesta a internet ni usarse como infraestructura de producción.

## Despliegue

El sitio está publicado. Cada merge a `main` vuelve a publicar el sitio y la API
automáticamente.

| Parte | Servicio | Dirección |
| --- | --- | --- |
| Sitio | Vercel (plan Hobby), proyecto `teacherperi` | https://www.teacherperi.com (`teacherperi.com` y `teacherperi.vercel.app` redirigen ahí) |
| API | Render (plan gratuito, este de EE. UU.), servicio `teacherperi-api` | https://teacherperi-api.onrender.com |
| Base de datos | MongoDB Atlas (clúster gratuito M0), base `teacherperi_prod` | — |

El plan gratuito de Render se duerme cuando nadie lo usa, así que la primera
petición después de un rato puede tardar cerca de un minuto.

Vercel también publica una vista previa de cada pull request; el enlace aparece
en las revisiones del pull request.

### Configuración

Los secretos viven solo en los paneles de cada servicio, nunca en el repositorio,
en un pull request ni en una variable `VITE_*`.

**Render (API):** `NODE_ENV=production`, `MONGO_URI` (un usuario de base de datos
que solo puede leer y escribir `teacherperi_prod`), `JWT_SECRET`,
`CLIENT_ORIGIN=https://www.teacherperi.com` y `TRUST_PROXY_HOPS=3`. Se
construye con `npm ci` y arranca con `npm start`.

`TRUST_PROXY_HOPS` le dice a la API cuántos proxies hay delante de ella, para que
los límites de peticiones cuenten a cada visitante y no al proxy. En Render debe
ser 3 (Cloudflare más dos relevos de Render). Se midió: con 3, el contador del
límite general de peticiones (300 cada 15 minutos en `/api`) baja exactamente
uno por petición desde una misma
computadora, y un encabezado `X-Forwarded-For` falso no lo reinicia. Con 1 o 2,
el contador se reparte entre varias direcciones. Si cambia el hospedaje, mide de
nuevo con esas dos pruebas (revisa el encabezado de respuesta
`RateLimit-Remaining`).

**Vercel (sitio):** `VITE_API_URL=https://teacherperi-api.onrender.com` (sin
diagonal al final), build `npm run build`, salida `dist`. `vercel.json` manda
cualquier dirección de página a `index.html`, así que recargar un enlace profundo
como `/rutas/...` funciona.

### Cambiar datos en la base del sitio

Solo con los scripts protegidos ([CONTENT.md](CONTENT.md), [Roles y permisos](COMMUNITY.md#roles-y-permisos),
[Envíos, exámenes y revisión](COMMUNITY.md#envíos-exámenes-y-revisión)): primero la simulación, luego aplicar con el
nombre de la base confirmado. Pruébalos en la base de pruebas `teacherperi` antes
que en `teacherperi_prod`. Haz un respaldo antes de un cambio grande. Nunca corras
`db:reset:dev` contra Atlas.

### Sitemap

`npm run build` genera `dist/sitemap.xml` después de Vite. En producción
(`VERCEL_ENV=production`) consulta la API pública e incluye problemas, lecciones,
exámenes, listas, recursos y Rutas públicas, con su última fecha de modificación
cuando está disponible. Recorre todas las páginas de resultados y evita duplicados.
Las Rutas que solo agrupan lecciones se omiten, igual que en el catálogo.

En vistas previas conserva `public/sitemap.xml`. Para probar el contenido completo
localmente: `SITEMAP=1 npm run build`. Usa `VITE_API_URL` para la API y `SITE_URL`
para el dominio; por defecto usa las direcciones de producción. Si la API falla
tras dos intentos, conserva el sitemap estático y no bloquea el despliegue.
El contenido nuevo se incorpora en el siguiente despliegue de producción.

Después de publicar, revisa `https://www.teacherperi.com/sitemap.xml` y envía esa
dirección en Search Console. Las pruebas están incluidas en `npm run test:unit`.

### Después de publicar

Abre https://www.teacherperi.com en una computadora y en un celular y revisa:
las bibliotecas cargan con sus matemáticas, una Ruta abre desde un enlace
directo, una dirección que no existe muestra «Página no encontrada» y la consola
del navegador no tiene errores.

Una pestaña abierta antes de publicar pide archivos que ya no existen. El sitio
recarga esa pestaña una vez para obtener la versión nueva
(`src/lib/staleBuild.js`). No lo reintenta antes de 10 segundos, ni recarga si el
navegador bloquea el almacenamiento.
