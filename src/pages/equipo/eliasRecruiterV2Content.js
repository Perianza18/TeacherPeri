import fotoConCath from '../../assets/equipo/con-elias.webp'
import fotoStella from '../../assets/equipo/stella.webp'
import fotoMicrosoft from '../../assets/equipo/elias-microsoft.webp'
import fotoMascara from '../../assets/equipo/elias-mascara.webp'

// Every word on Elías's portfolio page, version 2 (EliasRecruiterV2Page.jsx), in Spanish and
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
    about: t('La olimpiada nacional de preparatoria.', 'Mexico’s national high school olympiad.'),
    medals: [
      ['silver', t('Plata nacional · 38.ª OMM (2024)', 'National silver · 38th OMM (2024)')],
      ['bronze', t('Bronce nacional · 37.ª OMM (2023)', 'National bronze · 37th OMM (2023)')],
      ['team', t('Seleccionado por Chiapas · 36.ª OMM (2022)', 'Chiapas state team · 36th OMM (2022)')],
      ['gold', t('Oro · Olimpiada Regional del Sureste (2024)', 'Gold · Southeast Regional Olympiad (2024)')],
      ['silver', t('Plata · Olimpiada Regional del Sureste (2023)', 'Silver · Southeast Regional Olympiad (2023)')],
      ['gold', t('Oro, plata y bronce estatales · Chiapas (2020–2024)', 'State gold, silver and bronze · Chiapas (2020–2024)')],
    ],
    extra: t('Di el discurso de la ceremonia de premiación.', 'I gave the speech at the award ceremony.'),
  },
  {
    title: 'OMMEB', full: t('Olimpiada Mexicana de Matemáticas para Educación Básica', 'Mexican Mathematical Olympiad for Elementary and Middle School'),
    about: t('La olimpiada nacional de primaria y secundaria.', 'Mexico’s national olympiad for elementary and middle school.'),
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
//
// How to write here: say the fact and stop. No subtitle that repeats the title,
// no instructions about scrolling, no jokes to fill space.

const CONTENT = {
  meta: {
    title: t('Elías Perianza | TeacherPeri', 'Elías Perianza | Portfolio'),
    description: t(
      'Elías Perianza, estudiante de Ciencias de la Computación en la Universidad de Toronto. Proyectos, experiencia y olimpiadas de matemáticas.',
      'Elías Perianza, Computer Science student at the University of Toronto. Projects, experience and math olympiads.',
    ),
  },
  thousands: t(' ', ','),
  pill: { language: t('Idioma', 'Language') },

  hero: {
    hud: t('Inicio', 'Home'),
    navLabel: t('Secciones', 'Sections'),
    nav: [['#misiones', t('Olimpiadas', 'Olympiads')], ['#bitacora', t('Experiencia', 'Experience')], ['#carga', t('Proyectos', 'Projects')]],
    lead: t('Estudio Ciencias de la Computación en la Universidad de Toronto.', 'I study Computer Science at the University of Toronto.'),
    text: t(
      'Soy de Chiapas, México. Desarrollo software, entreno a estudiantes para la olimpiada de matemáticas y hago TeacherPeri con Catherine.',
      'I’m from Chiapas, Mexico. I build software, coach math olympiad students and make TeacherPeri with Catherine.',
    ),
    projects: t('Ver proyectos', 'View projects'),
    experience: t('Ver experiencia', 'View experience'),
    stats: [
      [String(national.length), t('medallas nacionales', 'national medals')],
      ['100+', t('estudiantes entrenados', 'students coached')],
      ['8+', t('años en olimpiadas', 'years in olympiads')],
    ],
    periAlt: t('Peri, el pingüino de TeacherPeri, con su armadura roja y dorada', 'Peri, the TeacherPeri penguin, in a red and gold suit of armor'),
  },

  assembly: {
    hud: t('Ensamblaje', 'Assembly'),
    kicker: t('Protocolo Mk-π', 'Mk-π protocol'),
    title: t('Ensamblando a Peri', 'Assembling Peri'),
    armour: t('Armadura', 'Armor'),
    systemsLabel: t('Sistemas de la armadura', 'Armor systems'),
    // In the order the assembly reaches them (it is built from the feet up).
    // `at`: how much of the armour must be built for it to say OK.
    systems: [
      { name: t('Propulsores', 'Thrusters'), at: 0.12 },
      { name: t('Aletas', 'Flippers'), at: 0.4 },
      { name: t('Reactor π', 'π reactor'), at: 0.62 },
      { name: t('Casco', 'Helmet'), at: 0.86 },
      { name: t('Modo olimpiada', 'Olympiad mode'), at: 0.96 },
    ],
    waiting: t('esperando…', 'waiting…'),
    ok: t('listo', 'ready'),
    alt: t('Peri con la armadura completa', 'Peri in the finished suit of armor'),
  },

  file: {
    hud: t('Expediente', 'Profile'),
    kicker: t('Sobre mí', 'About me'),
    title: t('Expediente', 'Profile'),
    name: 'Elías Perianza Robles',
    facts: [
      ['Alias', 'TeacherPeri'],
      [t('Origen', 'From'), t('Chiapas, México', 'Chiapas, Mexico')],
      [t('Vive en', 'Lives in'), t('Mississauga, Canadá', 'Mississauga, Canada')],
      [t('Estudia', 'Studies'), t('Ciencias de la Computación', 'Computer Science')],
      [t('Idiomas', 'Languages'), t('Español, inglés y un poco de francés', 'Spanish, English and some French')],
    ],
    bio: [
      t(
        'Empecé a competir en olimpiadas de matemáticas en 2016, cuando estaba en la primaria. Ocho años después gané plata en la OMM, la olimpiada nacional.',
        'I started competing in math olympiads in 2016, when I was in elementary school. Eight years later I won silver at the OMM, Mexico’s national olympiad.',
      ),
      t(
        'Desde 2023 también enseño. Entreno a estudiantes de Chiapas para la olimpiada y doy talleres a profesores de matemáticas.',
        'I have also been teaching since 2023. I coach students from Chiapas for the olympiad and give workshops to math teachers.',
      ),
      t(
        'Con Catherine hago TeacherPeri, que reúne los recursos que nos hubiera gustado tener cuando empezamos a prepararnos.',
        'Catherine and I make TeacherPeri, which brings together the resources we wish we’d had when we started preparing.',
      ),
      t(
        'Llegué a la Universidad de Toronto gracias al apoyo de mi familia, mis profesores y mis amigos. Me interesan la computación y el emprendimiento.',
        'I made it to the University of Toronto thanks to the support of my family, my teachers and my friends. I’m interested in computing and entrepreneurship.',
      ),
    ],
    honoursTitle: t('Reconocimientos', 'Awards'),
    // 'silver' marks the olympiad; 'gold', the awards and scholarships.
    honours: [
      ['silver', t('Plata nacional en la 38.ª OMM (2024)', 'National silver at the 38th OMM (2024)')],
      ['gold', t('Reconocimiento René Descartes al promedio más alto de la generación 2022–2025', 'René Descartes Award for the highest GPA in the class of 2022–2025')],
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
      `${national.length} medallas nacionales: ${count('Plata')} de plata y ${count('Bronce')} de bronce.`,
      `${national.length} national medals: ${count('Plata')} silver and ${count('Bronce')} bronze.`,
    ),
    main: missions,
    others: moreMissions,
    more: t('Ver las demás olimpiadas', 'See the other olympiads'),
    less: t('Ver menos', 'See fewer'),
  },

  hangar: {
    hud: 'Hangar',
    kicker: 'Hangar',
    title: t('El Peri-Jet', 'The Peri-Jet'),
    pieces: t('Piezas', 'Pieces'),
    alt: t('El Peri-Jet, un avión rojo y dorado armado con bloques', 'The Peri-Jet, a red and gold plane made of building bricks'),
  },

  // The flight from Chiapas to Toronto: the two airports (Tuxtla Gutiérrez and
  // Toronto Pearson, which is in Mississauga) and the great-circle distance
  // between them.
  route: {
    from: { code: 'TGZ', city: 'Tuxtla Gutiérrez, Chiapas', coord: t('16.56° N · 93.02° O', '16.56° N · 93.02° W') },
    to: { code: 'YYZ', city: 'Toronto, Ontario', coord: t('43.68° N · 79.62° O', '43.68° N · 79.62° W') },
    km: 3269,
  },
  flight: {
    hud: t('Bitácora', 'Flight log'),
    kicker: t('Estudios y trabajo', 'Education and work'),
    title: t('Bitácora de vuelo', 'Flight log'),
    // {km} is replaced by the distance
    mapLabel: t('Ruta de vuelo de Tuxtla Gutiérrez, Chiapas, a Toronto, Ontario, {km} km', 'Flight route from Tuxtla Gutiérrez, Chiapas, to Toronto, Ontario, {km} km'),
  },
  pass: {
    label: t('Pase de abordar de Chiapas a Toronto', 'Boarding pass from Chiapas to Toronto'),
    title: t('Pase de abordar', 'Boarding pass'),
    from: t('Origen', 'From'),
    to: t('Destino', 'To'),
    stub: [[t('Pasajero', 'Passenger'), 'Elías Perianza Robles'], [t('Clase', 'Class'), t('Computación', 'Computer Science')]],
    // School and jobs, oldest first.
    log: [
      {
        when: '2022 – 2025', place: 'Chiapas', where: 'Universidad de Ciencia y Tecnología Descartes',
        what: t('Preparatoria. Promedio final de 10, el más alto de mi generación.', 'High school. Final average of 10/10, the highest in my class.'),
      },
      {
        when: t('Sept. 2025 – 2030', 'Sept 2025 – 2030'), place: 'Mississauga', where: 'University of Toronto Mississauga',
        what: t(
          'Ciencias de la Computación (Specialist), con minor en Negocios, Ciencia y Emprendimiento. En el programa Co-op desde agosto de 2026.',
          'Computer Science (Specialist), with a minor in Business, Science and Entrepreneurship. In the Co-op program since August 2026.',
        ),
      },
      {
        when: t('Jun. – ago. 2026', 'Jun – Aug 2026'), place: 'Oakville', where: 'Appleby College',
        what: t(
          'Staff del programa internacional de verano. Durante ocho semanas estuve a cargo de la seguridad, las actividades y las excursiones.',
          'Staff member in the international summer program. For eight weeks I looked after safety, activities and field trips.',
        ),
      },
      {
        when: t('Ago. 2026 – hoy', 'Aug 2026 – present'), place: 'Mississauga', where: t('Residencias de UTM', 'UTM residences'),
        what: t(
          'Facilitador de comunidad en una residencia de primer año. Organizo sesiones académicas y repasos para exámenes.',
          'Community facilitator in a first-year residence. I organize academic sessions and exam reviews.',
        ),
      },
    ],
  },

  training: {
    hud: t('Entrenamiento', 'Training'),
    kicker: t('Enseñanza', 'Teaching'),
    title: t('Centro de entrenamiento', 'Training center'),
    diagram: t(
      'Holograma de un triángulo con su circuncírculo, sus tres bisectrices que se cortan en el incentro I, y su incírculo',
      'Hologram of a triangle with its circumcircle, its three angle bisectors meeting at the incenter I, and its incircle',
    ),
    // Each number is drawn as that many little penguins (n). color: a key of C.
    squads: [
      { n: 100, big: '100+', label: t('estudiantes entrenados, de tercero de primaria a preparatoria', 'students coached, from third grade to high school'), color: 'cyan' },
      { n: 30, big: '30+', label: t('profesores en mis talleres', 'teachers in my workshops'), color: 'gold' },
      { n: 5, big: '5+', label: t('doctores con quienes diseñé materiales', 'PhDs I designed materials with'), color: 'ice' },
      { n: 2, big: '2', label: t('alumnos míos clasificados a la EMIC', 'of my students qualified for the EMIC'), color: 'coral' },
    ],
    // icon: 'compass' | 'mic' | 'board' | 'globe'.
    roles: [
      {
        icon: 'compass', when: t('2023 – hoy', '2023 – present'), title: t('Entrenador de olimpiada', 'Olympiad coach'),
        where: t('Selección de Chiapas de la OMM e instituciones aliadas', 'Chiapas state team for the OMM and partner institutions'),
        text: t('Preparo a estudiantes para las selecciones estatales y diseño materiales con profesores con doctorado.', 'I prepare students for the state team selections and design materials with professors who hold PhDs.'),
      },
      {
        icon: 'mic', when: '2023', title: t('Ponente invitado', 'Guest speaker'),
        where: t('XIV Congreso Estatal de la Enseñanza de las Matemáticas', '14th State Congress on Mathematics Teaching'),
        text: t('Di un taller por invitación de la Secretaría de Educación de Chiapas y la Asociación Nacional de Profesores de Matemáticas.', 'I gave a workshop at the invitation of the Chiapas Ministry of Education and Mexico’s National Association of Mathematics Teachers.'),
      },
      {
        icon: 'board', when: '2024', title: t('Profesor invitado', 'Guest instructor'),
        where: t('XXVIII OEMAPS y II OEMMS', '28th OEMAPS and 2nd OEMMS'),
        text: t('Di los talleres de introducción a la olimpiada para profesores de matemáticas.', 'I taught the introduction-to-olympiad workshops for math teachers.'),
      },
      {
        icon: 'globe', when: t('Voluntariado', 'Volunteering'), title: t('Embajador', 'Ambassador'), where: 'University of Wisconsin–Madison',
        text: t('Represento a sus programas preuniversitarios.', 'I represent its pre-college programs.'),
      },
    ],
  },

  cargo: {
    hud: t('Bodega de carga', 'Cargo hold'),
    kicker: t('Proyectos', 'Projects'),
    title: t('Bodega de carga', 'Cargo hold'),
    // A project without a picture shows `visual` instead: 'bars' (a small chart
    // of `bars`) or 'flow' (the steps in `flow`). link: null while its code is
    // not public, which shows no button. stack: 4 at most.
    projects: [
      {
        name: 'TeacherPeri', tag: t('Con Catherine', 'With Catherine'),
        what: t(
          'Plataforma gratuita para prepararse para las olimpiadas de matemáticas. Tiene teoría, problemas, exámenes de práctica y rutas de estudio que guardan tu progreso.',
          'A free platform for math olympiad preparation. It has theory, problems, practice exams and study paths that save your progress.',
        ),
        stack: ['React 19', 'Express 5', 'MongoDB', 'Playwright'],
        link: { label: t('Ver plataforma', 'View platform'), href: '/', primary: true },
        image: { src: '/og-image.png', alt: t('Vista previa de TeacherPeri con Peri y Cath', 'Preview of TeacherPeri with Peri and Cath') },
      },
      {
        name: 'Stella', tag: t('Con Catherine · en desarrollo', 'With Catherine · in development'),
        what: t(
          'Videojuego de aventura en pixel art para que niñas y niños aprendan a resolver problemas. Acompañas a una nutria espacial en un viaje lleno de acertijos.',
          'A pixel-art adventure game that teaches children problem solving. You join a space otter on a journey full of puzzles.',
        ),
        stack: ['Unity', 'C#', 'Python'],
        link: { label: 'GitHub', href: 'https://github.com/Perianza18/Stella' },
        image: { src: fotoStella, alt: t('Portada de Stella, la búsqueda de la piedra perfecta', 'Cover of Stella, the search for the perfect stone') },
      },
      {
        name: t('Clasificador de problemas', 'Problem classifier'),
        what: t(
          'Modelo que lee un problema de olimpiada y predice su tema. Lo entrené desde cero con 4 459 problemas y acierta el 88.3% de las veces.',
          'A model that reads an olympiad problem and predicts its topic. I trained it from scratch on 4,459 problems and it is right 88.3% of the time.',
        ),
        stack: ['Python', 'PyTorch', 'Hugging Face'],
        link: null,
        visual: 'bars',
        caption: t('Aciertos al predecir el tema', 'Accuracy at predicting the topic'),
        bars: [[t('Mi modelo', 'My model'), 88.3], [t('Palabras clave', 'Keywords'), 72.4], [t('LLM pequeño', 'Small LLM'), 26.3]],
      },
      {
        name: t('Agente de contacto', 'Outreach agent'),
        what: t(
          'Agente que investiga a quién escribir y redacta correos en español e inglés con Gmail y Drive. Una persona revisa cada paso antes de enviar.',
          'An agent that researches who to contact and drafts emails in Spanish and English with Gmail and Drive. A person reviews every step before anything is sent.',
        ),
        stack: ['JavaScript', 'Apps Script', 'MCP'],
        link: null,
        visual: 'flow',
        flow: [t('Investigar', 'Research'), t('Redactar', 'Draft'), t('Revisar', 'Review'), t('Enviar', 'Send')],
      },
    ],
  },

  engine: {
    hud: t('Sala de máquinas', 'Engine room'),
    kicker: t('Tecnologías', 'Technologies'),
    title: t('Sala de máquinas', 'Engine room'),
    // The tools on the CV, as the modules that keep the reactor running.
    modules: [
      { name: t('Lenguajes', 'Languages'), items: ['Python', 'JavaScript', 'Java', 'C#', 'HTML/CSS', 'LaTeX'] },
      { name: 'Frameworks', items: ['React', 'React Router', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Mongoose', 'PyTorch', 'KaTeX'] },
      { name: t('Pruebas y despliegue', 'Testing & deployment'), items: ['Vitest', 'Playwright', 'GitHub Actions', 'Git', 'GitHub', 'Vercel', 'Render', 'MongoDB Atlas', 'ESLint', 'npm', 'Unix/Linux'] },
    ],
    conceptsTitle: t('Conceptos', 'Concepts'),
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
    hud: t('Fotos', 'Photos'),
    title: t('Fotos', 'Photos'),
    // pos: which part of the photo stays in the frame (the selfie is square and
    // Catherine is at its left edge, so it keeps the left side)
    photos: [
      { src: fotoConCath, pos: 'left center', alt: t('Selfie de Elías con Catherine en la OMM 2024, los dos con playeras de «homotecia positiva»', 'Selfie of Elías with Catherine at the 2024 OMM, both wearing “homotecia positiva” (positive homothety) T-shirts'), caption: t('Con Catherine en la OMM 2024', 'With Catherine at the 2024 OMM') },
      { src: fotoMicrosoft, pos: 'center 40%', alt: t('Elías de traje, sonriendo frente al logo de Microsoft en una oficina', 'Elías in a suit, smiling in front of the Microsoft logo in an office'), caption: t('En las oficinas de Microsoft', 'At the Microsoft offices') },
      { src: fotoMascara, pos: 'center 35%', alt: t('Elías con una máscara roja de Spider-Man y una sudadera de la Universidad de Toronto', 'Elías in a red Spider-Man mask and a University of Toronto hoodie'), caption: 'Toronto' },
    ],
  },

  sky: {
    hud: t('Fin', 'End'),
    title: t('Gracias por leer', 'Thanks for reading'),
    text: t('Mi código está en GitHub y TeacherPeri es gratis.', 'My code is on GitHub and TeacherPeri is free to use.'),
    linksLabel: t('Enlaces', 'Links'),
    links: [
      { label: 'GitHub', href: 'https://github.com/Perianza18', primary: true },
      { label: t('Ir a TeacherPeri', 'Go to TeacherPeri'), to: '/' },
      { label: t('Conocer a Catherine', 'Meet Catherine'), to: '/equipo/catherine' },
    ],
  },
  backToTop: t('Volver arriba', 'Back to top'),
}

function pick(value, lang) {
  if (Array.isArray(value)) return value.map((v) => pick(v, lang))
  if (value === null || typeof value !== 'object') return value
  if ('es' in value && 'en' in value) return value[lang]
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, lang)]))
}

const COPY = Object.fromEntries(LANGS.map((lang) => [lang, pick(CONTENT, lang)]))

export const copyFor = (lang) => COPY[lang]
