# Content

English · **[Español](es/CONTENT.md)**

How lessons, problems, lists, exams and Rutas are stored and published.

## Where official content comes from

Official TeacherPeri content is written as files in `server/src/data/` and loaded
into the database by scripts. Nobody types it into the live site. That way every
change is reviewed in a pull request.

| Content | Source | Loaded by |
| --- | --- | --- |
| Problems, lessons, lists, exams and the OMM Ruta (first release) | `server/src/data/` (`mvpManifest.js`, `mvpLessons.js`, `mvpProblems.js`, `ommCurriculum.js`, `ommLaunchContent*.js`) | `npm run content:import` ([Importing content](#importing-content)) |
| Rewritten lessons and the problems they add | `server/src/data/theory/`, one file per lesson | `npm run content:revise-theory` ([Importing content](#revising-rewritten-theory-lessons)) |
| New lessons with no earlier text (they set `lesson: { title, area, level }`) | `server/src/data/theory/`, one file per lesson | `npm run content:revise-theory` (it creates them) |
| Lesson figures | `public/figuras/*.svg` | Published with the website |
| Community problems and exam folders | Proposed on the site | Admin review ([Submissions, exams and review](COMMUNITY.md#submissions-exams-and-review)) |

Both scripts run as a dry run first, apply everything in one transaction, never
delete anything, and change nothing when run a second time.
`npm run content:validate` checks the content files without a database: math
renders with KaTeX, references point to real records, and the structure is valid.

## Problems

A problem (`Problem`) has a statement (text with `$...$` math), optional hints
and solution, áreas (`Topic`), tags, folders (`Category`), a level (`basico`,
`intermedio` or `avanzado`) and an optional source. Problems have internal codes
(e.g. `TP-C07`) and titles, but the site shows the statement, never the title.

Public problem credits use «Fuente: Material original de TeacherPeri.» for
TeacherPeri originals. Contest problems use «Créditos y fuente:» followed by the
competition's full name; add «Autor:» only for a verified original proposer,
not the person who submitted the problem to the site. Do not research missing
names just to fill the field. Do not display difficulty on public problem or
theory pages or cards. Exercise lists label entries «Ejercicio n» without codes.

Several hints go in one field, separated by a blank line. Each one is shown
behind its own toggle («Ver pista 1», «Ver pista 2»).

A problem can have up to 4 images ([rules](COMMUNITY.md#images-in-problems)).

### Áreas and subtemas

Every problem has one or more of the four áreas and, for each área, at least
one subtema from **that área's own list**. A subtema belongs to exactly one
área: a problem in two áreas gets one subtema from each list, a name is never
copied to another área, and a figure alone does not add an área (a square in a
counting problem is not «Áreas»). The list (November 2026,
`server/src/data/topicCleanup.js`):

| Área | Subtemas |
| --- | --- |
| Combinatoria | Conteo, Principio de casillas, Invariantes, Coloreos, Grafos, Juegos, Tableros, Recubrimientos, Conjuntos, Optimización, Combinatoria geométrica |
| Geometría | Triángulos, Puntos y rectas notables, Circunferencias, Cuadriláteros, Ángulos, Áreas, Semejanza, Polígonos, Colinealidad y concurrencia, Lugares geométricos, Geometría 3D |
| Teoría de Números | Divisibilidad, Primos y factorización, MCD y MCM, Congruencias, Ecuaciones diofánticas, Cuadrados perfectos, Dígitos y bases |
| Álgebra | Desigualdades, Ecuaciones y sistemas, Ecuaciones funcionales, Polinomios, Factorización, Sucesiones y series, Parte entera |

«Polinomios» exists but no problem uses it yet. The old técnicas de
demostración (children of «Demostraciones») are no longer offered for problems.
Each subtema has other names (`server/src/data/topicAliases.js`): common Spanish
names, abbreviations, theorem names and the old names of merged or renamed
subtemas («palomar», «MA-MG», «Euclides», «Paridad»).

`npm run atlas:clean-topics:<test|prod>` (dry run; `-- --apply` writes)
applies the cleanup and the per-problem re-classification
(`server/src/data/problemTopicFixes.js`). It saves a backup first, writes in one
transaction and changes nothing when run again.

## Lessons (Teoría)

All 49 lessons before Ciclo 3 use this format (37 rewritten and 12 new Ciclo 2
lessons).

A lesson in the new format has these sections, in this order: Preámbulo →
Teoría → Agregados culturales → Ejercicios → Problemas → Problemas de mayor
dificultad. Extra sections are allowed. Sections are `##` headings and
subsections are `###` headings.

Inside the text, boxes are written as blocks:

```
:::definition Divisor
Text of the definition, with $math$.
:::
```

| Block | Shows |
| --- | --- |
| `definition` | DEFINICIÓN box |
| `theorem` | TEOREMA box, the strongest one |
| `lemma`, `corollary`, `proposition` | LEMA, COROLARIO, PROPOSICIÓN (numbered when they have no name) |
| `proof` | «Demostración», ends with ∎ |
| `example` | EJEMPLO n, statement visible and solution behind «Ver solución» |
| `try` | «Inténtalo», answer hidden until opened |
| `tip` | CONSEJO DE OLIMPIADA |
| `mistake` | ERROR COMÚN |
| `reveal` | A fold-out inside another block (for example a hint) |

Other markup:

- Figures: `![alt text](figuras/name.svg "caption")`. Several on one line show
  in a row. Only files in `public/figuras/` load.
- Tables: Markdown tables.
- «Agregados culturales»: a bulleted list under that heading; each bullet becomes
  a card.
- Problem boxes: `[[collection:<slug>:ejercicios]]` (EJERCICIOS, with hints),
  `[[collection:<slug>:practice]]` (PRACTICA) and
  `[[collection:<slug>:dificiles]]` (RETO).
- Problems picked one by one: `[[problems:TP-A01,TP-G08:ejercicios]]` (up to 20
  codes, in the order shown; the kind is `ejercicios`, `practice` or
  `dificiles`). Same box as a collection, but it needs no `ProblemCollection` in
  the database: the page loads those codes with `GET /api/collections?codes=…`.
  Codes that are not public are left out.

**Editing on the site:** editors and admins change a lesson on
`/panel/teoria/:id/editar` («Editar lección»). The text stays this markup, but
each box, heading and formula is colored the way it looks on the page. The
toolbar above the text inserts the markup at the cursor, or around the selected
text: «Bloque» (every block above, plus a figure and a table), «Título» (`##` or
`###`), «Problema» (searches the problem bank and inserts a
`[[problems:…]]` box) and «$ LaTeX». The preview next to it uses the lesson
renderer, with the real problem boxes. See [Roles and permissions](COMMUNITY.md#roles-and-permissions).

Each block has one fixed look; authors never style boxes by hand. The parser is
`src/lib/theoryArticle.js` and the boxes are in `src/components/content/`.
Run `npm run dev` and open `/dev/teoria-prueba` to see every block.
The look of each box is in [DESIGN.md](DESIGN.md#5-theory-content-blocks-one-style-per-type).

Rules:

- Exercises and problems live in the problem bank. A lesson only shows a box that
  points to them (a `ProblemCollection`). Exercises have hints; the other boxes
  link to the problem page.
- Every geometry argument gets a figure (an SVG in `public/figuras/`, with alt
  text), placed just before the paragraph that uses it.
- Everything a visitor sees is in Spanish (Mexico).

## Lists and exams

Both are ordered lists of references to problems in the bank; they never copy a
problem. A list can instead link to an external resource (e.g. the IMO problem
archive). Exams also have metadata (competition, year, round, duration,
instructions). Exam folders (e.g. Exámenes › OMM › 2024) are explained in
[Submissions, exams and review](COMMUNITY.md#exam-folders).

## Rutas

A Ruta (`Path`) is a guided order through existing material:

- A Path contains **either** other Paths **or** Steps, never both.
- A Step has a title, instructions and references to content.
- The same Path can appear in several Rutas. Completing it once counts everywhere.
- Progress counts each leaf Path once and never locks content.
- The OMM Ruta (`server/src/data/ommCurriculum.js`) has Preparación and five
  ciclos (`PathSection`s). Unfinished parts show «Próximamente» instead of empty
  lessons; their Paths stay as drafts.
- A Ruta whose only step is one lesson opens the lesson page directly, with the
  «En la Ruta» strip.

## Temas per ruta

Rutas are classified by **tema** instead of etiquetas. The filter on `/rutas`
shows «Todas» and the six temas, in this order:

| Tema | What it covers |
| --- | --- |
| Álgebra, Combinatoria, Geometría, Teoría de números | The four áreas. A ruta that mixes áreas gets every área it covers. |
| Demostraciones | Proof techniques, problem-solving ideas and strategies. |
| General | Only rutas with no math content: how the olympiad works and how to train. A ruta with General has no other tema. |

A ruta can have several temas. The source of truth is
`server/src/data/pathTemas.js` (by slug first, then by the ruta's área); the
public list `PATH_TEMAS` lives in `shared/pathTemas.js`. The API filter is
`GET /api/paths?tema=<tema>`, and `/rutas?tema=<tema>` opens the page with a
tema chosen. Exámenes no longer have etiquetas or an etiqueta filter: only the
text search and the folders remain. Problems keep their etiquetas.

The table below lists every ruta of the curriculum, published or draft. A unit
test (`server/src/__tests__/ruta-temas.unit.test.js`) checks that it matches
the data.

<details>
<summary>Every ruta and its temas</summary>

| Ruta | Slug | Temas |
| --- | --- | --- |
| Preparación para la OMM | `preparacion-para-la-omm` | Álgebra, Combinatoria, Geometría, Teoría de números, Demostraciones |
| Fundamentos para Olimpiadas | `fundamentos-para-olimpiadas` | Demostraciones |
| ¿Qué es la OMM? | `que-es-la-omm` | General |
| ¿Por qué hacer Olimpiadas de Matemáticas? | `por-que-hacer-olimpiadas-de-matematicas` | General |
| ¿Cómo entrenar para una Olimpiada? | `como-entrenar-para-una-olimpiada` | General |
| ¿Cómo abordar un problema? | `como-abordar-un-problema` | Demostraciones |
| Introducción a las Demostraciones | `introduccion-a-las-demostraciones` | Demostraciones |
| ¿Cómo escribir una solución? | `como-escribir-una-solucion` | Demostraciones |
| Consejos para Empezar a Entrenar | `consejos-para-empezar-a-entrenar` | General |
| Cómo Organizar tu Entrenamiento | `como-organizar-tu-entrenamiento` | General |
| Qué Hacer Cuando no Puedes Resolver un Problema | `que-hacer-cuando-no-puedes-resolver-un-problema` | Demostraciones |
| Cómo Aprender de una Solución | `como-aprender-de-una-solucion` | Demostraciones |
| Cómo Usar Listas, Libros y Bancos de Problemas | `como-usar-listas-libros-y-bancos-de-problemas` | General |
| Cómo Revisar tus Soluciones y Detectar Errores | `como-revisar-tus-soluciones-y-detectar-errores` | Demostraciones |
| Cómo Elegir Qué Estudiar | `como-elegir-que-estudiar` | General |
| Técnicas de Demostración | `tecnicas-de-demostracion` | Demostraciones |
| Demostración Directa | `demostracion-directa` | Demostraciones |
| Demostración por Casos | `demostracion-por-casos` | Demostraciones |
| Contraposición | `contraposicion` | Demostraciones |
| Contradicción | `contradiccion` | Demostraciones |
| Inducción Matemática | `induccion-matematica` | Demostraciones |
| Construcción, Existencia y Unicidad | `construccion-existencia-y-unicidad` | Demostraciones |
| Geometría Básica para Olimpiadas | `geometria-basica-para-olimpiadas` | Geometría |
| Ángulos, Paralelas y Perpendiculares | `angulos-paralelas-y-perpendiculares` | Geometría |
| Semejanza y Congruencia | `semejanza-y-congruencia` | Geometría |
| Áreas y Razones | `areas-y-razones` | Geometría |
| Teorema de Pitágoras | `teorema-de-pitagoras` | Geometría |
| Álgebra Básica para Olimpiadas | `algebra-basica-para-olimpiadas` | Álgebra |
| Factorización e Identidades | `factorizacion-e-identidades` | Álgebra |
| Manipulaciones y Sustituciones Algebraicas | `manipulaciones-y-sustituciones-algebraicas` | Álgebra |
| Ecuaciones Algebraicas | `ecuaciones-algebraicas` | Álgebra |
| Divisibilidad y Primos | `divisibilidad-y-primos` | Teoría de números |
| Divisibilidad y Criterios de Divisibilidad | `divisibilidad-y-criterios-de-divisibilidad` | Teoría de números |
| Primos y Factorización | `primos-y-factorizacion` | Teoría de números |
| MCD, MCM y Algoritmo de Euclides | `mcd-mcm-y-algoritmo-de-euclides` | Teoría de números |
| Bézout y Combinaciones Lineales | `bezout-y-combinaciones-lineales` | Teoría de números |
| Conteo Básico | `conteo-basico` | Combinatoria |
| Principio Aditivo y Multiplicativo | `principio-aditivo-y-multiplicativo` | Combinatoria |
| Permutaciones y Combinaciones | `permutaciones-y-combinaciones` | Combinatoria |
| Principio de Casillas | `principio-de-casillas` | Combinatoria |
| Dígitos y Sistemas de Numeración | `digitos-y-sistemas-de-numeracion` | Teoría de números |
| Representación en Distintas Bases | `representacion-en-distintas-bases` | Teoría de números |
| Problemas de Dígitos | `problemas-de-digitos` | Teoría de números |
| Entrenamiento Mixto — Ciclo 1 | `entrenamiento-mixto-ciclo-1` | Álgebra, Combinatoria, Geometría, Teoría de números, Demostraciones |
| Triángulos I — Estructura y Razones | `triangulos-1-estructura-y-razones` | Geometría |
| Rectas y Puntos Notables | `rectas-y-puntos-notables` | Geometría |
| Bisectrices, Incentro y Excentros | `bisectrices-incentro-y-excentros` | Geometría |
| Áreas y Razones en Triángulos | `areas-y-razones-en-triangulos` | Geometría |
| Aritmética Modular y Congruencias | `aritmetica-modular-y-congruencias` | Teoría de números |
| Aritmética Modular | `aritmetica-modular` | Teoría de números |
| Inversos y Congruencias Lineales | `inversos-y-congruencias-lineales` | Teoría de números |
| Desigualdades Fundamentales I | `desigualdades-fundamentales-1` | Álgebra |
| Desigualdades y Medias Fundamentales | `desigualdades-y-medias-fundamentales` | Álgebra |
| La Desigualdad Útil | `la-desigualdad-util` | Álgebra |
| Técnicas de Conteo | `tecnicas-de-conteo` | Combinatoria |
| Coeficientes Binomiales y Triángulo de Pascal | `coeficientes-binomiales-y-triangulo-de-pascal` | Combinatoria |
| Doble Conteo | `doble-conteo` | Combinatoria |
| Inclusión-Exclusión | `inclusion-exclusion` | Combinatoria |
| Ceva y Menelao | `ceva-y-menelao` | Geometría |
| Desigualdades Fundamentales II | `desigualdades-fundamentales-2` | Álgebra |
| Cauchy-Schwarz y Técnicas Clásicas | `cauchy-schwarz-y-tecnicas-clasicas` | Álgebra |
| Homogeneización y Sustituciones | `homogeneizacion-y-sustituciones` | Álgebra |
| Entrenamiento Mixto — Ciclo 2 | `entrenamiento-mixto-ciclo-2` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Circunferencias I | `circunferencias-1` | Geometría |
| Ángulos en Circunferencias | `angulos-en-circunferencias` | Geometría |
| Cuadriláteros Cíclicos | `cuadrilateros-ciclicos` | Geometría |
| Ecuaciones Diofánticas I | `ecuaciones-diofanticas-1` | Teoría de números |
| Ecuaciones Diofánticas Lineales | `ecuaciones-diofanticas-lineales` | Teoría de números |
| Diofánticas por Factorización | `diofanticas-por-factorizacion` | Teoría de números |
| Principios Combinatorios I | `principios-combinatorios-1` | Combinatoria, Demostraciones |
| Principio Extremal | `principio-extremal` | Combinatoria, Demostraciones |
| Coloraciones | `coloraciones` | Combinatoria |
| Potencia de un Punto | `potencia-de-un-punto` | Geometría |
| Polinomios para Olimpiadas | `polinomios-para-olimpiadas` | Álgebra |
| Raíces, Factores y Divisibilidad | `raices-factores-y-divisibilidad` | Álgebra |
| Relaciones de Vieta | `relaciones-de-vieta` | Álgebra |
| Polinomios en Problemas Olímpicos | `polinomios-en-problemas-olimpicos` | Álgebra |
| Ecuaciones Diofánticas con Congruencias | `ecuaciones-diofanticas-con-congruencias` | Teoría de números |
| Invariantes y Monovariantes | `invariantes-y-monovariantes` | Combinatoria, Demostraciones |
| Entrenamiento Mixto — Ciclo 3 | `entrenamiento-mixto-ciclo-3` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Eje Radical | `eje-radical` | Geometría |
| Teoremas Modulares | `teoremas-modulares` | Teoría de números |
| Pequeño Teorema de Fermat y Teorema de Euler | `pequeno-teorema-de-fermat-y-teorema-de-euler` | Teoría de números |
| Teorema Chino del Residuo | `teorema-chino-del-residuo` | Teoría de números |
| Sucesiones y Recurrencias | `sucesiones-y-recurrencias` | Álgebra |
| Transformaciones Geométricas | `transformaciones-geometricas` | Geometría |
| Homotecia | `homotecia` | Geometría |
| Rotaciones y Reflexiones | `rotaciones-y-reflexiones` | Geometría |
| Funciones Aritméticas y Valuaciones | `funciones-aritmeticas-y-valuaciones` | Teoría de números |
| Número y Suma de Divisores | `numero-y-suma-de-divisores` | Teoría de números |
| Función Phi de Euler | `funcion-phi-de-euler` | Teoría de números |
| Valuaciones Básicas | `valuaciones-basicas` | Teoría de números |
| Biyecciones y Conteo Recursivo | `biyecciones-y-conteo-recursivo` | Álgebra, Combinatoria |
| Biyecciones y Construcciones | `biyecciones-y-construcciones` | Combinatoria |
| Fibonacci y Conteo Recursivo | `fibonacci-y-conteo-recursivo` | Álgebra, Combinatoria |
| Ecuaciones Funcionales I | `ecuaciones-funcionales-1` | Álgebra |
| Introducción a las Ecuaciones Funcionales | `introduccion-a-las-ecuaciones-funcionales` | Álgebra |
| Sustituciones y Valores Especiales | `sustituciones-y-valores-especiales` | Álgebra |
| Juegos y Estrategias | `juegos-y-estrategias` | Combinatoria, Demostraciones |
| Entrenamiento Mixto — Ciclo 4 | `entrenamiento-mixto-ciclo-4` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Semejanza Espiral | `semejanza-espiral` | Geometría |
| Ecuaciones Funcionales II | `ecuaciones-funcionales-2` | Álgebra |
| Inyectividad y Suprayectividad | `inyectividad-y-suprayectividad` | Álgebra |
| Estructura y Estrategias en Ecuaciones Funcionales | `estructura-y-estrategias-en-ecuaciones-funcionales` | Álgebra |
| Trigonometría Olímpica | `trigonometria-olimpica` | Geometría |
| Grafos para Olimpiadas | `grafos-para-olimpiadas` | Combinatoria |
| Fundamentos de Grafos | `fundamentos-de-grafos` | Combinatoria |
| Caminos, Ciclos y Conectividad | `caminos-ciclos-y-conectividad` | Combinatoria |
| Árboles | `arboles` | Combinatoria |
| Caminos Eulerianos | `caminos-eulerianos` | Combinatoria |
| Construcciones Auxiliares y Estrategias Geométricas | `construcciones-auxiliares-y-estrategias-geometricas` | Geometría, Demostraciones |
| Construcciones Auxiliares | `construcciones-auxiliares` | Geometría, Demostraciones |
| Estrategias Geométricas | `estrategias-geometricas` | Geometría, Demostraciones |
| Estrategias de Teoría de Números | `estrategias-de-teoria-de-numeros` | Álgebra, Teoría de números, Demostraciones |
| Descenso Infinito | `descenso-infinito` | Teoría de números, Demostraciones |
| Salto de Vieta | `salto-de-vieta` | Álgebra, Teoría de números, Demostraciones |
| Estrategias de Desigualdades | `estrategias-de-desigualdades` | Álgebra, Demostraciones |
| Estrategias Algebraicas | `estrategias-algebraicas` | Álgebra, Demostraciones |
| Estrategias Combinatorias | `estrategias-combinatorias` | Combinatoria, Demostraciones |
| Entrenamiento Mixto — Ciclo 5 | `entrenamiento-mixto-ciclo-5` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Consejos para Competir | `consejos-para-competir` | General |
| Cómo Prepararte Antes de una Competencia | `como-prepararte-antes-de-una-competencia` | General |
| Estrategia Durante una Olimpiada | `estrategia-durante-una-olimpiada` | General |
| Cómo Aprender Después de una Competencia | `como-aprender-despues-de-una-competencia` | General |
| Simulacros para la OMM | `simulacros-para-la-omm` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Simulacros de Entrenamiento | `simulacros-de-entrenamiento` | Álgebra, Combinatoria, Geometría, Teoría de números |
| Cómo Aprovechar un Simulacro | `como-aprovechar-un-simulacro` | General |
| Simulacros Completos — Nivel OMM | `simulacros-completos-nivel-omm` | Álgebra, Combinatoria, Geometría, Teoría de números |

</details>

### Proposed subtemas (not created)

Problemas did not change. These subtemas would let important rutas and lessons
link to matching problems. None exists yet; each needs Elias's OK before it is
added to `server/src/data/topicCleanup.js`.

| Área | Proposed subtema | Rutas and lessons it serves |
| --- | --- | --- |
| Geometría | Transformaciones geométricas | Transformaciones Geométricas, Homotecia, Rotaciones y Reflexiones, Semejanza Espiral |
| Geometría | Trigonometría | Trigonometría Olímpica |
| Geometría | Potencia de un punto y eje radical | Potencia de un Punto, Eje Radical (today they fall under «Circunferencias») |
| Teoría de números | Funciones aritméticas | Funciones Aritméticas y Valuaciones, Número y Suma de Divisores, Función Phi de Euler |
| Teoría de números | Valuaciones | Valuaciones Básicas |
| Combinatoria | Principio extremal | Principio Extremal, Principios Combinatorios I |

### Ruta temas migration

`server/src/scripts/migrate-ruta-temas.js` sets the temas of every ruta, removes
the `tags` field from rutas and exams, and leaves problems alone. It is a dry
run unless you pass `--apply`; writing happens in one transaction, and re-runs
change nothing. A ruta whose slug is not in `pathTemas.js` stops the run before
anything is written.

```sh
MONGO_RUTA_TEMAS_URI=<uri with /database> npm run db:migrate:ruta-temas
MONGO_RUTA_TEMAS_URI=<uri> RUTA_TEMAS_CONFIRM=<database> npm run db:migrate:ruta-temas -- --apply
npm run atlas:ruta-temas:test            # dry run on the test database
npm run atlas:ruta-temas:prod -- --apply # live database, only with Elias's OK
```

Run it just before deploying the new code: the current site works without
`tags`, and the new one needs `temas` to fill the tema tiles.

## Exercise lists

Entrenamiento separates direct applications of a taught idea (exercises) from tasks requiring a less immediate choice or combination of ideas (problems). This is an editorial judgment, not a difficulty or competition-source filter. A short proof can be an exercise when it directly practices a proof method; a numerical answer can still require problem solving.

The registry in `server/src/data/exerciseLists.js` starts with the exercise boxes in each rewritten lesson. Its `additional` entries record direct applications that appeared in other boxes or in the original bank. For example, TP-G23 is a direct similarity calculation and TP-A03 applies an identity, so they are exercises even though they appeared as practice. TP-A03 also belongs in the manipulation list: membership is many-to-many and preserves the same underlying item. The second-cycle additions use the same distinction: TP-A65 is a direct Cauchy–Schwarz application, and TP-A55 appears under both Cauchy–Schwarz and the useful inequality. More involved items such as TP-C16 or TP-G27 remain in the problem bank. The lesson box labels themselves are unchanged.

The public exercise list endpoints resolve registry codes against published records at request time. Missing or unpublished entries are omitted; no database migration is needed. Existing problem IDs and direct links remain valid, including references in exams, lessons and personal lists. The problem listing, facets and topic counts exclude the registry's exercise codes. Old curated list links remain accessible; external resources and personal lists keep their existing behavior.

When adding or reviewing content, assess the actual statement in the context of the taught methods, rather than inferring its classification from a level, a title or a lesson box. Add its code to every appropriate ordered topic list in `additional`, or to a lesson's exercise box when it belongs there. A code in any exercise list is excluded from the problem listing. Review the boundary cases and update the tests when the editorial policy changes. Content outside the registry, including newly published submissions and external material, is not automatically classified and needs editorial review.

## Importing content

`npm run content:validate` validates all source math with strict KaTeX, publication
structure and canonical references. `content:import` is independent of legacy
reset/backfill commands. It contains no deletes, resets or production URI defaults.

### Contract

- Stable deterministic ObjectIds for new release objects; natural identity lookup
  reuses existing IDs (Problem code, Path slug, Theory/List title, exam metadata,
  parent/child edge, Path/order Step).
- The same Problem ID is referenced in Steps, Lists and Exams. No exam creates
  copies of Problems. Original hints and solutions live on the canonical Problem.
- Ambiguous identities, unrelated existing fields, edited content and incompatible
  structure abort preflight. Exact checked-in draft Paths/Theory can be promoted;
  independently edited drafts and conflicting old Steps require editorial review.
- Existing unrelated records, users, comments and completions remain untouched.
- All content writes and publication occur in one MongoDB transaction. A failure
  rolls back the content changes; successful identical reruns report only `keep`.
  Empty collection/index creation may precede the transaction; it writes no content.
- MongoDB Atlas or a replica set is required to apply. A standalone server refuses
  before content writes. Dry-run works on either and disables automatic collection
  and index creation.
- URI credentials never appear in command output. The CLI does not expose raw
  driver errors. Use a private environment file or host secret configuration.

### Commands

For a local standalone MongoDB, first follow [Run the site with the real content](DEVELOPMENT.md#run-the-site-with-the-real-content) to start
an isolated replica set without reconfiguring your existing instance. A successful
dry-run reports planned changes, not imported data. `npm run content:check` checks
the application's `MONGO_URI` for the published OMM root without writing data.

1. Set `MONGO_CONTENT_IMPORT_URI` privately, with an explicit database path.
   It never falls back to `MONGO_URI`. System database names are rejected.
2. Run `npm run content:import -- --dry-run`. Review create/promote/keep counts.
3. Set `CONTENT_IMPORT_CONFIRM` to the exact database name and run
   `npm run content:import -- --apply`.
4. Run dry-run again. For an unchanged release expect `create:0`, `promote:0`.
5. Browse the OMM root, a leaf's Steps and all four libraries before deploying.

Take a backup before any import into a database with existing valuable content.
If a conflict occurs, review its natural identity with local development tools;
do not delete records or run a reset to silence it. This release deliberately
refuses to overwrite independent editorial work. Content changes in a later
release need an explicit reviewed migration; the importer is not a generic editor.

### Revising rewritten theory lessons

Lessons rewritten in the new lesson format live in `server/src/data/theory/`, one
file per lesson: the new summary and text, the new banco problems it introduces and
the problem collections its boxes point to (`[[collection:<slug>:<kind>]]`).
`mvpLessons.js` applies them as the last layer and keeps the exact previous text in
`PREVIOUS_THEORY`. Figures are SVG files in `public/figuras/`.

A database that already holds the imported content is updated with
`content:revise-theory`, not with the importer:

1. Set `MONGO_REVISION_URI` privately, with an explicit database path. It never
   falls back to `MONGO_URI`.
2. Run `npm run content:revise-theory` (dry run). It names the database and lists
   the lessons that will change, the new lessons it will create, the lessons it
   will skip because they were edited on the site, the problems it will add and the
   collections it will create. Nothing is written.
3. Set `REVISION_DATABASE_CONFIRM` to the exact database name and run
   `npm run content:revise-theory -- --apply`.
4. Run the dry run again: every line should say «already up to date» or list nothing.

Each lesson is decided on its own, and nothing is ever overwritten silently:

- **Rewritten lessons** (they have a previous text): the text, summary and Ruta
  description change only while they hold the exact previous version, or an earlier
  published rewrite listed in `server/src/data/theory/earlier.js`. When a lesson that
  is already published gets corrected in its file, add the published version to
  `earlier.js` (never edit an entry).
- **New lessons** (no previous text; the file sets `lesson: { title, area, level }`,
  for example the Ciclo 2 lessons): the run creates the lesson, its four Steps, its
  problems and boxes, and publishes its Ruta and the draft groups above it, as long
  as those Rutas still hold the checked-in draft.
- **Edits made on the site.** Editors can change lessons on
  `/panel/teoria/:id/editar`. A lesson whose live records hold anything else is
  **skipped**, and the others go ahead. The dry run prints, for each skipped lesson,
  the lines that differ and a 12-character fingerprint of what it holds. Either copy
  the site's change into the lesson file (`/panel/cambios` shows the before and
  after) and run again, or, after reviewing the difference, replace that exact live
  version with `--accept-live <lesson-slug>@<fingerprint>` (repeat it for each
  lesson). If the lesson changes again after the dry run, its fingerprint changes and
  the acceptance no longer applies. A skipped lesson's own problems and boxes wait
  with it.
- **Problems and boxes** are only added. One that exists with different content
  (edited on the site) is reported and left as it is.

The writes happen in one transaction, each with a compare-and-set filter: if a record
changes between the plan and the write, nothing is written. After a complete
revision, `content:import -- --dry-run` reports only `keep`. A fresh database gets
everything from `content:import`.

With the private Atlas file, `npm run atlas:revise-theory:test` and
`npm run atlas:revise-theory:prod` (add `-- --apply` to write, and any
`--accept-live` options) set steps 1 and 3 for you (see
[DEVELOPMENT.md](DEVELOPMENT.md#atlas-scripts)). Suggested order: merge the pull
request first so the figures are deployed, then run on the test database, then a dry
run on production, reviewed before `--apply`.

### Importing official exam problems

`content:import-exams` loads official exam problems (used for the OMM regional
exams, the OMCC and the PAGMO) from a folder of prepared files,
one JSON file per exam, plus their figures in `figures/`. The files are kept
outside the repository; the script is in
`server/src/scripts/import-exam-problems.js`, which describes the record format.

- Each exam goes into the folder `Exámenes › <competition> › <round> › <year>`
  (for example `Exámenes › OMM Regional › Sureste › 2024`), or
  `Exámenes › <competition> › <year>` when the exam has no round (for example
  `Exámenes › Centroamericana › 2016`); missing folders are created as approved
  folders.
- Problems use existing tags, áreas and subtopics only. An unknown one stops the
  run: the script never creates a tag or a topic.
- Figures (SVG drawn to the `Figura` rules, or a PNG crop) are stored like any
  uploaded image: WebP, at most 1200 px wide, with Spanish alt text. A problem
  has at most 4 figures; each one goes with the statement or with the solution.
- A note about the source that is not a solution (for example «El examen
  original no incluye respuestas ni soluciones.») goes in `sourceNote`, without
  «Nota:». The problem page shows it under the statement and offers no «Ver
  solución razonada». A `solution` that is only a «Nota:» line is refused.
  Older imports stored such notes as solutions;
  `npm run atlas:solution-notes:test` (or `:prod`, add `--apply` to write)
  moves them to `sourceNote`.
- Folders, problems and figures are written in one transaction; then the same
  exam sync the site uses creates or updates the exam cards on Exámenes.
- Ids are stable, so a second run reports every problem as already there. A code
  that already holds a different statement stops the run.

1. Set `MONGO_EXAM_IMPORT_URI` privately, with an explicit database path.
2. Run `npm run content:import-exams -- <folder>` (dry run). It lists the folders,
   problems and figures it would create. Nothing is written.
3. Set `EXAM_IMPORT_CONFIRM` to the exact database name and add `--apply`.
4. Run the dry run again: it should create nothing.

With the private Atlas file, `npm run atlas:import-exams:test -- <folder>` and
`npm run atlas:import-exams:prod -- <folder>` (add `--apply` to write) set
steps 1 and 3 for you.

### External sources

The external resources (OMM, the official IMO problem archive, NRICH, Revista
Tzaloa, AoPS and others) are the lists with a `sourceUrl` in `mvpManifest.js`.
They are only links: their material stays on the publisher's site. A database that
already holds the content gets new ones with `npm run atlas:external-resources:prod`
(a dry run; add `-- --apply` to write), which never changes an existing one. The
three practice exams are TeacherPeri originals, not official OMM papers.
