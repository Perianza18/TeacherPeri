# Temas por ruta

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

## Subtemas propuestos (no creados)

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

## Migración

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
