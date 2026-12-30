# Comunidad

**[English](../COMMUNITY.md)** · Español

Cómo funcionan las cuentas, los perfiles, las propuestas y la revisión del equipo.

- [Roles y permisos](#roles-y-permisos)
- [Mi Espacio (perfiles)](#mi-espacio-perfiles)
- [Envíos, exámenes y revisión](#envíos-exámenes-y-revisión)

## Roles y permisos

Cada cuenta tiene un rol. Cada rol puede hacer todo lo del rol anterior. El
servidor revisa el rol en cada petición; el sitio solo esconde botones.

| Rol | Puede | Estado |
| --- | --- | --- |
| **Usuario** (todos al registrarse) | Leer; comentar; reportar comentarios; «Sugerir un cambio» y «Reportar» en problemas y lecciones; proponer problemas y carpetas de examen; editar y borrar sus propias propuestas | Hecho |
| **Editor** | + borrar cualquier comentario, con motivo; atender todos los reportes (Moderación); aprobar o rechazar propuestas y carpetas de examen y cerrar sugerencias (Revisión); reorganizar carpetas de examen y corregir problemas y soluciones de la comunidad publicados (Edición); editar cualquier problema o lección | Hecho. «Panel del equipo» (`/panel`): Moderación, Revisión y Edición, y un «Editar» pequeño en cada problema y lección. |
| **Admin** | + restaurar problemas borrados; nombrar editores y admins; recibir aviso cuando un editor cambia o revisa algo | Hecho, salvo restaurar: Usuarios (`/panel/usuarios`), Cambios de editores (`/panel/cambios`) y un aviso por cada cambio o decisión de revisión de un editor. Restaurar problemas borrados sigue siendo solo `npm run review -- restore` ([Envíos, exámenes y revisión](#envíos-exámenes-y-revisión)) |

Insignias de rol: los comentarios muestran «Editor» o «Admin» junto al nombre de
usuario. Los usuarios normales no llevan insignia, ni en los comentarios ni en su
perfil. Los perfiles también muestran la insignia, y editores y admins ganan una insignia de rol
en Insignias.

Los perfiles tienen privacidad fija, igual para todos los roles: el correo,
Actividad, Mis envíos y las listas privadas son solo para su dueño, también
frente a editores y admins. Ver [Mi Espacio (perfiles)](#mi-espacio-perfiles).

### Dónde está en el código

- `server/src/lib/permissions.js`: la lista de roles (`ROLES`) y la tabla de
  permisos (`PERMISSIONS`). Cada permiso dice el rol más bajo que lo tiene. Un
  permiso que no está en la tabla siempre se niega. `can(user, permiso)` da la
  respuesta.
- Las rutas usan `requireAuth` y luego `requirePermission('<permiso>')`, ambos en
  `server/src/middleware/auth.js`.
- `src/lib/roles.js` repite los roles en el sitio para mostrar u ocultar botones.
- El registro nunca acepta un rol. Las cuentas nuevas son `user`.

### Cuentas con un rol anterior

Antes había seis roles. Los valores viejos que sigan guardados en la base de datos
se traducen cada vez que se leen, así que esas cuentas siguen funcionando:

| Valor guardado | Se lee como |
| --- | --- |
| `usuario`, `moderador` | `user` |
| `editor_junior`, `editor_senior` | `editor` |
| `teacherperi` | `admin` |
| sin rol | `user` |

`npm run db:migrate:roles-users` reescribe los valores guardados una sola vez (ver
[Envíos, exámenes y revisión](#migración)).

### Cambiar el rol de alguien

**En el sitio (admins):** `/panel/usuarios` («Usuarios» en «Panel del equipo»).
Busca por usuario o correo, o filtra por rol. Un admin puede nombrar Editor a un
Usuario, nombrar Admin a un Editor y bajar un rol a un Editor o a otro Admin. No
puede quitarse su propio rol de Admin, y la última cuenta admin siempre se queda. El
servidor revisa todo esto (`PUT /api/users/:id/role`), y la persona recibe un aviso.
En la misma página se decide qué editores y admins aparecen en los rankings
(`PUT /api/users/:id/ranking`).

**Desde una terminal:** usa el script protegido: cambia el rol de una
cuenta, primero muestra el cambio, y solo escribe con `--apply` y el nombre de la
base escrito para confirmar. Roles válidos: `user`, `editor`, `admin`.

```sh
# Muestra el cambio sin escribir nada:
MONGO_ROLE_URI='<dirección que termina en /teacherperi>' npm run users:set-role -- --user <correo o usuario> --role editor
# Lo aplica:
MONGO_ROLE_URI='<dirección que termina en /teacherperi>' ROLE_CHANGE_CONFIRM=teacherperi npm run users:set-role -- --user <correo o usuario> --role editor --apply
```

Guarda la dirección solo en tu terminal; el script nunca la imprime.
Con el archivo privado de Atlas (ver [DEVELOPMENT.md](DEVELOPMENT.md#scripts-de-atlas)),
`npm run atlas:set-role:test -- --user <correo o usuario> --role editor` hace lo
mismo sin escribir la dirección (`atlas:set-role:prod` para el sitio; agrega
`--apply` para escribir). El rol nuevo
aplica de inmediato; la persona solo tiene que recargar el sitio.

### Dónde están las páginas del equipo

| Página | Quién | Qué |
| --- | --- | --- |
| `/panel` | Editor, Admin | Inicio («Panel del equipo» en el menú del avatar) |
| `/panel/moderacion` | Editor, Admin | Reportes de contenido inapropiado: comentarios, problemas y lecciones |
| `/panel/problemas/:id/editar`, `/panel/teoria/:id/editar` | Editor, Admin | Editar un problema o una lección; se publica al guardar |
| `/panel/revision` | Editor, Admin | Problemas propuestos, cambios a problemas, carpetas de examen y sugerencias en problemas y lecciones |
| `/panel/edicion` | Editor, Admin | Edición: carpetas de examen (crear, renombrar, mover, fusionar, eliminar), búsqueda de problemas y soluciones de la comunidad publicadas (permiso `folders:edit` para las carpetas) |
| `/panel/usuarios` | Admin | Cambiar roles y elegir qué cuentas del equipo aparecen en los rankings |
| `/panel/cambios`, `/panel/cambios/:id` | Admin | Cada cambio de un editor, con el antes y el después, y cada decisión tomada en Revisión |

## Mi Espacio (perfiles)

Cada cuenta tiene un perfil en `/perfil/<usuario>`. «Mi Espacio» en el menú del
avatar abre el tuyo.

### Qué es público y qué es privado

La privacidad es fija; no hay ajustes. El **servidor** deja fuera los datos
privados de sus respuestas, así que nunca llegan al navegador de otra persona.

| Parte | Dueño | Cualquier otra persona |
| --- | --- | --- |
| @usuario, avatar, rol, descripción, seguidores, «En números» | ✓ | ✓ |
| Comentarios (los visibles, en problemas públicos) | ✓ | ✓ |
| Guardados: colecciones públicas | ✓ | ✓ |
| Guardados: colecciones privadas («Solo tú») | ✓ | – (404) |
| «Problemas resueltos» (cuáles) | ✓ | – (404; los visitantes solo ven el número) |
| Insignias | ✓ | ✓ |
| Correo | ✓ | – |
| Actividad | ✓ | – (404) |
| Mis envíos (problemas propuestos y sugerencias de «Sugerir un cambio») | ✓ | – |

### La página

- **Izquierda:** la tarjeta del perfil (avatar, @usuario, rol, descripción,
  «N seguidores» y «N siguiendo», «Editar perfil» o «Seguir»/«Siguiendo», y el
  correo solo para el dueño), luego «Buscar usuarios», luego «En números»:
  problemas resueltos, comentarios, problemas propuestos (los publicados) e
  insignias. Para el dueño, el número de resueltos es un botón que abre
  «Problemas resueltos».
- **Derecha:** pestañas (`?tab=` en la dirección). Dueño: Actividad,
  Comentarios, Guardados, Mis envíos, Insignias. Visitantes: Comentarios,
  Guardados, Insignias. Los enlaces viejos con `?tab=listas` abren Guardados. Son pestañas reales: ←/→ avanzan (y dan la vuelta), Inicio y Fin
  saltan. Al hacer clic en seguidores o siguiendo se muestra esa lista
  (`?ver=seguidores` o `?ver=siguiendo`), sin pestaña marcada y con «Volver».
  Lo mismo pasa con «Problemas resueltos» (`?ver=resueltos`, solo el dueño) y
  con los resultados de búsqueda (`?buscar=`).
- **Editar perfil:** un avatar (sin fotos), uno de 13 colores de fondo claros para él
  (`AVATAR_COLORS` en `src/lib/avatars.js`) u «Original», y una descripción de hasta
  160 caracteres. «π» es el avatar gratuito inicial; los 17 dibujos se compran con
  puntos ([cómo funcionan los puntos](#soluciones-propuestas-puntos-y-marcos)).
  No hay fondos oscuros porque dejan un borde blanco alrededor de los dibujos.

### Guardados (colecciones)

«Listas» es el nombre de la página Listas de Entrenamiento, así que el perfil y
el flujo de guardar nunca usan esa palabra: la pestaña es «Guardados» y cada
grupo con nombre es una «colección». En el código siguen siendo listas
personales (`UserList`, `UserListItem`, `/api/my-lists`).

- «Guardar» está en cada página de problema, en la ventana del problema de la
  biblioteca y en cada lección. Abre «Guardar en una colección»: tus colecciones
  con casillas, y «Nueva colección». Sin sesión, abre el inicio de sesión.
- Hoy las colecciones guardan problemas y lecciones. Las publicaciones de
  Experiencias todavía no tienen «Guardar»; usarán el mismo botón cuando se
  puedan guardar.
- Una colección nueva es privada salvo que marques «Pública». El dueño la
  renombra, la hace pública o privada y la borra desde la pestaña Guardados.
  Una colección: `/perfil/<usuario>/colecciones/<id>` (los enlaces viejos
  `/perfil/<usuario>/listas/<id>` redirigen ahí).
- Límites: 50 colecciones por persona, 500 elementos por colección, nombres de
  hasta 80 caracteres. Solo se guarda contenido publicado; si algo deja de
  estar publicado, se oculta de la colección.

### Problemas resueltos

- Solo el dueño la abre: el número de resueltos en «En números» es un botón
  (también con teclado). Los visitantes ven el número sin enlace, y la API
  responde 404 a cualquiera que no sea el dueño.
- Filas: el enunciado (sin título), la píldora del área y la fecha en que se
  resolvió, del más reciente al más viejo, cada una con enlace al problema.
  Arriba, botones para filtrar por área. Solo aparecen problemas publicados,
  los mismos que cuenta el número.

### Buscar usuarios

- Un buscador en todos los perfiles, entre la tarjeta del perfil y «En
  números». Escribe parte de un usuario (desde el inicio, sin importar
  mayúsculas; la «@» inicial se ignora). Busca desde 2 caracteres, 300 ms
  después de que dejas de escribir.
- Hasta 20 resultados en la columna derecha, con las mismas filas que los
  seguidores (avatar, @usuario, rol, «Ver perfil») y «Volver». Sin
  coincidencias: «No encontramos a nadie con ese usuario.»
- La API (`GET /api/profiles?q=`) solo devuelve usuario, avatar y rol, nunca el
  correo. Permite 60 búsquedas por minuto desde una misma dirección.

### «Lo resolví» e insignias

- «Lo resolví» en un problema lo marca como resuelto. Nada revisa la respuesta;
  es el registro del propio estudiante. Otro clic lo desmarca.
- Las insignias se calculan con lo que hiciste y se guardan cuando se lee tu
  perfil o tus insignias, así que la actividad anterior cuenta con su fecha real.
  Una insignia ganada nunca se pierde.

| Categoría | Niveles |
| --- | --- |
| Problemas resueltos («Lo resolví» en problemas publicados) | Primer problema 1 · Constancia 10 · Incansable 50 |
| Comentarios (visibles, en problemas publicados) | Primera palabra 1 · Conversador 10 · Voz de la comunidad 50 |
| Problemas aceptados (propuestas aprobadas) | Autor 1 · Autor frecuente 5 · Creador de problemas 20 |
| Sugerencias aplicadas («Aplicada» en Revisión) | Ojo atento 1 · Corrector 5 · Revisor de oro 20 |
| Rol | Editor (editores y admins) · Admin |

La pestaña Insignias muestra cada insignia ganada con su fecha, y el siguiente
nivel bloqueado de cada categoría con cuánto falta («Te faltan N»; los
visitantes leen «Le faltan N»). El conjunto está en
`server/src/lib/badgeRules.js`.

### Enlaces a un comentario

Comentarios y Actividad enlazan cada comentario a
`/entrenamiento/problemas/<id>#comentario-<idDelComentario>`. La página del
problema ahora muestra sus comentarios; baja hasta ese comentario y lo resalta
un momento (sin animación si se pidió menos movimiento). Si el comentario se
borró, la página abre en los comentarios.

### Código y API

- Páginas: `src/pages/PerfilPage.jsx`, `src/pages/UserListPage.jsx`; piezas en
  `src/components/profile/`. Avatares: `src/lib/avatars.js`, dibujos en
  `src/assets/avatars/` (WebP cuadrado de 256 px con fondo transparente).
- API: `server/src/routes/profiles.routes.js` (`/api/profiles`, con la
  búsqueda y `/:username/solved`),
  `userLists.routes.js` (`/api/my-lists`), `solves.routes.js`
  (`/api/problems/:id/solved`) y `GET /api/flags/mine`. Ver
  [ARCHITECTURE.md](ARCHITECTURE.md#api).
- Modelos: `Follow`, `UserList`, `UserListItem`, `ProblemSolve`, `UserBadge`, y
  `bio`, `avatar` y `avatarColor` en `User`. **No hace falta migración:** los campos nuevos
  tienen valor por defecto y la API crea las colecciones e índices nuevos al
  arrancar.
- Pruebas: `server/src/__tests__/profiles.test.js`, `profile-solved-search.test.js`,
  `no-lista-text.unit.test.js`, `user-lists.test.js`,
  `badges.test.js`, `badge-rules.unit.test.js`, `profile-ui.unit.test.js` y
  `tests/browser/mi-espacio.spec.js`.

### Lo que falta

Comentarios en lecciones, guardar publicaciones de Experiencias, ajustes de
privacidad, subir fotos de avatar, avisos de nuevos seguidores, seguir una Ruta
y «continúa donde te quedaste».

## Envíos, exámenes y revisión

Los usuarios con sesión iniciada (rol `user` en adelante, ver
[Roles y permisos](#roles-y-permisos)) pueden proponer problemas, proponer carpetas de examen y
reportar errores. Un editor o admin revisa los problemas propuestos antes de su publicación.

### Confirmar antes de enviar

Todo formulario que manda contenido a Revisión pregunta una vez más antes de
enviarlo: proponer un problema, editar un problema propio («Mis envíos»),
proponer una solución de la comunidad y que la persona autora edite su
solución publicada. El botón de envío del formulario conserva su texto y sus
revisiones; si pasan, aparece un paso debajo del formulario: «¿Confirmas el
envío? Lo revisará el equipo antes de publicarse.», con «Confirmar envío» y
«Seguir editando».

- Mientras el paso está abierto, los campos quedan bloqueados, así que lo que
  se confirma es lo que se envía. «Seguir editando» o Escape los desbloquea y
  regresa el foco al botón de envío.
- Solo «Confirmar envío» envía. Muestra «Enviando…» y no puede enviar dos
  veces. Si la solicitud falla, se muestra el error de siempre y el paso se
  queda para intentarlo de nuevo.
- Un solo componente compartido, `src/components/ConfirmSubmit.jsx`. Los
  cambios inmediatos de editores (Panel › Edición, o un editor que edita su
  propia solución) se publican al momento y no preguntan.

### Problemas

- **Proponer:** `/entrenamiento/problemas/proponer`. El enunciado (KaTeX con
  `$…$` y `$$…$$`), áreas y subtemas del vocabulario existente y, si quieres,
  «Es un problema de examen» con una carpeta y un número de problema.
- **Se guarda como:** un `Problem` con `author` y `publicationStatus: draft`, más
  un `ProblemSubmission` (`kind: create`, `status: pending`) con la propuesta. La
  carpeta de examen determina el año y aparece en los datos del problema.
  Solo los problemas de examen admiten un título opcional. Con el número 5,
  el título predeterminado es «Problema 5». Si se omiten el número y el
  título, se muestra «Problema».
- **Editar:** un borrador se actualiza en su lugar. Un problema publicado
  conserva su versión aprobada en público; el cambio espera como un
  `ProblemSubmission` (`kind: edit`). Hay a lo más un envío pendiente por problema.
- **Borrar:** borrado suave (`deletedAt`, `publicationStatus: archived`); los
  envíos pendientes pasan a `withdrawn`. Un admin puede restaurarlo.
- **«Mis envíos»** (`/mis-envios`, en el menú del avatar) muestra los problemas
  de la persona con su estado: en revisión, publicado, rechazado (con el motivo),
  o publicado con cambios en revisión.
- **Revisiones automáticas** (`server/src/lib/review/checks.js`): corren al
  guardar y otra vez en la revisión: largo del enunciado, que KaTeX lo pueda
  mostrar, `$` sin cerrar, vocabulario, carpeta de examen, duplicados y casi
  duplicados, enlaces, caracteres repetidos y todo en mayúsculas. Los errores
  impiden guardar; las advertencias son para quien revisa.

Se pueden adjuntar hasta 4 imágenes en total entre el enunciado y la solución opcional (ver [Imágenes en los problemas](#imágenes-en-los-problemas)).

### Solución (opcional)

La persona autora puede agregar una solución o solo la respuesta final (`solution`,
hasta 20 000 caracteres, con fórmulas `$…$` revisadas como en el enunciado). Pasa por
la revisión junto con la propuesta y, al aprobarse, es la «Solución» del problema. Una
propuesta sin solución deja como está la que ya se muestra.

### Tema y Subtema

El formulario tiene cinco pasos numerados: 1 Enunciado, 2 Imágenes, 3 Solución
o respuesta, 4 Tema y 5 Subtema; «Es un problema de examen» va después, sin
número. Las imágenes de la solución opcional tienen su propio campo sin número. El enunciado y las descripciones de imágenes muestran «Usa $...$ para
LaTeX, por ejemplo $x^2+1$.» como texto de ejemplo.

«Tema» muestra las cuatro áreas (Geometría, Álgebra, Teoría de Números,
Combinatoria; una o más). «Subtema (opcional)» muestra los subtemas de las áreas
elegidas y tiene un buscador. Cada subtema pertenece a una sola área, y al
elegirlo también se marca su área. Ya no hay paso de técnica de demostración.
Las etiquetas solo aparecen en las pantallas del equipo.

La búsqueda ignora acentos, mayúsculas, signos, guiones y espacios («ma-mg» = «mamg» = «ma mg»), reconoce otros nombres («palomar» → Principio de casillas) y perdona errores pequeños: 1 cambio en palabras de 4 a 7 letras y 2 en las más largas («casilas», «pitagoras», «congruensias»). Si nada coincide, ofrece los subtemas más cercanos como «¿Quisiste decir…?». Problemas y el selector de Subtema usan las mismas reglas (`src/lib/topicMatch.js`). Los otros nombres vienen de
`server/src/data/topicAliases.js` y del campo `aliases` de cada `Topic`.

«Crear tema» propone un subtema dentro de un área (`POST /api/submissions/topics`).
Queda `pending` y solo su autor lo ve. Si el área ya tiene un tema con ese nombre u
otro nombre equivalente, el servidor responde 409 con el tema existente para que el
formulario lo ofrezca. En Revisión › Temas un editor lo aprueba, lo renombra, lo une a
un tema existente (el nombre propuesto pasa a ser otro nombre de ese tema, y los
problemas pendientes cambian a él) o lo rechaza (se quita de los problemas
pendientes). Un problema no se puede aprobar mientras uno de sus temas siga pendiente.

### Carpetas de examen

Las carpetas de examen son documentos `Category` con `kind: exam` bajo una sola
raíz, «Exámenes» (se crea la primera vez que se usa). Ejemplo:
`Exámenes › OMM Estatal › Jalisco › 2023`. Los usuarios pueden crear una
subcarpeta dentro de cualquier carpeta que vean; queda `pending` y solo su autor
la ve hasta que se aprueba. Los nombres de carpetas hermanas son únicos sin
importar mayúsculas ni acentos. Como son Categories, elegir una carpeta en el
filtro de Problemas incluye todo lo que está dentro.

Editores y admins reorganizan el árbol en **Panel › Edición › Carpetas**
(`/panel/edicion`, `server/src/lib/review/folders.js`): crear una subcarpeta
(aprobada al momento), renombrar, mover dentro de otra carpeta, fusionar con
otra carpeta o eliminar. Cada acción es primero un modo de prueba que muestra lo
que va a cambiar. Cuando cambia la ruta de una carpeta, el crédito automático de
cada problema de dentro y de sus subcarpetas la sigue («USAMO › USAMO 2021.
Propuesto por @ana.»), y los problemas de la comunidad toman su competencia y su
año de la ruta nueva; los créditos escritos a mano y los oficiales no se tocan.
Una fusión pasa los problemas (también los eliminados), el examen, los envíos
pendientes y las subcarpetas a la otra carpeta; la carpeta que queda vacía se
oculta (`reviewStatus: rejected` con un motivo), nunca se borra. Una carpeta con
contenido solo se elimina eligiendo a dónde pasa su contenido (una fusión). Una
carpeta no se puede mover dentro de sí misma ni de una de sus subcarpetas. Cada
acción actualiza los exámenes de las carpetas que tocó y aparece en «Cambios de
editores».

### Carpetas de examen en la página Exámenes

La página Exámenes agrupa los exámenes publicados por su ruta de carpetas y
oculta las carpetas principales vacías. Cada competencia, incluida «OMM
Estatal», es una carpeta principal.

**Examen o carpeta se decide por el contenido, nunca por el nombre de la carpeta**
(`src/lib/examBrowse.js`):

- Una carpeta sin subcarpetas que tiene problemas **es un examen**. Se muestra
  como tarjeta de examen («EXÁMENES», «N problemas · Sin límite de minutos»,
  «Abrir →») dentro de su carpeta padre y abre directo a sus problemas en su
  orden original. `OMM › 2025` y `OMM › OMM 2026` se ven igual.
- Una carpeta con subcarpetas es una «Carpeta de exámenes» que se abre
  (`IGO › 2015` contiene los exámenes «Avanzado», «Elemental», «Intermedio»).
- Una carpeta vacía sigue siendo carpeta (no aparece en la página hasta que
  tenga un examen).
- Una carpeta con problemas Y subcarpetas no se adivina: sigue siendo carpeta,
  muestra su propio examen junto a sus subcarpetas, y el script de reparación la
  reporta.

Las tarjetas van del año más reciente al más antiguo y luego por título. Los
exámenes de TeacherPeri hechos a mano aparecen en «TeacherPeri Originals»,
ordenados por año.

Así, un examen es exactamente **una** carpeta. Proponer un problema en una
carpeta nueva crea esa sola carpeta; al aprobar el problema, recibe su único
examen. Un problema en una carpeta que ya existe se agrega al examen de esa
carpeta. En una ruta anidada (`OMM Estatal › Baja California › 2026`) solo el
último nivel es examen.

La carpeta y el `problemNumber` de cada problema son la fuente de verdad; los
documentos `Exam` de Exámenes los siguen (`server/src/lib/examSync.js`).

- Cada carpeta de examen con problemas publicados tiene un `Exam` publicado cuyas
  `categories` incluyen esa carpeta. Se crea cuando llega el primer problema. Su
  título sale de la ruta de la carpeta: el año es el nombre más profundo que es
  un año, o si no, el más profundo que contiene uno; la competencia es el primer
  otro nombre y el resto es la ronda. Un nombre nunca repite lo que ya dicen la
  competencia y el año (`OMM › 2024` → «OMM 2024»; `OMM › OMM 2026` → «OMM
  2026», no «OMM · OMM 2026»; `OMM Estatal › Jalisco › 2023` → «OMM Estatal
  2023 · Jalisco»). La ruta completa se ve en las migas de pan. El año del
  problema (`año`) sigue la misma regla.
- Los problemas van en orden de `problemNumber`; los que no tienen número van al
  final.
- Se mantiene al día al aprobar (en el sitio y con `npm run review`), cuando un
  editor cambia la carpeta o el número, cuando se borra o se restaura un problema
  y cuando se renombra una carpeta. Un examen que se queda sin problemas pasa a
  `draft`; nunca se borra.
- Los exámenes hechos a mano no se tocan: un examen cuyas `categories` no tienen
  ninguna carpeta de examen (los 3 exámenes de práctica de TeacherPeri) conserva
  su propia lista, y una carpeta cuyos problemas ya lista un examen así no recibe
  un segundo examen.
- Para los problemas que ya estaban en carpetas: `npm run atlas:sync-exams:test`
  (o `:prod`) muestra lo que crearía; agrega `-- --apply` para escribir. Una
  segunda vuelta no cambia nada. En local:
  `MONGO_EXAM_SYNC_URI=… npm run db:sync:exam-folders`.
- Reparación de carpetas creadas antes de la regla por contenido (2026-12):
  `npm run atlas:repair-exams:test` (o `:prod`) es una prueba que lista cada
  cambio; `-- --apply` escribe. Une una carpeta cuyo único contenido es una
  subcarpeta que la repite (`IGO 2020 › 2020`: los problemas y el examen suben,
  la subcarpeta vacía queda como rechazada, no se borra nada), pone a los
  problemas de examen de la comunidad el año de su carpeta, corrige los títulos
  («OMM · OMM 2026» → «OMM 2026») y reporta las carpetas con problemas y
  subcarpetas. Los problemas conservan su orden, sus títulos «Problema N» y el
  crédito «Propuesto por @usuario». Una segunda vuelta no cambia nada. En local:
  `MONGO_EXAM_REPAIR_URI=… npm run db:repair:exam-folders`
  (`server/src/lib/examRepair.js`).

### Sugerencias y reportes en problemas y lecciones

Cada página de problema y de lección tiene dos acciones para quien tiene sesión:

| Acción | Para qué sirve | Se guarda como | Va a |
| --- | --- | --- | --- |
| «Sugerir un cambio» | Una corrección de contenido: respuesta equivocada, errata, caso faltante. Un mensaje de 10 a 1000 caracteres | `Flag` (`POST /api/flags`) | Revisión |
| «Reportar» | Contenido inapropiado: spam, ofensivo, datos personales… Los mismos motivos que al reportar un comentario («otro» pide una nota) | `ContentReport` (`POST /api/reports/content`) | Moderación |

Una sugerencia abierta y un reporte abierto por persona y página. Todo `Flag` es
una sugerencia, incluidos los que se enviaron antes como «Reportar un error», así
que no hizo falta migración.

- **Sugerencias:** se listan con `GET /api/flags` y se cierran con
  `POST /api/flags/:id/status` (`resolved` se muestra como «Aplicada» y
  `dismissed` como «Descartada», con nota opcional). El script de revisión
  también sirve (`npm run review -- flags | resolve-flag | dismiss-flag`).
- **Reportes:** se listan con `GET /api/reports/content` y se cierran con
  `POST /api/reports/content/:id/status` (resuelto o descartado, con nota
  opcional). Los reportes de comentarios siguen en sus rutas (`/api/reports`).

### Soluciones propuestas, puntos y marcos

- **«Proponer una solución»** está debajo de la solución oficial de cada
  problema publicado. Con sesión iniciada se escribe una solución (20 a 20 000
  caracteres, con fórmulas `$…$` revisadas como en el enunciado y vista
  previa). Se guarda como `SolutionProposal` (`POST /api/solutions`): una en
  revisión por persona y problema; varias personas pueden proponer para el mismo.
- **Revisión:** Revisión › «Soluciones propuestas» (`GET /api/solutions/pending`,
  `POST /api/solutions/:id/approve | reject`, permiso `solutions:review`).
  Editores y admins pueden editar la solución con vista previa de KaTeX y recuperar
  el texto enviado con «Revertir a original». Al aprobar, se publica el texto revisado
  con el nombre de la persona autora y se conserva el original. Ambas decisiones
  quedan en «Cambios de editores» y generan un aviso en el sitio con enlace al
  problema y el mensaje opcional. Rechazar también requiere un motivo.
- **Publicada:** las soluciones aceptadas aparecen en «Soluciones de la
  comunidad» (cerrada hasta abrirla), cada una con «Solución de @usuario», su
  avatar y su marco (`GET /api/solutions/problem/:id`). La «Solución» oficial
  no cambia. La persona ve sus propuestas en Mi Espacio › Mis envíos y puede
  retirar una en revisión (`DELETE /api/solutions/:id`).
- **Editar una solución publicada (editores y admins):** «Editar» debajo de la
  solución abre el mismo editor con vista previa, «Revertir a original»,
  «Guardar» y «Cancelar» (`PUT /api/solutions/:id`, permiso
  `solutions:edit-any`, revisado en el servidor). El cambio se publica al
  momento, el crédito sigue siendo de la persona autora y la solución muestra
  «Editado el <fecha>». La persona autora recibe un aviso en el sitio
  (`solution-edited`); los demás admins reciben la entrada y el aviso de siempre
  en «Cambios de editores».
- **Editar una solución publicada (la persona autora):** «Editar mi solución»,
  en la solución y en Mi Espacio › Mis envíos (`POST /api/solutions/:id/edit`,
  solo la persona autora, revisado en el servidor). El texto público no cambia:
  la edición espera en Revisión › «Soluciones propuestas» con la etiqueta
  «Edición» y las diferencias palabra por palabra con lo publicado. Una edición
  en revisión por solución: si vuelve a editar, la reemplaza. Se aprueba con la
  misma acción que una solución nueva (`approve`, mismo id) y reemplaza el texto
  publicado en su lugar: se conservan id, comentarios, puntos y crédito, y la
  solución muestra «Editado el <fecha>» (la misma marca para ambos tipos de edición; el nombre del editor queda en «Cambios de editores»). Rechazar pide un motivo y deja lo publicado como
  estaba. La persona autora ve «En revisión» en la solución y «Edición en
  revisión» / «Edición rechazada» en Mis envíos. Si un editor cambia la solución
  mientras una edición espera, la edición se queda y se marca «Conflicto» en
  Revisión. Los datos nuevos son opcionales (`pendingEdit`, `editedBy`,
  `editedAt`, `editRejection` en `SolutionProposal`); las soluciones de antes no
  necesitan migración.
- **Eliminar una solución publicada:** «Eliminar» debajo de la solución
  (`DELETE /api/solutions/:id`). La persona autora puede eliminar la suya tras
  confirmar. Editores y admins pueden eliminar cualquiera (permiso
  `solutions:delete-any`, revisado en el servidor) y deben escribir un motivo:
  la persona autora lo recibe en un aviso del sitio (`solution-deleted`) y lo ve
  en Mis envíos («Eliminada»); la decisión queda en «Cambios de editores» y los
  admins reciben aviso cuando la toma un editor. La solución eliminada sale de la
  página, se va con ella cualquier edición en revisión y deja de contar para
  puntos y rankings. Se conserva en la base de datos con `status: 'deleted'`,
  `deletedBy`, `deletedAt` y `deleteReason`.
- **Puntos** (`server/src/lib/levels.js`): solo cuenta lo que el equipo aceptó,
  así nadie sube marcando «Resuelto» o comentando: problema aceptado +30,
  solución aceptada +25 (solo la primera por problema), sugerencia aplicada +10
  (solo la primera por página). `lib/badges.js` los
  recalcula y guarda `User.points` al leer un perfil o sus insignias, y justo
  después de una aprobación o una sugerencia aplicada.
- **Marcos:** Lápiz (0), Bronce (100), Plata (500), Oro (1000), Olímpico (2000),
  alrededor del avatar en todo el sitio (`src/lib/frames.js`, dibujo en
  `src/components/profile/FrameArt.jsx`). En «Editar perfil» cada quien elige un marco que ya
  desbloqueó (`PUT /api/profiles/me { frame }`, 403 si está bloqueado); sin
  elegir, o si ya no lo alcanza, se ve el mejor. Insignias muestra los puntos,
  el avance al siguiente marco y cómo ganar puntos. Hay insignias nuevas de
  «Soluciones aceptadas»: Primera solución (1), Solucionador (5) y Maestro de
  soluciones (20).

- **Avatares que se compran con puntos:** todos los dibujos cuestan puntos:
  los doce originales de 10 a 25, y luego Gato de traje 30, Gato pensando 40,
  Sabelotodo 50, Gato gamer 75 y Gatito que se siente león 100 (`AVATAR_PRICES`
  en `server/src/lib/profile.js`, `price` en `src/lib/avatars.js`). El único
  gratis es «π», el de las cuentas nuevas; quien tenía una figura ve «π».
  Quien ya tenía uno de los doce dibujos originales se lo queda gratis, aunque
  cambie de avatar (`freeAvatars`, no cuenta como gastado); los demás quedan
  bloqueados. Editores y admins pueden usar todos sin pagar.
  `POST /api/profiles/me/avatars/:id` compra uno si el saldo (puntos ganados
  menos gastados) alcanza; el perfil propio trae `unlockedAvatars` y
  `level.balance`. Gastar nunca baja el marco.

### Rankings

- **Página:** `/rankings` («Rankings» en la barra de arriba). Dos rankings:
  «Problemas» (problemas propuestos y publicados, por fecha de aprobación) y
  «Soluciones» (soluciones aceptadas, por fecha de revisión). «Esta semana» va
  en vivo, con cuenta regresiva. «Este mes» abarca los últimos 30 días, hoy
  incluido, así que no se vacía el día 1; no tiene cuenta regresiva ni premio. La
  semana va de lunes a domingo, y ambos usan la hora de la Ciudad de México. La
  dirección es `/rankings?periodo=semana|mes`; los enlaces viejos
  `?semana=actual|pasada` siguen abriendo.
  `GET /api/rankings?type=problems|solutions&period=week|month`
  (`server/src/lib/rankings.js`, se recalcula a lo más una vez por minuto).
- **Empates:** nunca se comparte lugar. Con la misma cantidad, el lugar más
  alto es para quien envió primero: aquel cuyo último problema o solución que
  cuenta se envió antes (llegó primero a esa cantidad). «Envió» es el momento
  en que lo mandó (`createdAt`), no cuando el equipo lo aprobó. Si eso también
  empata, gana quien envió antes su primer envío y luego el nombre de usuario.
  El mismo orden decide el podio y los premios que se guardan.
- **Quién aparece:** todas las personas con envíos aceptados. Los usuarios pueden
  ocultarse con «No aparecer en los rankings» en «Editar perfil»
  (`hideFromRankings`). Editores y admins aparecen salvo que un admin los excluya en
  «Usuarios» (`teamRankingIncluded`). La página muestra solo los tres lugares del podio. Cada persona lleva a su Mi Espacio y se puede seguir
  desde la página.
- **Premios:** al cerrar la semana, el top 3 de cada ranking recibe un aviso,
  sin puntos: el premio es el marco. Los lugares se guardan una sola vez en
  `WeeklyAward`, así cambios posteriores no los mueven. Durante la semana
  siguiente puede usar un marco de campeón (`User.championFrame`: oro, plata o
  bronce, según su mejor lugar), que elige en «Editar perfil». Las semanas se
  cierran la primera vez que algo pregunta después de que terminan
  (`closeFinishedWeeks`, marcadas en `WeeklyClose`); no hace falta una tarea
  programada.

### Revisión (editores y admins)

**En el sitio:** `/panel/revision` («Revisión» en «Panel del equipo»), para
editores y admins. Lista problemas nuevos, cambios a problemas publicados,
carpetas de examen propuestas y sugerencias, con un filtro: «Todo», «Problemas»
(problemas nuevos, cambios y sugerencias en problemas), «Teoría» (sugerencias en
lecciones) y «Carpetas». Abre «Revisar» para editar el enunciado y la solución
con vista previa de las fórmulas, conservar o quitar imágenes y ajustar la
clasificación y los datos del examen. «Revertir a original» restaura ambos
textos. Cada envío nuevo conserva su texto original. Al abrir la revisión,
el sitio guarda el texto disponible de los envíos pendientes más antiguos
que todavía carecen de esa copia.

«Guardar cambios» conserva la edición y el mensaje opcional en el envío
pendiente. «Aprobar» publica la versión revisada. «Rechazar» pide un motivo.
La persona que envió el problema recibe la decisión, el mensaje opcional y el
motivo del rechazo en el menú de su avatar. Las tarjetas y la página del
problema muestran «Propuesto por» con un enlace al perfil en Mi Espacio.

Las carpetas de examen propuestas se aprueban, renombran o rechazan. Cada sugerencia
muestra la página (con enlace), la persona, el mensaje y la fecha, un enlace a
«Editar problema» o «Editar lección», y «Aplicada» / «Descartar» con nota
opcional. La página llama a `/api/review` y `/api/flags`, que corren las mismas
funciones de `server/src/lib/review/service.js` que el script, siempre aplicadas
y con la persona que inició sesión como revisora.

**Historial y avisos:** cada decisión (aprobar, rechazar, renombrar una carpeta,
cerrar una sugerencia), en el sitio o con el script, queda en «Cambios de
editores» (`ContentRevision` con `kind: review`, `server/src/lib/activity.js`).
Si la toma un editor, cada admin recibe además un aviso que enlaza a ella.
Restaurar un problema borrado sigue siendo solo de admins.

**Desde una terminal:** `npm run review` (`server/src/scripts/review-submissions.js`)
usa las mismas funciones (más adelante podrán correr solas después de cada
envío). Con el archivo privado de Atlas, `npm run atlas:review:test -- <comando>`
y `npm run atlas:review:prod -- <comando>` lo corren sin escribir la dirección
(ver [DEVELOPMENT.md](DEVELOPMENT.md#scripts-de-atlas)):

```sh
npm run review -- list                                   # problemas y carpetas pendientes, reportes abiertos
npm run review -- show U-00001                           # detalle completo; en ediciones, qué cambia
npm run review -- approve U-00001 --as <editor o admin> --topics "Álgebra" [--tags "…"] [--folder "OMM › 2024" | --not-exam] [--number 3] [--title "…"] [--difficulty basico] [--attribution "…"]
npm run review -- reject U-00001 --as <editor o admin> --reason "Lo que debe corregir"
npm run review -- folders | approve-folder <id|ruta> | reject-folder <id|ruta> --reason "…" | rename-folder <id|ruta> --name "…"
npm run review -- flags | resolve-flag <id> [--note "…"] | dismiss-flag <id> [--note "…"]
npm run review -- deleted | restore U-00001
```

Los comandos que cambian algo son simulaciones por defecto (o con `--dry-run`) e
imprimen lo que cambiaría. `--apply` escribe y necesita
`REVIEW_DATABASE_CONFIRM` igual al nombre de la base. La base se toma solo de
`MONGO_REVIEW_URI`, que debe nombrarla; el script nunca la imprime. `--as` debe
ser una cuenta editor o admin en esa base. Aprobar un problema que está en una carpeta
pendiente también aprueba la carpeta. Un problema aprobado lleva el crédito
«Propuesto por @usuario» (después de la ruta del examen en los problemas de
examen); `--attribution` lo reemplaza. El autor recibe una notificación en el
sitio cuando su envío se aprueba o se rechaza.

### Migración

Se aplicó el 2026-11-21 a la base de prueba `teacherperi`
(`npm run atlas:migrate:test -- --apply`) y a la base del sitio `teacherperi_prod`
(`npm run atlas:migrate:prod -- --apply`); correrla otra vez no cambia nada.

`npm run db:migrate:roles-users` (simulación por defecto; `--apply` necesita
`MONGO_MIGRATION_TARGET_URI` y `MIGRATION_TARGET_CONFIRM`) reescribe los valores
de rol antiguos, crea «Exámenes» con las carpetas vacías «OMM», «OMM Estatal»,
«OMMEB», «Centroamericana», «Iberoamericana» e «IMO», y archiva los problemas de
los exámenes de práctica existentes en
«Exámenes › Prácticas TeacherPeri › <ronda>». Solo agrega y se puede correr
varias veces sin cambiar nada más.

### Imágenes en los problemas

- **Quién las agrega:** quien propone un problema (debajo del enunciado o dentro de la solución opcional), y editores
  y admins en `/panel/problemas/:id/editar` (debajo del enunciado o dentro de la
  solución). Hasta 4 por problema, cada una con una descripción obligatoria en
  español (texto alternativo, de 5 a 300 caracteres). Editores y admins las ven, con su
  descripción, en Revisión.
- **Fórmulas en la descripción:** la descripción acepta `$…$`. Nunca se muestra
  en la página. Quien escribe ve una vista previa con KaTeX debajo del campo, y
  Revisión la muestra renderizada junto a cada imagen. El atributo `alt` recibe
  texto simple sin `$` (`src/lib/mathAlt.js`: `\angle` → «ángulo», `^\circ` →
  «°», `\frac{a}{b}` → «a/b»; los demás comandos quedan con su nombre). Un `$`
  sin cerrar se rechaza igual que en el enunciado.
- **Subida:** `POST /api/images` con el archivo como cuerpo. PNG, JPG o WebP de
  hasta 5 MB, detectado por los bytes del archivo (SVG y cualquier otro formato se
  rechazan). El servidor la convierte a WebP, de máximo 1200 px de ancho y sin
  metadatos (sharp).
- **Dónde se guardan:** la colección `ProblemImage` en la misma base de MongoDB,
  nunca en el disco de Render. Un problema o una propuesta guarda
  `images: [{ image, alt, placement }]`. Una imagen subida que nadie usa se borra
  al día siguiente; una imagen que se quita de un borrador o que quita un editor
  se borra si nada más la usa. Cada persona puede tener como máximo 12 imágenes
  subidas sin usar.
- **Cómo se sirven:** `GET /api/images/:id`, pública, con
  `Cache-Control: max-age=31536000, immutable`. Una imagen nunca cambia:
  «Reemplazar» sube una nueva.
- **Espacio:** las figuras de geometría como las de las lecciones ocupan 10–15 KB
  cada una (12 KB en promedio, medido con las 9 figuras de `public/figuras`), así
  que un problema con una o dos figuras usa unos 12–25 KB. La peor imagen posible
  (ruido puro) ocupa unos 385 KB.
