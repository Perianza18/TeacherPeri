import fotoConCath from '../../assets/equipo/con-elias.webp'
import fotoStella from '../../assets/equipo/stella.webp'
import fotoMicrosoft from '../../assets/equipo/elias-microsoft.webp'
import fotoMascara from '../../assets/equipo/elias-mascara.webp'

// Every word on Elías's portfolio page, version 3 (EliasRecruiterV3Page.jsx), in Spanish and
// English side by side: t('Hola', 'Hello'). A plain string is the same in both
// languages (names, tools, codes). copyFor(lang) gives the page one language.
//
// What is written about Elías comes from his CVs (2024 and 2026). Personal
// details on them (phone, e-mail, address, grades) stay off the page. Both
// languages say the same facts: change them together.

const t = (es, en) => ({ es, en })

export const LANGS = ['es', 'en']

// ---------- Olympiads ----------

// medals: [kind, text]. kind: 'gold' | 'silver' | 'bronze' (also used for 1.º,
// 2.º and 3.er lugar), 'mention', or 'team' (selected for a team).
const olympiads = [
  {
    title: 'OMM', full: t('Olimpiada Mexicana de Matemáticas', 'Mexican Mathematical Olympiad'),
    about: t('La nacional de prepa. Además de competir, me tocó dar el discurso de la premiación.', 'Mexico’s national high school olympiad. I also got to give the speech at the award ceremony.'),
    medals: [
      ['silver', t('Plata nacional · 38.ª OMM (2024)', 'National silver · 38th OMM (2024)')],
      ['bronze', t('Bronce nacional · 37.ª OMM (2023)', 'National bronze · 37th OMM (2023)')],
      ['team', t('Seleccionado por Chiapas · 36.ª OMM (2022)', 'Chiapas state team · 36th OMM (2022)')],
      ['gold', t('Oro · Olimpiada Regional del Sureste (2024)', 'Gold · Southeast Regional Olympiad (2024)')],
      ['silver', t('Plata · Olimpiada Regional del Sureste (2023)', 'Silver · Southeast Regional Olympiad (2023)')],
      ['gold', t('Oro, plata y bronce estatales · Chiapas (2020–2024)', 'State gold, silver and bronze · Chiapas (2020–2024)')],
    ],
  },
  {
    title: 'OMMEB', full: t('Olimpiada Mexicana de Matemáticas para Educación Básica', 'Mexican Mathematical Olympiad for Elementary and Middle School'),
    about: t('La nacional de primaria y secundaria. Aquí cayeron mis primeras medallas nacionales.', 'The national olympiad for elementary and middle school, and where I won my first national medals.'),
    medals: [
      ['silver', t('Plata nacional · 5.ª OMMEB (2021)', 'National silver · 5th OMMEB (2021)')],
      ['bronze', t('Bronce nacional · 4.ª OMMEB (2020)', 'National bronze · 4th OMMEB (2020)')],
      ['bronze', t('Bronce nacional · 2.ª OMMEB (2018)', 'National bronze · 2nd OMMEB (2018)')],
      ['gold', t('Oro estatal · OMMEB en Chiapas (2017–2021)', 'State gold · OMMEB in Chiapas (2017–2021)')],
    ],
  },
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

// ---------- The whole page ----------
//
// Voice: Spanish is relaxed and a bit playful («profes», «prepa», «le atina»);
// English is relaxed and plain. Every joke rides on a real fact. No subtitle
// that repeats the title and no instructions about scrolling.

const CONTENT = {
  meta: {
    title: t('Elías Perianza | TeacherPeri', 'Elías Perianza | Portfolio'),
    description: t(
      'Elías Perianza estudia Ciencias de la Computación en la Universidad de Toronto. Proyectos, experiencia y muchas olimpiadas de matemáticas.',
      'Elías Perianza studies Computer Science at the University of Toronto. Projects, experience and a lot of math olympiads.',
    ),
  },
  pill: { language: t('Idioma', 'Language') },

  // The six sections, in page order. They load one by one in the first screen
  // while the armour is built, and each becomes a link once it is ready.
  sections: [
    ['sobre-mi', t('Sobre mí', 'About me')],
    ['olimpiadas', t('Olimpiadas', 'Olympiads')],
    ['estudios', t('Estudios', 'Education')],
    ['experiencia', t('Experiencia', 'Experience')],
    ['proyectos', t('Proyectos', 'Projects')],
    ['tecnologias', t('Tecnologías', 'Tech')],
  ],
  hero: {
    home: t('Inicio', 'Home'),
    navLabel: t('Secciones', 'Sections'),
    armour: t('Armadura', 'Armor'),
    waiting: t('esperando…', 'waiting…'),
    ready: t('listo', 'ready'),
    periAlt: t('Peri, el pingüino de TeacherPeri, con su armadura roja y dorada', 'Peri, the TeacherPeri penguin, in a red and gold suit of armor'),
  },

  about: {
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
        '¡Hola! Soy Elías, de Chiapas, y estudio Ciencias de la Computación en la Universidad de Toronto. Si no estoy programando, probablemente estoy peleándome con un problema de matemáticas.',
        'Hi! I’m Elías, from Chiapas, Mexico, and I study Computer Science at the University of Toronto. If I’m not coding, I’m probably stuck on a math problem.',
      ),
      t(
        'Entré a las olimpiadas en 2016, todavía en primaria, y me enganché. Ocho años después gané plata en la OMM, la nacional.',
        'I got into math olympiads in 2016, back in elementary school, and I was hooked. Eight years later I won silver at the OMM, Mexico’s national olympiad.',
      ),
      t(
        'Desde 2023 estoy del otro lado del pizarrón. He entrenado a más de 100 estudiantes y dado talleres a más de 30 profes.',
        'Since 2023 I’ve been on the other side of the whiteboard. I’ve coached more than 100 students and run workshops for more than 30 teachers.',
      ),
      t(
        'Me gusta mezclar lógica y creatividad para hacer cosas nuevas, sobre todo en computación y emprendimiento. Y si llegué hasta Toronto, fue gracias a mi familia, mis profes y mis amigos.',
        'I like mixing logic and creativity to make new things, mostly in computing and entrepreneurship. And if I made it to Toronto, it’s thanks to my family, my teachers and my friends.',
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

  olympiads,

  // The flight from Chiapas to Toronto, between the airports of Tuxtla
  // Gutiérrez and Toronto Pearson (which is in Mississauga).
  route: {
    from: { code: 'TGZ', city: 'Tuxtla Gutiérrez, Chiapas', coord: t('16.56° N · 93.02° O', '16.56° N · 93.02° W') },
    to: { code: 'YYZ', city: 'Toronto, Ontario', coord: t('43.68° N · 79.62° O', '43.68° N · 79.62° W') },
    label: t('Ruta de vuelo de Tuxtla Gutiérrez, Chiapas, a Toronto, Ontario', 'Flight route from Tuxtla Gutiérrez, Chiapas, to Toronto, Ontario'),
  },
  studies: {
    jetAlt: t('El Peri-Jet, un avión rojo y dorado armado con bloques', 'The Peri-Jet, a red and gold plane made of building bricks'),
    pass: t('Pase de abordar', 'Boarding pass'),
    passenger: 'Elías Perianza Robles',
    log: [
      {
        when: '2022 – 2025', place: 'Chiapas', where: 'Universidad de Ciencia y Tecnología Descartes',
        what: t('La prepa. Salí con 10 de promedio, el más alto de mi generación.', 'High school. I finished with a 10/10 average, the highest in my class.'),
      },
      {
        when: t('Sept. 2025 – 2030', 'Sept 2025 – 2030'), place: 'Mississauga', where: 'University of Toronto Mississauga',
        what: t(
          'Ciencias de la Computación (Specialist) con minor en Negocios, Ciencia y Emprendimiento. Desde agosto de 2026, en Co-op.',
          'Computer Science (Specialist) with a minor in Business, Science and Entrepreneurship. In Co-op since August 2026.',
        ),
      },
    ],
  },

  // Newest first. icon: 'home' | 'sun' | 'compass' | 'board' | 'mic' | 'globe'.
  jobs: [
    {
      icon: 'home', when: t('Ago. 2026 – hoy', 'Aug 2026 – now'), title: t('Facilitador de comunidad', 'Community facilitator'),
      where: t('Residencias de UTM · Mississauga', 'UTM residences · Mississauga'),
      text: t(
        'Armo sesiones académicas y repasos en una residencia de primer año, para que nadie llegue solo a los exámenes.',
        'I put together academic sessions and exam reviews in a first-year residence, so nobody has to face finals alone.',
      ),
    },
    {
      icon: 'sun', when: t('Jun. – ago. 2026', 'Jun – Aug 2026'), title: t('Staff de verano', 'Summer staff'),
      where: 'Appleby College · Oakville',
      text: t(
        'Ocho semanas en su programa internacional, entre actividades y excursiones, cuidando que todos regresaran completos.',
        'Eight weeks in their international program, running between activities and field trips and keeping everyone safe.',
      ),
    },
    {
      icon: 'compass', when: t('2023 – hoy', '2023 – now'), title: t('Entrenador de olimpiada', 'Olympiad coach'),
      where: t('Selección de Chiapas de la OMM e instituciones aliadas', 'Chiapas state team for the OMM and partner institutions'),
      text: t(
        'Preparo a estudiantes de tercero de primaria a prepa para las selecciones estatales, con materiales que armo junto a más de cinco profes con doctorado. Dos de mis alumnos ya clasificaron a la EMIC.',
        'I get students from third grade to high school ready for the state team selections, with materials I design alongside more than five professors with PhDs. Two of my students have qualified for the EMIC.',
      ),
    },
    {
      icon: 'board', when: '2024', title: t('Profesor invitado', 'Guest instructor'),
      where: t('XXVIII OEMAPS y II OEMMS', '28th OEMAPS and 2nd OEMMS'),
      text: t(
        'Di los talleres de introducción a la olimpiada. Esta vez, los alumnos eran los profes de matemáticas.',
        'I taught the introduction-to-olympiad workshops. This time, the students were math teachers.',
      ),
    },
    {
      icon: 'mic', when: '2023', title: t('Ponente invitado', 'Guest speaker'),
      where: t('XIV Congreso Estatal de la Enseñanza de las Matemáticas', '14th State Congress on Mathematics Teaching'),
      text: t(
        'La Secretaría de Educación de Chiapas y la Asociación Nacional de Profesores de Matemáticas me invitaron a dar un taller, y claro que dije que sí.',
        'The Chiapas Ministry of Education and Mexico’s National Association of Mathematics Teachers invited me to give a workshop, and of course I said yes.',
      ),
    },
    {
      icon: 'globe', when: t('Voluntariado', 'Volunteering'), title: t('Embajador', 'Ambassador'), where: 'University of Wisconsin–Madison',
      text: t('Represento a sus programas preuniversitarios.', 'I represent its pre-college programs.'),
    },
  ],

  // A project without a picture shows `visual` instead: 'bars' (a small chart of
  // `bars`) or 'flow' (the steps in `flow`). link: null while its code is not
  // public, which shows no button.
  projects: [
    {
      name: 'TeacherPeri', tag: t('Con Catherine', 'With Catherine'),
      what: t(
        'Lo que nos hubiera encantado tener cuando empezamos en las olimpiadas. Tiene teoría, problemas, exámenes de práctica y rutas de estudio que se acuerdan de dónde te quedaste. Y es gratis.',
        'What we wish we’d had when we started doing olympiads. It has theory, problems, practice exams and study paths that remember where you left off. And it’s free.',
      ),
      stack: ['React 19', 'Express 5', 'MongoDB', 'Playwright'],
      link: { label: t('Ver plataforma', 'View platform'), href: '/', primary: true },
      image: { src: '/og-image.png', alt: t('Vista previa de TeacherPeri con Peri y Cath', 'Preview of TeacherPeri with Peri and Cath') },
    },
    {
      name: 'Stella', tag: t('Con Catherine · en desarrollo', 'With Catherine · in development'),
      what: t(
        'Una nutria espacial y un viaje lleno de acertijos. Es un videojuego de aventura en pixel art para que niñas y niños aprendan a resolver problemas sin darse cuenta.',
        'A space otter and a journey full of puzzles. It’s a pixel-art adventure game where kids learn problem solving without noticing.',
      ),
      stack: ['Unity', 'C#', 'Python'],
      link: { label: 'GitHub', href: 'https://github.com/Perianza18/Stella' },
      image: { src: fotoStella, alt: t('Portada de Stella, la búsqueda de la piedra perfecta', 'Cover of Stella, the search for the perfect stone') },
    },
    {
      name: t('Clasificador de problemas', 'Problem classifier'),
      what: t(
        'Le das un problema de olimpiada y te dice de qué tema es. Lo entrené desde cero con 4 459 problemas y le atina el 88.3% de las veces.',
        'Give it an olympiad problem and it tells you the topic. I trained it from scratch on 4,459 problems and it gets 88.3% of them right.',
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
        'Investiga a quién escribirle y redacta el correo en español o inglés, con Gmail y Drive. Eso sí, nada se envía sin que una persona lo revise.',
        'It researches who to write to and drafts the email in Spanish or English, with Gmail and Drive. Nothing goes out until a person has checked it.',
      ),
      stack: ['JavaScript', 'Apps Script', 'MCP'],
      link: null,
      visual: 'flow',
      flow: [t('Investigar', 'Research'), t('Redactar', 'Draft'), t('Revisar', 'Review'), t('Enviar', 'Send')],
    },
  ],

  // The four parts of the reactor: top left, top right, bottom left, bottom right.
  tech: [
    { name: t('Lenguajes', 'Languages'), items: ['Python', 'JavaScript', 'Java', 'C#', 'HTML/CSS', 'LaTeX'] },
    { name: 'Frameworks', items: ['React', 'React Router', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB', 'Mongoose', 'PyTorch', 'KaTeX'] },
    { name: t('Conceptos', 'Concepts'), items: [
      t('Estructuras de datos', 'Data structures'),
      t('Algoritmos', 'Algorithms'),
      t('APIs REST', 'REST APIs'),
      t('Diseño orientado a objetos', 'Object-oriented design'),
      t('Autenticación con JWT', 'JWT authentication'),
      t('Roles y permisos', 'Roles and permissions'),
      t('Pruebas automáticas', 'Automated testing'),
      'CI/CD',
      'Agile/Scrum',
      t('Agentes con LLM (MCP)', 'LLM agents (MCP)'),
    ] },
    { name: t('Pruebas y despliegue', 'Testing & deployment'), items: ['Vitest', 'Playwright', 'GitHub Actions', 'Git', 'GitHub', 'Vercel', 'Render', 'MongoDB Atlas', 'ESLint', 'npm', 'Unix/Linux'] },
  ],

  // pos: which part of the photo stays in the frame (the selfie is square and
  // Catherine is at its left edge, so it keeps the left side)
  photosLabel: t('Fotos', 'Photos'),
  photos: [
    { src: fotoConCath, pos: 'left center', alt: t('Selfie de Elías con Catherine en la OMM 2024, los dos con playeras de «homotecia positiva»', 'Selfie of Elías with Catherine at the 2024 OMM, both wearing “homotecia positiva” (positive homothety) T-shirts'), caption: t('Con Catherine en la OMM 2024', 'With Catherine at the 2024 OMM') },
    { src: fotoMicrosoft, pos: 'center 40%', alt: t('Elías de traje, sonriendo frente al logo de Microsoft en una oficina', 'Elías in a suit, smiling in front of the Microsoft logo in an office'), caption: t('De visita en Microsoft', 'Visiting Microsoft') },
    { src: fotoMascara, pos: 'center 35%', alt: t('Elías con una máscara roja de Spider-Man y una sudadera de la Universidad de Toronto', 'Elías in a red Spider-Man mask and a University of Toronto hoodie'), caption: t('Identidad secreta', 'Secret identity') },
  ],

  end: {
    title: t('¡Gracias por pasar!', 'Thanks for stopping by!'),
    text: t('Mi código vive en GitHub y TeacherPeri está abierto para todos.', 'My code lives on GitHub, and TeacherPeri is open to everyone.'),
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
