import fotoConCath from '../../assets/equipo/con-elias.webp'
import fotoStella from '../../assets/equipo/stella.webp'
import fotoMicrosoft from '../../assets/equipo/elias-microsoft.webp'
import fotoMascara from '../../assets/equipo/elias-mascara.webp'

// Every word on Elías's portfolio page (EliasRecruiterPage.jsx), in Spanish and
// English side by side: t('Hola', 'Hello'). A plain string is the same in both
// languages (names, tools, codes). copyFor(lang) gives the page one language.
//
// What is written about Elías comes from his CVs (2024 and 2026). Personal
// details on them (phone, e-mail, address, grades) stay off the page. Both
// languages say the same facts: change them together.

const t = (es, en) => ({ es, en })

export const LANGS = ['es', 'en']

// ---------- Olympiads ----------

// One card each: the two big ones, then the rest behind «ver más». medals:
// [kind, text]. kind: 'gold' | 'silver' | 'bronze' (also used for 1.º, 2.º and
// 3.er lugar), 'mention', or 'team' (selected for a team). The tally counts
// every medal whose Spanish text starts with «Oro/Plata/Bronce nacional», so
// write national medals that way; the English page uses the same count.
const missions = [
  {
    title: 'OMM', full: t('Olimpiada Mexicana de Matemáticas', 'Mexican Mathematical Olympiad'),
    about: t('La olimpiada nacional de prepa, la más difícil del país.', 'Mexico’s national high school olympiad, the hardest in the country.'),
    medals: [
      ['silver', t('Plata nacional · 38.ª OMM (2024)', 'National silver · 38th OMM (2024)')],
      ['bronze', t('Bronce nacional · 37.ª OMM (2023)', 'National bronze · 37th OMM (2023)')],
      ['team', t('Seleccionado por Chiapas · 36.ª OMM (2022)', 'Chiapas state team · 36th OMM (2022)')],
      ['gold', t('Oro · Olimpiada Regional del Sureste (2024)', 'Gold · Southeast Regional Olympiad (2024)')],
      ['silver', t('Plata · Olimpiada Regional del Sureste (2023)', 'Silver · Southeast Regional Olympiad (2023)')],
      ['gold', t('Oro, plata y bronce estatales · Chiapas (2020–2024)', 'State gold, silver and bronze · Chiapas (2020–2024)')],
    ],
    extra: t('Además, di el discurso de la ceremonia de premiación.', 'I also gave the speech at the award ceremony.'),
  },
  {
    title: 'OMMEB', full: t('Olimpiada Mexicana de Matemáticas para Educación Básica', 'Mexican Mathematical Olympiad for Elementary and Middle School'),
    about: t('Aquí llegaron mis primeros nacionales.', 'The national olympiad for younger students, where I reached my first national finals.'),
    medals: [
      ['silver', t('Plata nacional · 5.ª OMMEB (2021)', 'National silver · 5th OMMEB (2021)')],
      ['bronze', t('Bronce nacional · 4.ª OMMEB (2020)', 'National bronze · 4th OMMEB (2020)')],
      ['bronze', t('Bronce nacional · 2.ª OMMEB (2018)', 'National bronze · 2nd OMMEB (2018)')],
      ['gold', t('Oro estatal · OMMEB en Chiapas (2017–2021)', 'State gold · OMMEB in Chiapas (2017–2021)')],
    ],
  },
]
const moreMissions = [
  {
    title: 'ONMAPS', full: t('Olimpiada Nacional de Matemáticas para Alumnos de Primaria y Secundaria', 'National Mathematics Olympiad for Elementary and Middle School Students'),
    medals: [
      ['silver', t('Plata nacional · XX ONMAPS (2021)', 'National silver · 20th ONMAPS (2021)')],
      ['silver', t('Plata nacional · XXI ONMAPS (2021)', 'National silver · 21st ONMAPS (2021)')],
      ['bronze', t('Bronce nacional · XXII ONMAPS (2022)', 'National bronze · 22nd ONMAPS (2022)')],
      ['gold', t('Oro y plata estatales · Chiapas (2021–2022)', 'State gold and silver · Chiapas (2021–2022)')],
    ],
  },
  {
    title: 'R³', full: t('Olimpiada Nacional de Matemáticas «Roberto Ramírez Ramírez»', '“Roberto Ramírez Ramírez” National Mathematics Olympiad'),
    medals: [
      ['bronze', t('Bronce nacional (2024–2025)', 'National bronze (2024–2025)')],
      ['gold', t('Oro estatal · Chiapas (2023–2024)', 'State gold · Chiapas (2023–2024)')],
      ['team', t('Seleccionado por Chiapas · 1.ª edición (2023)', 'Chiapas state team · 1st edition (2023)')],
    ],
  },
  {
    title: 'GAU55', full: t('Concurso Nacional de Matemáticas Carl Friedrich Gauss', 'Carl Friedrich Gauss National Mathematics Contest'),
    medals: [
      ['silver', t('Plata nacional · VII GAU55 (2024)', 'National silver · 7th GAU55 (2024)')],
      ['bronze', t('Bronce nacional · VI GAU55 (2023)', 'National bronze · 6th GAU55 (2023)')],
      ['silver', t('2.º lugar nacional · II GAU55 (2019)', '2nd place nationally · 2nd GAU55 (2019)')],
      ['bronze', t('3.er lugar nacional · III GAU55 (2020)', '3rd place nationally · 3rd GAU55 (2020)')],
      ['mention', t('Mención honorífica · IV GAU55 (2021)', 'Honorable mention · 4th GAU55 (2021)')],
    ],
  },
  {
    title: t('Otoño', 'Autumn'), full: t('Olimpiada de Otoño (CARMA)', 'Autumn Olympiad (CARMA)'),
    medals: [['mention', t('Mención honorífica nacional · IX edición (2019)', 'National honorable mention · 9th edition (2019)')]],
  },
  {
    title: t('Física', 'Physics'), full: t('Olimpiada Nacional de Física y Concurso Mexicano de Física', 'National Physics Olympiad and Mexican Physics Contest'),
    medals: [
      ['bronze', t('Bronce · Olimpiada Nacional de Física en Chiapas (2024)', 'Bronze · National Physics Olympiad in Chiapas (2024)')],
      ['team', t('Seleccionado por Chiapas · Concurso Mexicano de Física (2022)', 'Chiapas state team · Mexican Physics Contest (2022)')],
    ],
  },
]
const national = [...missions, ...moreMissions].flatMap((m) => m.medals).map(([, text]) => text.es).filter((text) => /^(Oro|Plata|Bronce) nacional/.test(text))
const count = (word) => String(national.filter((text) => text.startsWith(word)).length)

