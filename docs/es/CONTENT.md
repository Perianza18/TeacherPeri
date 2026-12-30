# Contenido

**[English](../CONTENT.md)** · Español

Cómo se guardan y se publican las lecciones, los problemas, las listas, los
exámenes y las Rutas.

## De dónde sale el contenido oficial

El contenido oficial de TeacherPeri se escribe en archivos dentro de
`server/src/data/` y se carga a la base de datos con scripts. Nadie lo captura a
mano en el sitio. Así cada cambio se revisa en un pull request.

| Contenido | Origen | Se carga con |
| --- | --- | --- |
| Problemas, lecciones, listas, exámenes y la Ruta OMM (primera versión) | `server/src/data/` (`mvpManifest.js`, `mvpLessons.js`, `mvpProblems.js`, `ommCurriculum.js`, `ommLaunchContent*.js`) | `npm run content:import` ([Importar contenido](#importar-contenido)) |
| Lecciones reescritas y los problemas que agregan | `server/src/data/theory/`, un archivo por lección | `npm run content:revise-theory` ([Importar contenido](#revisar-lecciones-reescritas)) |
| Lecciones nuevas sin texto anterior (definen `lesson: { title, area, level }`) | `server/src/data/theory/`, un archivo por lección | `npm run content:revise-theory` (las crea) |
| Figuras de las lecciones | `public/figuras/*.svg` | Se publican con el sitio |
| Problemas y carpetas de examen de la comunidad | Se proponen en el sitio | Revisión de un admin ([Envíos, exámenes y revisión](COMMUNITY.md#envíos-exámenes-y-revisión)) |

Ambos scripts corren primero como simulación (dry run), aplican todo en una sola
transacción, nunca borran nada y no cambian nada si se corren dos veces.
`npm run content:validate` revisa los archivos de contenido sin base de datos:
que las matemáticas se vean bien en KaTeX, que las referencias apunten a
registros reales y que la estructura sea válida.

## Problemas

Un problema (`Problem`) tiene un enunciado (texto con matemáticas entre `$...$`),
pistas y solución opcionales, áreas (`Topic`), etiquetas, carpetas (`Category`),
un nivel (`basico`, `intermedio` o `avanzado`) y una fuente opcional. Los
problemas tienen códigos internos (p. ej. `TP-C07`) y títulos, pero el sitio
muestra el enunciado, nunca el título.

Varias pistas van en un mismo campo, separadas por una línea en blanco. Cada una
aparece con su propio botón («Ver pista 1», «Ver pista 2»).

Un problema puede llevar hasta 4 imágenes ([reglas](COMMUNITY.md#imágenes-en-los-problemas)).

En público, los originales llevan «Fuente: Material original de TeacherPeri.».
Los problemas de concurso llevan «Créditos y fuente:» y el nombre completo de la
competencia; agrega «Autor:» solo cuando se conozca quién propuso originalmente
el problema, no quien lo subió al sitio. No busques nombres faltantes solo para
llenar el campo. No muestres dificultad en páginas ni tarjetas públicas de
problemas o teoría. En las listas, usa «Ejercicio n» sin códigos internos.

### Áreas y subtemas

Cada problema tiene una o más de las cuatro áreas y, por cada área, al menos un
subtema de **la lista de esa misma área**. Un subtema pertenece a una sola área:
un problema de dos áreas lleva un subtema de cada lista, un nombre nunca se
copia a otra área y una figura no basta para agregar un área (un cuadrado en un
problema de conteo no es «Áreas»). La lista (noviembre de 2026,
`server/src/data/topicCleanup.js`):

| Área | Subtemas |
| --- | --- |
| Combinatoria | Conteo, Principio de casillas, Invariantes, Coloreos, Grafos, Juegos, Tableros, Recubrimientos, Conjuntos, Optimización, Combinatoria geométrica |
| Geometría | Triángulos, Puntos y rectas notables, Circunferencias, Cuadriláteros, Ángulos, Áreas, Semejanza, Polígonos, Colinealidad y concurrencia, Lugares geométricos, Geometría 3D |
| Teoría de Números | Divisibilidad, Primos y factorización, MCD y MCM, Congruencias, Ecuaciones diofánticas, Cuadrados perfectos, Dígitos y bases |
| Álgebra | Desigualdades, Ecuaciones y sistemas, Ecuaciones funcionales, Polinomios, Factorización, Sucesiones y series, Parte entera |

«Polinomios» existe, pero todavía ningún problema lo usa. Las antiguas técnicas
de demostración (hijas de «Demostraciones») ya no se ofrecen para problemas.
Cada subtema tiene otros nombres (`server/src/data/topicAliases.js`): nombres
comunes en español, abreviaturas, nombres de teoremas y los nombres viejos de
los subtemas que se unieron o renombraron («palomar», «MA-MG», «Euclides»,
«Paridad»).

`npm run atlas:clean-topics:<test|prod>` (prueba sin escribir; `-- --apply`
escribe) aplica la limpieza y la reclasificación de cada problema
(`server/src/data/problemTopicFixes.js`). Primero guarda un respaldo, escribe
todo en una transacción y no cambia nada si se corre otra vez.

## Lecciones (Teoría)

Las 49 lecciones anteriores al Ciclo 3 usan este formato (37 reescritas y 12
nuevas del Ciclo 2).

Una lección en el formato nuevo tiene estas secciones, en este orden: Preámbulo →
Teoría → Agregados culturales → Ejercicios → Problemas → Problemas de mayor
dificultad. Se pueden agregar secciones. Las secciones son encabezados `##` y
las subsecciones `###`.

Dentro del texto, las cajas se escriben como bloques:

```
:::definition Divisor
Texto de la definición, con $matemáticas$.
:::
```

| Bloque | Se ve como |
| --- | --- |
| `definition` | Caja DEFINICIÓN |
| `theorem` | Caja TEOREMA, la más fuerte |
| `lemma`, `corollary`, `proposition` | LEMA, COROLARIO, PROPOSICIÓN (numerados si no tienen nombre) |
| `proof` | «Demostración», termina con ∎ |
| `example` | EJEMPLO n, con el enunciado visible y la solución detrás de «Ver solución» |
| `try` | «Inténtalo», con la respuesta oculta hasta abrirla |
| `tip` | CONSEJO DE OLIMPIADA |
| `mistake` | ERROR COMÚN |
| `reveal` | Un desplegable dentro de otro bloque (p. ej. una pista) |

Otro marcado:

- Figuras: `![texto alternativo](figuras/nombre.svg "pie de figura")`. Varias en
  una línea se ven en fila. Solo cargan archivos de `public/figuras/`.
- Tablas: tablas de Markdown.
- «Agregados culturales»: una lista con viñetas bajo ese encabezado; cada viñeta
  se vuelve una tarjeta.
- Cajas de problemas: `[[collection:<slug>:ejercicios]]` (EJERCICIOS, con pistas),
  `[[collection:<slug>:practice]]` (PRACTICA) y
  `[[collection:<slug>:dificiles]]` (RETO).
- Problemas elegidos uno por uno: `[[problems:TP-A01,TP-G08:ejercicios]]` (hasta
  20 códigos, en el orden en que se muestran; el tipo es `ejercicios`,
  `practice` o `dificiles`). Es la misma caja que una colección, pero no necesita
  una `ProblemCollection` en la base: la página carga esos códigos con
  `GET /api/collections?codes=…`. Los códigos que no son públicos se omiten.

**Editar en el sitio:** editores y admins cambian una lección en
`/panel/teoria/:id/editar` («Editar lección»). El texto sigue siendo este
marcado, pero cada caja, título y fórmula se colorea como se ve en la página. La
barra sobre el texto inserta el marcado en el cursor, o alrededor del texto
seleccionado: «Bloque» (todos los bloques de arriba, más una figura y una
tabla), «Título» (`##` o `###`), «Problema» (busca en el banco de problemas e
inserta una caja `[[problems:…]]`) y «$ LaTeX». La vista previa al lado usa el
renderizador de lecciones, con las cajas de problemas reales. Ver
[Roles y permisos](COMMUNITY.md#roles-y-permisos).

Cada bloque tiene un solo aspecto; los autores nunca le dan estilo a mano. El
lector del marcado es `src/lib/theoryArticle.js` y las cajas están en
`src/components/content/`. Corre `npm run dev` y abre `/dev/teoria-prueba` para
ver todos los bloques. El aspecto de cada caja está en
[DESIGN.md](DESIGN.md#5-bloques-de-teoría-un-estilo-por-tipo).

Reglas:

- Los ejercicios y problemas viven en el banco de problemas. Una lección solo
  muestra una caja que apunta a ellos (una `ProblemCollection`). Los ejercicios
  traen pistas; las otras cajas llevan a la página del problema.
- Todo argumento de geometría lleva figura (un SVG en `public/figuras/`, con
  texto alternativo), justo antes del párrafo que la usa.
- Todo lo que ve un visitante está en español de México.

## Listas y exámenes

Ambos son listas ordenadas de referencias a problemas del banco; nunca copian un
problema. Una lista puede, en cambio, enlazar a un recurso externo (p. ej. el
archivo de problemas de la IMO). Los exámenes también tienen datos propios
(competencia, año, ronda, duración, instrucciones). Las carpetas de examen (p. ej.
Exámenes › OMM › 2024) se explican en
[Envíos, exámenes y revisión](COMMUNITY.md#carpetas-de-examen).

## Rutas

Una Ruta (`Path`) es un orden guiado por material que ya existe:

- Un Path contiene **o** otros Paths **o** pasos (Steps), nunca ambos.
- Un paso tiene título, instrucciones y referencias a contenido.
- El mismo Path puede aparecer en varias Rutas. Completarlo una vez cuenta en
  todas.
- El progreso cuenta cada Path final una sola vez y nunca bloquea contenido.
- La Ruta OMM (`server/src/data/ommCurriculum.js`) tiene Preparación y cinco
  ciclos (`PathSection`s). Las partes sin terminar muestran «Próximamente» en vez
  de lecciones vacías; sus Paths se quedan como borradores.
- Una Ruta cuyo único paso es una lección abre directamente la página de la
  lección, con la franja «En la Ruta».

## Temas por ruta

Las rutas se clasifican por **tema** en lugar de etiquetas. El filtro de
`/rutas` muestra «Todas» y los seis temas, en este orden:

| Tema | Qué abarca |
| --- | --- |
| Álgebra, Combinatoria, Geometría, Teoría de números | Las cuatro áreas. Una ruta que mezcla áreas lleva todas las que cubre. |
| Demostraciones | Técnicas de demostración, ideas y estrategias para resolver problemas. |
| General | Solo rutas sin contenido matemático: cómo funciona la olimpiada y cómo entrenar. Una ruta con General no lleva otro tema. |

Una ruta puede tener varios temas. La fuente es
`server/src/data/pathTemas.js` (primero por slug, luego por el área de la
ruta); la lista pública `PATH_TEMAS` está en `shared/pathTemas.js`. El filtro de
la API es `GET /api/paths?tema=<tema>`, y `/rutas?tema=<tema>` abre la página
con un tema elegido. Exámenes ya no tiene etiquetas ni filtro de etiquetas:
quedan el buscador de texto y las carpetas. Los problemas conservan sus
etiquetas.

La tabla incluye todas las rutas del currículo, publicadas o en borrador. Una
prueba unitaria (`server/src/__tests__/ruta-temas.unit.test.js`) comprueba que
coincide con los datos.

<details>
<summary>Todas las rutas y sus temas</summary>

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

### Subtemas propuestos (no creados)

Problemas no cambió. Estos subtemas permitirían que rutas y lecciones
importantes enlacen a problemas afines. Ninguno existe todavía; cada uno
necesita el visto bueno de Elias antes de agregarse a
`server/src/data/topicCleanup.js`.

| Área | Subtema propuesto | Rutas y lecciones a las que sirve |
| --- | --- | --- |
| Geometría | Transformaciones geométricas | Transformaciones Geométricas, Homotecia, Rotaciones y Reflexiones, Semejanza Espiral |
| Geometría | Trigonometría | Trigonometría Olímpica |
| Geometría | Potencia de un punto y eje radical | Potencia de un Punto, Eje Radical (hoy caen en «Circunferencias») |
| Teoría de números | Funciones aritméticas | Funciones Aritméticas y Valuaciones, Número y Suma de Divisores, Función Phi de Euler |
| Teoría de números | Valuaciones | Valuaciones Básicas |
| Combinatoria | Principio extremal | Principio Extremal, Principios Combinatorios I |

### Migración de temas

`server/src/scripts/migrate-ruta-temas.js` asigna los temas de cada ruta, quita
el campo `tags` de rutas y exámenes y no toca los problemas. Es una prueba en
seco salvo que pases `--apply`; la escritura ocurre en una sola transacción, y
volver a correrlo no cambia nada. Si una ruta tiene un slug que no está en
`pathTemas.js`, se detiene antes de escribir.

```sh
MONGO_RUTA_TEMAS_URI=<uri con /base> npm run db:migrate:ruta-temas
MONGO_RUTA_TEMAS_URI=<uri> RUTA_TEMAS_CONFIRM=<base> npm run db:migrate:ruta-temas -- --apply
npm run atlas:ruta-temas:test            # prueba en seco en la base de prueba
npm run atlas:ruta-temas:prod -- --apply # base del sitio, solo con el visto bueno de Elias
```

Córrelo justo antes de desplegar el código nuevo: el sitio actual funciona sin
`tags`, y el nuevo necesita `temas` para llenar los mosaicos de tema.

## Listas de ejercicios

Entrenamiento separa las aplicaciones directas de una idea ya enseñada (ejercicios) de las tareas que piden elegir o combinar ideas de forma menos inmediata (problemas). Es un criterio editorial, no un filtro de dificultad ni de competencia. Una demostración corta puede ser un ejercicio si practica directamente un método, y una respuesta numérica puede exigir resolver un problema.

El registro de `server/src/data/exerciseLists.js` empieza con las cajas de ejercicios de cada lección reescrita. Sus entradas `additional` guardan aplicaciones directas que aparecían en otras cajas o en el banco original. Por ejemplo, TP-G23 es un cálculo directo de semejanza y TP-A03 aplica una identidad, así que son ejercicios aunque aparecieran como práctica. Un ejercicio puede estar en varias listas y sigue siendo el mismo registro: TP-A55 aparece en Cauchy–Schwarz y en la desigualdad útil. Los más elaborados, como TP-C16 o TP-G27, se quedan en el banco de problemas. Las etiquetas de las cajas de las lecciones no cambian.

Los endpoints públicos buscan los códigos del registro entre los problemas publicados en cada petición. Las entradas que faltan o no están publicadas se omiten; no hace falta migrar la base de datos. Los ids y enlaces directos de los problemas siguen siendo válidos, también en exámenes, lecciones y listas personales. La lista de problemas, sus filtros y los conteos por tema excluyen los códigos del registro. Los enlaces a las listas anteriores siguen abriendo.

Al agregar o revisar contenido, lee el enunciado según los métodos enseñados, sin deducir su clasificación del nivel, el título o la caja de la lección. Agrega su código a cada lista ordenada que corresponda en `additional`, o a la caja de ejercicios de una lección. Un código que está en una lista de ejercicios sale de la lista de problemas. Revisa los casos dudosos y actualiza las pruebas cuando cambie el criterio. El contenido fuera del registro, como los envíos recién publicados y el material externo, no se clasifica solo y necesita revisión editorial.

## Importar contenido

`npm run content:validate` revisa todas las matemáticas del contenido con KaTeX
estricto, la estructura de publicación y las referencias. `content:import` no
depende de los comandos antiguos de reinicio ni de relleno. No borra, no reinicia
y no tiene ninguna dirección de producción por defecto.

### Cómo funciona

- Los objetos nuevos reciben IDs estables y deterministas; si un registro ya
  existe, se reutiliza su ID buscándolo por su identidad natural (código del
  problema, slug del Path, título de la lección o lista, datos del examen,
  conexión padre/hijo, Path y orden del paso).
- El mismo ID de problema se usa en pasos, listas y exámenes. Ningún examen crea
  copias de problemas. Las pistas y soluciones originales viven en el problema.
- Las identidades ambiguas, los campos ajenos ya existentes, el contenido editado
  y las estructuras incompatibles detienen la revisión previa. Los Paths y
  lecciones en borrador que coinciden exactamente con el repositorio se pueden
  publicar; los borradores editados por otro lado y los pasos viejos en conflicto
  necesitan revisión editorial.
- Los registros ajenos, usuarios, comentarios y avances se quedan intactos.
- Todas las escrituras de contenido y la publicación ocurren en una sola
  transacción de MongoDB. Si algo falla, los cambios se deshacen; repetir la misma
  importación solo reporta `keep`. Antes de la transacción pueden crearse
  colecciones e índices vacíos; eso no escribe contenido.
- Para aplicar se necesita MongoDB Atlas o un replica set. Un servidor standalone
  se niega antes de escribir. La simulación funciona en ambos y no crea
  colecciones ni índices.
- Las credenciales de la dirección nunca aparecen en la salida. El comando no
  muestra errores crudos del driver. Usa un archivo de entorno privado o la
  configuración de secretos del servicio.

### Comandos

Para un MongoDB standalone local, primero sigue [Correr el sitio con el contenido real](DEVELOPMENT.md#correr-el-sitio-con-el-contenido-real) para
iniciar un replica set aislado sin tocar tu instancia actual. Una simulación
exitosa reporta los cambios planeados, no importa datos. `npm run content:check`
revisa, sin escribir, que la `MONGO_URI` de la aplicación tenga publicada la raíz
OMM.

1. Define `MONGO_CONTENT_IMPORT_URI` en privado, con el nombre de la base en la
   dirección. Nunca usa `MONGO_URI` como respaldo. Se rechazan las bases del
   sistema.
2. Corre `npm run content:import -- --dry-run`. Revisa los conteos de
   create/promote/keep.
3. Define `CONTENT_IMPORT_CONFIRM` con el nombre exacto de la base y corre
   `npm run content:import -- --apply`.
4. Corre la simulación otra vez. Si no cambió nada, espera `create:0`,
   `promote:0`.
5. Antes de publicar, revisa la raíz OMM, los pasos de una Ruta final y las
   cuatro bibliotecas.

Haz un respaldo antes de importar a una base que ya tenga contenido valioso. Si
hay un conflicto, revisa su identidad natural con herramientas de desarrollo
local; no borres registros ni hagas un reinicio para silenciarlo. Esta versión
se niega a propósito a sobrescribir trabajo editorial independiente. Los cambios
de contenido en una versión posterior necesitan una migración revisada; el
importador no es un editor general.

### Revisar lecciones reescritas

Las lecciones reescritas en el formato nuevo viven en `server/src/data/theory/`,
un archivo por lección: el resumen y el texto nuevos, los problemas nuevos del
banco que introduce y las colecciones de problemas a las que apuntan sus cajas
(`[[collection:<slug>:<kind>]]`). `mvpLessons.js` las aplica al final y guarda
el texto anterior exacto en `PREVIOUS_THEORY`. Las figuras son archivos SVG en
`public/figuras/`.

Una base que ya tiene el contenido importado se actualiza con
`content:revise-theory`, no con el importador:

1. Define `MONGO_REVISION_URI` en privado, con el nombre de la base en la
   dirección. Nunca usa `MONGO_URI` como respaldo.
2. Corre `npm run content:revise-theory` (simulación). Nombra la base y lista las
   lecciones que cambiarán, las lecciones nuevas que creará, las que omitirá por
   haber sido editadas en el sitio, los problemas que agregará y las colecciones que
   creará. No escribe nada.
3. Define `REVISION_DATABASE_CONFIRM` con el nombre exacto de la base y corre
   `npm run content:revise-theory -- --apply`.
4. Corre la simulación otra vez: cada línea debe decir «already up to date» o no
   listar nada.

Cada lección se decide por separado y nada se sobrescribe sin aviso:

- **Lecciones reescritas** (tienen un texto anterior): el texto, el resumen y la
  descripción de la Ruta solo cambian si tienen exactamente la versión anterior, o
  una reescritura ya publicada que esté en `server/src/data/theory/earlier.js`.
  Cuando se corrige en su archivo una lección ya publicada, agrega la versión
  publicada a `earlier.js` (nunca edites una entrada).
- **Lecciones nuevas** (sin texto anterior; el archivo define
  `lesson: { title, area, level }`, por ejemplo las del Ciclo 2): la corrida crea la
  lección, sus cuatro pasos, sus problemas y cajas, y publica su Ruta y los grupos en
  borrador que tiene arriba, siempre que esas Rutas conserven el borrador del código.
- **Cambios hechos en el sitio.** Los editores pueden cambiar lecciones en
  `/panel/teoria/:id/editar`. Una lección cuyos registros en vivo tengan otra cosa
  se **omite**, y las demás siguen. La simulación muestra, para cada lección omitida,
  las líneas que difieren y una huella de 12 caracteres de lo que tiene. Puedes copiar
  el cambio del sitio al archivo de la lección (`/panel/cambios` muestra el antes y
  el después) y correr otra vez, o, después de revisar la diferencia, reemplazar
  exactamente esa versión en vivo con `--accept-live <slug-de-lección>@<huella>`
  (una vez por lección). Si la lección vuelve a cambiar después de la simulación, su
  huella cambia y la aceptación ya no aplica. Los problemas y cajas propios de una
  lección omitida esperan con ella.
- **Problemas y cajas** solo se agregan. Si uno ya existe con otro contenido
  (editado en el sitio), se reporta y se deja como está.

Las escrituras ocurren en una sola transacción, cada una con un filtro de comparar y
cambiar: si un registro cambia entre el plan y la escritura, no se escribe nada.
Después de una revisión completa, `content:import -- --dry-run` solo reporta `keep`.
Una base nueva recibe todo con `content:import`.

Con el archivo privado de Atlas, `npm run atlas:revise-theory:test` y
`npm run atlas:revise-theory:prod` (agrega `-- --apply` para escribir, y las opciones
`--accept-live` que hagan falta) hacen los pasos 1 y 3 por ti (ver
[DEVELOPMENT.md](DEVELOPMENT.md#scripts-de-atlas)). Orden sugerido: fusionar primero
el pull request para que las figuras estén desplegadas, después correr en la base de
prueba, y luego una simulación en producción, revisada antes de `--apply`.

### Importar problemas de exámenes oficiales

`content:import-exams` carga problemas de exámenes oficiales (se usó para los
regionales de la OMM, la OMCC y la PAGMO) desde una carpeta de
archivos preparados, un JSON por examen, con sus figuras en `figures/`. Los
archivos se guardan fuera del repositorio; el script está en
`server/src/scripts/import-exam-problems.js`, que describe el formato.

- Cada examen va a la carpeta `Exámenes › <competencia> › <ronda> › <año>`
  (por ejemplo `Exámenes › OMM Regional › Sureste › 2024`), o a
  `Exámenes › <competencia> › <año>` cuando el examen no tiene ronda (por
  ejemplo `Exámenes › Centroamericana › 2016`); las carpetas que faltan se crean
  ya aprobadas.
- Los problemas solo usan etiquetas, áreas y subtemas que ya existen. Uno
  desconocido detiene la corrida: el script nunca crea etiquetas ni temas.
- Las figuras (SVG dibujado con las reglas de `Figura`, o un recorte PNG) se
  guardan como cualquier imagen subida: WebP, de 1200 px de ancho como máximo, con
  texto alternativo en español. Un problema tiene hasta 4 figuras; cada una va
  con el enunciado o con la solución.
- Una nota sobre la fuente que no es una solución (por ejemplo «El examen
  original no incluye respuestas ni soluciones.») va en `sourceNote`, sin
  «Nota:». La página del problema la muestra bajo el enunciado y no ofrece «Ver
  solución razonada». Una `solution` que sea solo una línea «Nota:» se rechaza.
  Importaciones anteriores guardaron esas notas como solución;
  `npm run atlas:solution-notes:test` (o `:prod`, con `--apply` para escribir)
  las pasa a `sourceNote`.
- Carpetas, problemas y figuras se escriben en una sola transacción; después, la
  misma sincronización de exámenes del sitio crea o actualiza las tarjetas en
  Exámenes.
- Los identificadores son estables, así que una segunda corrida reporta todos los
  problemas como ya existentes. Un código que ya tiene otro enunciado detiene la
  corrida.

1. Define `MONGO_EXAM_IMPORT_URI` en privado, con el nombre de la base en la ruta.
2. Corre `npm run content:import-exams -- <carpeta>` (simulación). Muestra las
   carpetas, problemas y figuras que crearía. No escribe nada.
3. Define `EXAM_IMPORT_CONFIRM` con el nombre exacto de la base y agrega `--apply`.
4. Corre la simulación otra vez: no debe crear nada.

Con el archivo privado de Atlas, `npm run atlas:import-exams:test -- <carpeta>` y
`npm run atlas:import-exams:prod -- <carpeta>` (agrega `--apply` para escribir)
hacen los pasos 1 y 3 por ti.

### Fuentes externas

Los recursos externos (la OMM, el archivo oficial de problemas de la IMO, NRICH, la
Revista Tzaloa, AoPS y otros) son las listas con `sourceUrl` en `mvpManifest.js`. Son
solo enlaces: su material se queda en el sitio de cada organización. Una base que ya
tiene el contenido recibe los nuevos con `npm run atlas:external-resources:prod`
(simulación; agrega `-- --apply` para escribir), que nunca cambia uno existente. Los
tres exámenes de práctica son originales de TeacherPeri, no exámenes oficiales de la OMM.
