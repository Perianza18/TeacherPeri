# TeacherPeri

**[English](README.md)** · Español

**Un sitio gratuito y en español para entrenar para olimpiadas de matemáticas.**
Teoría, problemas, exámenes anteriores y rutas de estudio, en un solo lugar.

**[Visita www.teacherperi.com](https://www.teacherperi.com)**

![Página de inicio de TeacherPeri, con el problema del día](docs/images/home.webp)

## Por qué lo hicimos

El buen material de olimpiadas en español está repartido entre archivos PDF,
páginas viejas y carpetas personales. Así entrenamos para la Olimpiada Mexicana
de Matemáticas (OMM), y TeacherPeri es el sitio que nos hubiera gustado encontrar
al empezar. Cualquiera puede leer todo sin crear una cuenta.

En el sitio, en diciembre de 2026:

| Problemas | Exámenes | Lecciones de teoría | Listas de ejercicios |
| --- | --- | --- | --- |
| Más de 1,300 | 177 | 49 | 49 |

## Qué puedes hacer

- **Seguir una ruta de estudio.** La ruta de la OMM ordena las lecciones y guarda tu avance.
- **Buscar problemas** por área, subtema o palabra clave. El buscador acepta
  palabras sin acentos y errores pequeños: «pitagoras» y «casilas» funcionan.
- **Leer lecciones ilustradas** con definiciones, demostraciones, figuras y práctica.
- **Practicar con exámenes anteriores**, como los regionales de México, la OMCC y la PAGMO.
- **Participar.** Los estudiantes proponen problemas y soluciones, comentan, guardan
  colecciones, ganan insignias y aparecen en los rankings semanales.
- **Cuidar el sitio en equipo.** Los editores revisan propuestas, atienden reportes
  y corrigen contenido desde su propio panel, y cada edición directa queda registrada.

| Una lección de teoría | La biblioteca de problemas |
| --- | --- |
| ![Lección del teorema de Ceva con una figura](docs/images/lesson.webp) | ![Tarjetas de problemas con fórmulas](docs/images/problems.webp) |

## Cómo está hecho

```
Navegador ──► Sitio en React (Vercel) ──► API en Express (Render) ──► MongoDB Atlas
```

| Parte | Herramientas |
| --- | --- |
| Sitio | React 19, React Router, Vite, Tailwind CSS v4, KaTeX |
| API | Node.js, Express 5, Mongoose, JSON Web Tokens |
| Base de datos | MongoDB Atlas |
| Pruebas | Vitest, Supertest, Playwright, GitHub Actions |

Algunas partes del código que vale la pena ver:

- **Permisos revisados en el servidor.** Hay tres roles y una sola tabla de
  permisos. La API lee el rol de la base de datos en cada petición, así que un
  cambio de rol aplica de inmediato. ([permissions.js](server/src/lib/permissions.js))
- **Una sola revisión, dos entradas.** El panel del equipo y una herramienta de
  terminal usan el mismo código de revisión, y la herramienta puede mostrar cada
  cambio antes de guardarlo. ([service.js](server/src/lib/review/service.js))
- **Búsqueda que perdona errores.** Los temas se comparan con una distancia de
  edición que también cuenta letras intercambiadas, con un límite según el largo
  de la palabra. ([topicMatch.js](src/lib/topicMatch.js))
- **Exámenes que se arman solos.** Cuando un problema se aprueba, se mueve o
  cambia de número, el examen de su carpeta también se actualiza.
  ([examSync.js](server/src/lib/examSync.js))
- **Importación de contenido protegida.** Los scripts muestran los cambios antes de
  hacerlos, piden el nombre de la base de datos para escribir y guardan la
  importación en una sola transacción.
  ([import-mvp-content.js](server/src/migrations/import-mvp-content.js))
- **Pruebas en tres niveles.** Más de 600 pruebas unitarias y de base de datos, y
  pruebas de navegador en tamaño de computadora y de teléfono. GitHub Actions las
  corre en cada push.

[ARCHITECTURE.md](docs/es/ARCHITECTURE.md) explica las carpetas, la API y el modelo de datos.

## Quiénes lo hacemos

- **Elías Perianza Robles**: [GitHub](https://github.com/Perianza18) ·
  [portafolio](https://www.teacherperi.com/equipo/elias/recruiter?lang=es)
- **Catherine González**: [GitHub](https://github.com/catherinegd7) ·
  [página del equipo](https://www.teacherperi.com/equipo/catherine)

## Qué sigue

Los siguientes ciclos de la ruta de la OMM, un blog de exolímpicos («Experiencias»)
y una guía para solicitar ingreso a universidades en el extranjero. Hoy esas páginas dicen
«Próximamente».

## Córrelo en tu computadora

Necesitas Node 22.13 o más nuevo, npm y MongoDB.

```sh
npm ci
cp .env.example .env     # luego define JWT_SECRET
npm run server           # API en http://localhost:4000
npm run dev              # sitio en http://localhost:5173, en otra terminal
```

La base de datos empieza vacía. [DEVELOPMENT.md](docs/es/DEVELOPMENT.md) explica
cómo [cargar el contenido real](docs/es/DEVELOPMENT.md#correr-el-sitio-con-el-contenido-real), correr las pruebas y publicar.

## Más documentación

| Guía | Qué explica |
| --- | --- |
| [ARCHITECTURE](docs/es/ARCHITECTURE.md) | Carpetas, páginas, API y modelo de datos |
| [DEVELOPMENT](docs/es/DEVELOPMENT.md) | Preparación, pruebas, scripts y despliegue |
| [CONTENT](docs/es/CONTENT.md) | Escribir, clasificar e importar lecciones, problemas y exámenes |
| [COMMUNITY](docs/es/COMMUNITY.md) | Roles, perfiles, propuestas, revisión y rankings |
| [DESIGN](docs/es/DESIGN.md) | La guía de diseño que sigue cada pantalla |
| [CONTRIBUTING](docs/es/CONTRIBUTING.md) | Ramas, pull requests y reglas |