// ---------- The whole page ----------

const CONTENT = {
  meta: {
    title: t('Elías Perianza | TeacherPeri', 'Elías Perianza | Portfolio'),
    description: t(
      '¡Hola! Soy Elías, de Chiapas. Estudio Computación en la Universidad de Toronto, gané plata en la OMM y hago TeacherPeri con Catherine. Pásale a mi taller.',
      'Hi! I’m Elías, from Chiapas, Mexico. I study Computer Science at U of T, won silver at Mexico’s math olympiad and build TeacherPeri with Catherine.',
    ),
  },
  thousands: t(' ', ','),
  pill: { language: t('Idioma', 'Language') },

  hero: {
    hud: t('Arranque', 'Startup'),
    navLabel: t('Secciones', 'Sections'),
    nav: [['#misiones', t('Misiones', 'Missions')], ['#hangar', 'Hangar'], ['#carga', t('Proyectos', 'Projects')]],
    status: 'U of T Mississauga · CS',
    alias: t('pero aquí me dicen', 'but around here I’m'),
    text: t(
      'De Chiapas a Toronto. Estudio Computación, entreno para la olimpiada y construyo proyectos con Catherine.',
      'From Chiapas, Mexico, to Toronto. I study Computer Science, coach math olympiad students and build projects with Catherine.',
    ),
    projects: t('Ver proyectos', 'View projects'),
    tour: t('Iniciar recorrido', 'Start the tour'),
    stats: [
      [String(national.length), t('Medallas nacionales', 'National medals')],
      ['100+', t('Estudiantes entrenados', 'Students trained')],
      ['8+', t('Años compitiendo', 'Years competing')],
    ],
    periAlt: t('Peri, el pingüino de TeacherPeri, con su armadura roja y dorada', 'Peri, the TeacherPeri penguin, in a red and gold suit of armor'),
    reactor: t('Reactor π · 100%', 'π reactor · 100%'),
  },

  // What I'm up to right now, a strip under the hero.
  now: {
    hud: t('Estado', 'Status'),
    title: t('Estado actual', 'Current status'),
    items: [
      t('Estudiando Computación en Toronto', 'Studying Computer Science in Toronto'),
      t('Construyendo TeacherPeri con Catherine', 'Building TeacherPeri with Catherine'),
      t('Programando Stella, nuestro videojuego', 'Programming Stella, our video game'),
      t('Entrenando a la selección de Chiapas', 'Coaching the Chiapas state team'),
      t('Sobreviviendo a finales', 'Surviving finals'),
    ],
  },

  assembly: {
    hud: t('Ensamblaje', 'Assembly'),
    kicker: t('Protocolo Mk-π', 'Mk-π protocol'),
    title: t('Ensamblando a Peri', 'Assembling Peri'),
    text: t('Toda buena armadura empieza como un plano. Baja despacio y mira cómo se arma pieza por pieza.', 'Every good suit of armor starts as a blueprint. Scroll slowly and watch it come together piece by piece.'),
    armour: t('Armadura', 'Armor'),
    systemsLabel: t('Sistemas de la armadura', 'Armor systems'),
    // In the order the assembly reaches them (it is built from the feet up).
    // `at`: how much of the armour must be built for it to say OK.
    systems: [
      { name: t('Propulsores', 'Thrusters'), ok: t('en línea', 'online'), at: 0.12 },
      { name: t('Aletas', 'Flippers'), ok: t('listas para escribir demostraciones', 'ready to write proofs'), at: 0.4 },
      { name: t('Reactor π', 'π reactor'), ok: t('carga completa', 'fully charged'), at: 0.62 },
      { name: t('Casco', 'Helmet'), ok: t('modo concentración', 'focus mode'), at: 0.86 },
      { name: t('Modo olimpiada', 'Olympiad mode'), ok: t('desbloqueado', 'unlocked'), at: 0.96 },
    ],
    waiting: t('esperando…', 'waiting…'),
    alt: t('Peri con la armadura completa', 'Peri in the finished suit of armor'),
    ready: t('Armadura lista', 'Armor ready'),
  },

  file: {
    hud: t('Expediente', 'Profile'),
    kicker: t('Archivo 001 · acceso concedido', 'File 001 · access granted'),
    title: t('Expediente', 'Profile'),
    id: t('Identificación', 'Identification'),
    facts: [
      [t('Nombre', 'Name'), 'Elías Perianza Robles'],
      ['Alias', 'TeacherPeri'],
      [t('Origen', 'From'), t('Chiapas, México', 'Chiapas, Mexico')],
      ['Base', t('Mississauga, Canadá', 'Mississauga, Canada')],
      [t('Estudia', 'Studies'), t('Ciencias de la Computación · U of T Mississauga', 'Computer Science · U of T Mississauga')],
      [t('Idiomas', 'Languages'), t('Español, inglés y un poco de francés', 'Spanish, English and some French')],
      [t('Equipo', 'Team'), t('Con Catherine (TeacherCath)', 'With Catherine (TeacherCath)')],
    ],
    route: t('Ruta', 'Route'),
    distance: t('Distancia', 'Distance'),
    olympiads: [t('Olimpiadas', 'Olympiads'), t('desde 2016', 'since 2016')],
    incoming: t('Transmisión entrante', 'Incoming transmission'),
    bio: [
      t(
        '¡Hola! Soy Elías, de Chiapas. Hoy estudio Ciencias de la Computación en la Universidad de Toronto Mississauga, en Canadá. Entrar ahí fue el resultado de años de preparación, sobre todo en las olimpiadas, y no habría sido posible sin mis amigos, mis profesores y, sobre todo, mi familia.',
        'Hi! I’m Elías, from Chiapas, Mexico. I study Computer Science at the University of Toronto Mississauga, in Canada. Getting in took years of preparation, mostly through olympiads, and it wouldn’t have been possible without my friends, my teachers and, above all, my family.',
      ),
      t(
        'Empecé en las olimpiadas de matemáticas en primaria, con los campeonatos estatales de Chiapas en 2016, y llevo más de ocho años entre entrenamientos y competencias. En el camino pasé por la OMMEB, la ONMAPS, el GAU55 y la OMM, donde gané bronce en 2023 y plata en 2024, y di el discurso de la ceremonia de premiación.',
        'I started competing in math olympiads in elementary school, at the 2016 Chiapas state championships, and have spent more than eight years training and competing. Along the way I took part in OMMEB, ONMAPS, GAU55 and the OMM, Mexico’s national olympiad, where I won bronze in 2023 and silver in 2024 and gave the speech at the award ceremony.',
      ),
      t(
        'Me interesa combinar el pensamiento lógico con la creatividad para crear cosas nuevas, sobre todo en computación y emprendimiento.',
        'I like combining logical thinking with creativity to make new things, especially in computing and entrepreneurship.',
      ),
      t(
        'Desde 2023 también enseño. Entreno a estudiantes de Chiapas para la olimpiada y doy talleres a profes de matemáticas.',
        'I’ve also been teaching since 2023. I coach students from Chiapas for the olympiad and run workshops for math teachers.',
      ),
      t(
        'Junto con Catherine hago TeacherPeri, un lugar con los recursos que nos hubiera gustado tener cuando empezamos a prepararnos para las olimpiadas.',
        'Together with Catherine I make TeacherPeri, a place with the resources we wish we’d had when we started preparing for olympiads.',
      ),
    ],
    end: t('Fin del mensaje', 'End of message'),
    honoursTitle: t('Condecoraciones', 'Awards & honors'),
    // 'silver' marks the olympiad; 'gold', the awards and scholarships.
    honours: [
      ['silver', t('Plata nacional en la 38.ª OMM (2024) y discurso de la premiación', 'National silver at the 38th OMM (2024) and award ceremony speech')],
      ['gold', t('Reconocimiento René Descartes por el promedio más alto de la generación 2022–2025', 'René Descartes Award for the highest GPA in the class of 2022–2025')],
      ['gold', t('Reconocimiento Anáhuac a la Excelencia Académica (generación 2025)', 'Anáhuac Award for Academic Excellence (class of 2025)')],
      ['gold', t('Beca UNAM al Mérito Académico', 'UNAM Academic Merit Scholarship')],
      ['gold', 'President’s Scholar of Excellence · U of T'],
      ['gold', 'U of T International Scholar Award'],
      ['gold', t('Dean’s List Scholar · UTM (invierno 2026)', 'Dean’s List Scholar · UTM (Winter 2026)')],
      ['gold', 'UTM Entrance Award'],
    ],
  },

  missions: {
    hud: t('Misiones', 'Missions'),
    kicker: t('Olimpiadas', 'Olympiads'),
    title: t('Registro de misiones', 'Mission log'),
    text: t(
      'Desde 2016, con mi primer campeonato estatal en Chiapas, las olimpiadas fueron más de ocho años de entrenar, viajar a nacionales y pelearme con problemas. Estas son las principales.',
      'Since my first state championship in Chiapas in 2016, olympiads meant more than eight years of training, traveling to national finals and wrestling with problems. These are the main ones.',
    ),
    mission: t('Misión', 'Mission'),
    entry: t('registro', 'entry'),
    entries: t('registros', 'entries'),
    main: missions,
    others: moreMissions,
    more: t('Ver más misiones', 'See more missions'),
    less: t('Ver menos', 'See fewer'),
    tally: [
      [t('Medallas nacionales', 'National medals'), String(national.length)],
      [t('Platas', 'Silver'), count('Plata')],
      [t('Bronces', 'Bronze'), count('Bronce')],
      [t('Años compitiendo', 'Years competing'), '8+'],
    ],
  },

  hangar: {
    hud: 'Hangar',
    kicker: 'Hangar 02',
    title: t('El Peri-Jet', 'The Peri-Jet'),
    text: t('Modelo armable de 1 024 piezas. Sigue bajando y verás cómo se arma solo y despega.', 'A 1,024-piece building set. Keep scrolling and watch it build itself and take off.'),
    pieces: t('Piezas', 'Pieces'),
    door: t('Compuerta', 'Door'),
    closed: t('cerrada', 'closed'),
    open: t('abierta', 'open'),
    state: t('Estado', 'Status'),
    building: t('ensamblando…', 'assembling…'),
    ready: t('listo para despegar', 'ready for takeoff'),
    takeoff: t('¡despegue! ✓', 'takeoff! ✓'),
    alt: t('El Peri-Jet, un avión rojo y dorado armado con bloques', 'The Peri-Jet, a red and gold plane made of building bricks'),
  },

  aboard: t('A bordo del Peri-Jet', 'Aboard the Peri-Jet'),

  // The flight from Chiapas to Toronto: the two airports (Tuxtla Gutiérrez and
  // Toronto Pearson, which is in Mississauga) and the great-circle distance
  // between them.
  route: {
    from: { code: 'TGZ', city: 'Tuxtla Gutiérrez, Chiapas', coord: t('16.56° N · 93.02° O', '16.56° N · 93.02° W') },
    to: { code: 'YYZ', city: 'Toronto, Ontario', coord: t('43.68° N · 79.62° O', '43.68° N · 79.62° W') },
    km: 3269,
  },
  flight: {
    hud: t('Puente de mando', 'Bridge'),
    kicker: t('Sala 01 · Puente de mando', 'Room 01 · Bridge'),
    title: t('Bitácora de vuelo', 'Flight log'),
    // {km} is replaced by the distance
    text: t('De Chiapas a Toronto hay {km} km en línea recta. Baja y acompaña a Peri.', 'It’s {km} km from Chiapas to Toronto in a straight line. Scroll down and fly with Peri.'),
    mapLabel: t('Ruta de vuelo de Tuxtla Gutiérrez, Chiapas, a Toronto, Ontario, {km} km', 'Flight route from Tuxtla Gutiérrez, Chiapas, to Toronto, Ontario, {km} km'),
    route: t('Ruta', 'Route'),
    distance: t('Distancia', 'Distance'),
    state: t('Estado', 'Status'),
    waiting: t('listo para despegar', 'ready for takeoff'),
    flying: t('en vuelo', 'in flight'),
    landed: t('aterrizado ✓', 'landed ✓'),
  },
  pass: {
    label: t('Pase de abordar de Chiapas a Toronto', 'Boarding pass from Chiapas to Toronto'),
    title: t('Pase de abordar', 'Boarding pass'),
    flight: t('Peri-Jet · vuelo PE-2025', 'Peri-Jet · flight PE-2025'),
    from: t('Origen', 'From'),
    to: t('Destino', 'To'),
    itinerary: t('Itinerario', 'Itinerary'),
    distance: t('Distancia', 'Distance'),
    stub: [[t('Pasajero', 'Passenger'), 'Elías Perianza Robles'], ['Alias', 'TeacherPeri']],
    travelClass: [t('Clase', 'Class'), t('Computación', 'Computer Science')],
    // School and jobs, oldest first.
    log: [
      {
        when: '2022 – 2025', place: 'Chiapas', where: 'Universidad de Ciencia y Tecnología Descartes',
        what: t(
          'La prepa. Terminé con promedio de 10, el más alto de mi generación, y me llevé el Reconocimiento René Descartes, el Reconocimiento Anáhuac a la Excelencia Académica y la beca UNAM al Mérito Académico.',
          'High school. I graduated with a 10/10 average, the highest in my class, and received the René Descartes Award, the Anáhuac Award for Academic Excellence and the UNAM Academic Merit Scholarship.',
        ),
      },
      {
        when: t('Sept. 2025 – 2030', 'Sept 2025 – 2030'), place: 'Mississauga', where: 'University of Toronto Mississauga',
        what: t(
          'Ciencias de la Computación (Specialist), con minor en Negocios, Ciencia y Emprendimiento. En el programa Co-op de prácticas desde agosto de 2026.',
          'Computer Science (Specialist), with a minor in Business, Science and Entrepreneurship. In the Co-op internship program since August 2026.',
        ),
      },
      {
        when: t('Jun. – ago. 2026', 'Jun – Aug 2026'), place: 'Oakville', where: 'Appleby College',
        what: t(
          'Staff del programa internacional de verano. Me encargaba de la seguridad, las actividades y las excursiones durante ocho semanas.',
          'Staff member in the international summer program. I looked after safety, activities and field trips for eight weeks.',
        ),
      },
      {
        when: t('Ago. 2026 – hoy', 'Aug 2026 – present'), place: 'Mississauga', where: t('Residencias de UTM', 'UTM residences'),
        what: t(
          'Facilitador de comunidad. Organizo sesiones académicas y de repaso para exámenes en una residencia de primer año.',
          'Community facilitator. I organize academic sessions and exam reviews in a first-year residence.',
        ),
      },
    ],
  },

  training: {
    hud: t('Sala de entrenamiento', 'Training room'),
    kicker: t('Sala 02 · Enseñar', 'Room 02 · Teaching'),
    title: t('Centro de entrenamiento', 'Training center'),
    text: t('Después de tantos años compitiendo, ahora me toca estar del otro lado y preparar a quienes vienen detrás.', 'After so many years competing, it’s my turn to be on the other side and prepare the students who come next.'),
    diagram: t(
      'Holograma de un triángulo con su circuncírculo, sus tres bisectrices que se cortan en el incentro I, y su incírculo',
      'Hologram of a triangle with its circumcircle, its three angle bisectors meeting at the incenter I, and its incircle',
    ),
    squadTitle: t('Escuadrón Chiapas', 'Chiapas squad'),
    // Each number is drawn as that many little penguins (n). color: a key of C.
    squads: [
      { n: 100, big: '100+', label: t('estudiantes entrenados, de 3.º de primaria a prepa', 'students trained, from 3rd grade to high school'), color: 'cyan' },
      { n: 30, big: '30+', label: t('profes en mis talleres', 'teachers in my workshops'), color: 'gold' },
      { n: 5, big: '5+', label: t('doctores con quienes diseñé materiales', 'PhDs I designed materials with'), color: 'ice' },
      { n: 2, big: '2', label: t('alumnos que llevé a clasificar a la EMIC', 'students I coached to qualify for the EMIC'), color: 'coral' },
    ],
    badges: t('Insignias', 'Badges'),
    // icon: 'compass' | 'mic' | 'board' | 'globe'.
    roles: [
      {
        icon: 'compass', when: t('2023 – hoy', '2023 – present'), title: t('Entrenador de olimpiada', 'Olympiad coach'),
        where: t('Selección de Chiapas de la OMM e instituciones aliadas', 'Chiapas state team for the OMM and partner institutions'),
        text: t('Preparo a estudiantes para las selecciones estatales y diseño materiales junto con profesores con doctorado.', 'I prepare students for the state team selections and design materials with professors who hold PhDs.'),
      },
      {
        icon: 'mic', when: '2023', title: t('Ponente invitado', 'Guest speaker'),
        where: t('XIV Congreso Estatal de la Enseñanza de las Matemáticas', '14th State Congress on Mathematics Teaching'),
        text: t('Di un taller de matemáticas por invitación de la Secretaría de Educación de Chiapas y la Asociación Nacional de Profesores de Matemáticas.', 'I gave a math workshop at the invitation of the Chiapas Ministry of Education and Mexico’s National Association of Mathematics Teachers.'),
      },
      {
        icon: 'board', when: '2024', title: t('Profesor invitado', 'Guest instructor'),
        where: t('XXVIII OEMAPS y II OEMMS', '28th OEMAPS and 2nd OEMMS'),
        text: t('Di los talleres de introducción a la olimpiada para profes de matemáticas.', 'I taught the introduction-to-olympiad workshops for math teachers.'),
      },
      {
        icon: 'globe', when: t('Voluntariado', 'Volunteering'), title: t('Embajador', 'Ambassador'), where: 'University of Wisconsin–Madison',
        text: t('Represento sus programas preuniversitarios.', 'I represent its pre-college programs.'),
      },
    ],
  },

  cargo: {
    hud: t('Bodega de carga', 'Cargo hold'),
    kicker: t('Sala 03 · Proyectos', 'Room 03 · Projects'),
    title: t('Bodega de carga', 'Cargo hold'),
    text: t('Lo que llevo a bordo.', 'What I carry on board.'),
    // A project without a picture shows `visual` instead: 'bars' (a small chart
    // of `bars`) or 'flow' (the steps in `flow`). link: null while its code is
    // not public, which shows no button. stack: 4 at most.
    projects: [
      {
        bay: t('Bahía 01', 'Bay 01'), name: 'TeacherPeri', tag: t('con Catherine', 'with Catherine'),
        what: t(
          'Una plataforma gratuita para aprender matemáticas y prepararse para las olimpiadas, con teoría, problemas, exámenes de práctica y rutas de estudio que guardan tu progreso.',
          'A free platform for learning math and preparing for olympiads, with theory, problems, practice exams and study paths that save your progress.',
        ),
        stack: ['React 19', 'Express 5', 'MongoDB', 'Playwright'],
        link: { label: t('Ver plataforma', 'View platform'), href: '/', primary: true },
        image: { src: '/og-image.png', alt: t('Vista previa de TeacherPeri con Peri y Cath', 'Preview of TeacherPeri with Peri and Cath') },
      },
      {
        bay: t('Bahía 02', 'Bay 02'), name: 'Stella', tag: t('en desarrollo con Catherine', 'in development with Catherine'),
        what: t(
          'Un videojuego de aventura en pixel art donde acompañas a una pequeña nutria espacial en un viaje lleno de acertijos y desafíos, para que niñas y niños aprendan a resolver problemas jugando.',
          'A pixel-art adventure game where you join a little space otter on a journey full of puzzles and challenges, so children learn problem solving through play.',
        ),
        stack: ['Unity', 'C#', 'Python'],
        link: { label: 'GitHub', href: 'https://github.com/Perianza18/Stella' },
        image: { src: fotoStella, alt: t('Portada de Stella, la búsqueda de la piedra perfecta', 'Cover of Stella, the search for the perfect stone') },
      },
      {
        bay: t('Bahía 03', 'Bay 03'), name: t('Clasificador de problemas', 'Problem classifier'), tag: t('IA para olimpiadas', 'AI for olympiads'),
        what: t(
          'Un modelo que lee un problema de olimpiada y adivina su tema. Lo entrené desde cero con 4 459 problemas y acierta el 88.3% de las veces, más que unas reglas por palabras clave y que un modelo de lenguaje pequeño.',
          'A model that reads an olympiad problem and predicts its topic. I trained it from scratch on 4,459 problems and it is right 88.3% of the time, more than keyword rules and a small language model.',
        ),
        stack: ['Python', 'PyTorch', 'Hugging Face'],
        link: null,
        visual: 'bars',
        caption: t('Aciertos al adivinar el tema', 'Accuracy at predicting the topic'),
        bars: [[t('Mi modelo', 'My model'), 88.3], [t('Palabras clave', 'Keywords'), 72.4], [t('LLM pequeño', 'Small LLM'), 26.3]],
      },
      {
        bay: t('Bahía 04', 'Bay 04'), name: t('Agente de contacto', 'Outreach agent'), tag: t('automatización con IA', 'AI automation'),
        what: t(
          'Un agente con un modelo de lenguaje que investiga a quién escribirle y redacta correos en español e inglés usando Gmail y Drive. Una persona revisa cada paso antes de enviar nada.',
          'A language-model agent that researches who to contact and drafts emails in Spanish and English using Gmail and Drive. A person reviews every step before anything is sent.',
        ),
        stack: ['JavaScript', 'Apps Script', 'MCP'],
        link: null,
        visual: 'flow',
        caption: t('Una persona aprueba cada paso · 80+ registros · 14 estados', 'A person approves every step · 80+ records · 14 states'),
        flow: [t('Investigar', 'Research'), t('Redactar', 'Draft'), t('Revisar', 'Review'), t('Enviar', 'Send')],
      },
    ],
  },

  engine: {
    hud: t('Sala de máquinas', 'Engine room'),
    kicker: t('Sala 04 · Tecnologías', 'Room 04 · Technologies'),
    title: t('Sala de máquinas', 'Engine room'),
    text: t('Aquí están los lenguajes y herramientas con los que construyo, lo que hace funcionar la nave.', 'The languages and tools I build with, and what keeps the ship running.'),
    reactor: t('Reactor Mk-π', 'Mk-π reactor'),
    stable: t('estable', 'stable'),
    // The tools on the CV, as the modules that keep the reactor running.
    modules: [
      { name: t('Lenguajes', 'Languages'), items: ['Python', 'JavaScript', 'Java', 'C#', 'HTML/CSS', 'LaTeX'] },
      { name: 'Frameworks', items: ['React', 'React Router', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Mongoose', 'PyTorch', 'KaTeX'] },
      { name: t('Pruebas y despliegue', 'Testing & deployment'), items: ['Vitest', 'Playwright', 'GitHub Actions', 'Git', 'GitHub', 'Vercel', 'Render', 'MongoDB Atlas', 'ESLint', 'npm', 'Unix/Linux'] },
    ],
    manual: t('Manual de operación', 'Operating manual'),
    concepts: [
      t('Estructuras de datos y algoritmos', 'Data structures and algorithms'),
      t('Diseño orientado a objetos', 'Object-oriented design'),
      t('APIs REST', 'REST APIs'),
      t('Autenticación con JWT', 'JWT authentication'),
      t('Roles y permisos', 'Roles and permissions'),
      t('Pruebas automáticas', 'Automated testing'),
      'CI/CD',
      'Agile/Scrum',
      t('Agentes con LLM (MCP)', 'LLM agents (MCP)'),
    ],
  },

  album: {
    hud: t('Archivos', 'Archive'),
    kicker: t('Registro visual', 'Visual record'),
    title: t('Archivos', 'Archive'),
    // pos: which part of the photo stays in the frame (the selfie is square and
    // Catherine is at its left edge, so it keeps the left side)
    photos: [
      { src: fotoConCath, pos: 'left center', alt: t('Selfie de Elías con Catherine en la OMM 2024, los dos con playeras de «homotecia positiva»', 'Selfie of Elías with Catherine at the 2024 OMM, both wearing “homotecia positiva” (positive homothety) T-shirts'), caption: t('TeacherPeri y TeacherCath · OMM 2024', 'TeacherPeri and TeacherCath · OMM 2024') },
      { src: fotoMicrosoft, pos: 'center 40%', alt: t('Elías de traje, sonriendo frente al logo de Microsoft en una oficina', 'Elías in a suit, smiling in front of the Microsoft logo in an office'), caption: t('En las oficinas de Microsoft', 'At the Microsoft offices') },
      { src: fotoMascara, pos: 'center 35%', alt: t('Elías con una máscara roja de Spider-Man y una sudadera de la Universidad de Toronto', 'Elías in a red Spider-Man mask and a University of Toronto hoodie'), caption: t('Identidad secreta · Toronto', 'Secret identity · Toronto') },
    ],
  },

  sky: {
    hud: t('Transmisión', 'Transmission'),
    kicker: t('Fin de la transmisión', 'End of transmission'),
    title: [t('Nos vemos', 'See you'), t('allá arriba', 'up there')],
    text: t('¿Te preparas para la olimpiada? Entrena gratis con nosotros en TeacherPeri, con teoría, problemas y rutas de estudio.', 'Preparing for the olympiad? Train with us for free on TeacherPeri, with theory, problems and study paths.'),
    linksLabel: t('Enlaces', 'Links'),
    links: [
      { label: t('Entrar a TeacherPeri', 'Go to TeacherPeri'), to: '/', primary: true },
      { label: t('Visitar a TeacherCath', 'Visit TeacherCath'), to: '/equipo/catherine' },
      { label: t('Equipo', 'Team'), to: '/equipo' },
      { label: 'GitHub', href: 'https://github.com/Perianza18' },
    ],
  },
  backToTop: t('Volver arriba', 'Back to top'),

  // The lines of light between sections: «transfiriendo a…».
  transfer: {
    to: t('transfiriendo a', 'transferring to'),
    now: t('estado actual', 'current status'),
    assembly: t('ensamblaje', 'assembly'),
    file: t('expediente', 'profile'),
    missions: t('misiones', 'missions'),
    hangar: 'hangar',
    ship: t('la nave', 'the ship'),
    album: t('archivos', 'archive'),
  },
}

function pick(value, lang) {
  if (Array.isArray(value)) return value.map((v) => pick(v, lang))
  if (value === null || typeof value !== 'object') return value
  if ('es' in value && 'en' in value) return value[lang]
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, lang)]))
}

const COPY = Object.fromEntries(LANGS.map((lang) => [lang, pick(CONTENT, lang)]))

export const copyFor = (lang) => COPY[lang]
