// The subtemas (Topics under each área) after the November 2026 cleanup, and
// the steps that get there from the older contest tags. Used by
// server/src/scripts/clean-up-topics.js; see docs/CONTENT.md («Subtemas»).
//
// Rule: every subtema belongs to exactly one área. A problem in two áreas gets
// one subtema from each área's own list; a name is never copied across áreas.
//
// Each área lists, by slug (slugs never change, so a rename keeps the _id):
//   rename: slug → new name
//   merge:  slug → slug of the surviving subtema (references move, old one goes)
//   remove: slugs deleted and taken off every document
//   add:    new subtemas
//   final:  the exact list of names the área must end with
export const AREA_CLEANUP = {
  'omm-combinatorics': {
    prefix: 'omm-combinatoria-',
    rename: {},
    merge: {
      combinaciones: 'conteo',
      caminos: 'conteo',
      emparejamientos: 'conteo',
      paridad: 'invariantes',
    },
    // «Estrategias» becomes «Juegos» only on real games; those problems are
    // listed in problemTopicFixes.js. Everywhere else it is just removed.
    remove: ['estrategias', 'congruencias', 'divisibilidad', 'numeros-primos', 'sucesiones', 'areas', 'poligonos', 'distancias', 'coordenadas', 'geometria-espacial', 'transformaciones'],
    add: [{ name: 'Combinatoria geométrica', slug: 'combinatoria-geometrica' }],
    final: ['Conteo', 'Principio de casillas', 'Invariantes', 'Coloreos', 'Grafos', 'Juegos', 'Tableros', 'Recubrimientos', 'Conjuntos', 'Optimización', 'Combinatoria geométrica'],
  },
  'omm-geometry': {
    prefix: 'omm-geometria-',
    rename: {
      alturas: 'Puntos y rectas notables',
      'geometria-espacial': 'Geometría 3D',
      colinealidad: 'Colinealidad y concurrencia',
    },
    merge: {
      ortocentro: 'alturas',
      tangencias: 'circunferencias',
      proporciones: 'semejanza',
      poliedros: 'geometria-espacial',
    },
    remove: ['perpendicularidad'],
    add: [],
    final: ['Triángulos', 'Puntos y rectas notables', 'Circunferencias', 'Cuadriláteros', 'Ángulos', 'Áreas', 'Semejanza', 'Polígonos', 'Colinealidad y concurrencia', 'Lugares geométricos', 'Geometría 3D'],
  },
  'omm-number-theory': {
    prefix: 'omm-teoria-de-numeros-',
    rename: {
      'numeros-primos': 'Primos y factorización',
      'maximo-comun-divisor': 'MCD y MCM',
      digitos: 'Dígitos y bases',
    },
    merge: {
      'factorizacion-prima': 'numeros-primos',
      'minimo-comun-multiplo': 'maximo-comun-divisor',
      divisores: 'divisibilidad',
    },
    remove: ['potencias', 'sumas', 'fracciones', 'promedios', 'conteo', 'desigualdades', 'juegos', 'optimizacion', 'poligonos', 'tableros', 'factorizacion', 'ecuaciones-funcionales', 'progresiones-aritmeticas', 'sucesiones'],
    add: [],
    final: ['Divisibilidad', 'Primos y factorización', 'MCD y MCM', 'Congruencias', 'Ecuaciones diofánticas', 'Cuadrados perfectos', 'Dígitos y bases'],
  },
  'omm-algebra': {
    prefix: 'omm-algebra-',
    rename: {
      sucesiones: 'Sucesiones y series',
      ecuaciones: 'Ecuaciones y sistemas',
      piso: 'Parte entera',
    },
    merge: {
      recurrencias: 'sucesiones',
      'progresiones-aritmeticas': 'sucesiones',
      sumas: 'sucesiones',
      optimizacion: 'desigualdades',
    },
    remove: ['desigualdad-triangular', 'fracciones', 'caminos', 'conjuntos', 'conteo', 'digitos', 'grafos', 'invariantes', 'paridad', 'tableros', 'areas', 'ecuaciones-diofanticas'],
    // Created empty: problems are not tagged with it yet.
    add: [{ name: 'Polinomios', slug: 'polinomios' }],
    final: ['Desigualdades', 'Ecuaciones y sistemas', 'Ecuaciones funcionales', 'Polinomios', 'Factorización', 'Sucesiones y series', 'Parte entera'],
  },
}

// Técnicas de demostración: taken off every problem (the problems get their
// real área and subtema in problemTopicFixes.js). The topics themselves stay,
// unused, so nothing that points at them breaks.
export const PROOF_ROOT_SLUG = 'omm-proof'
export const PROOF_TECHNIQUE_SLUGS = ['omm-demostraciones-construccion', 'omm-demostraciones-contradiccion', 'omm-demostraciones-contraposicion', 'omm-demostraciones-casos', 'omm-demostraciones-directa']

// Slug of a subtema, from the short form used above.
export const fullSlug = (areaSlug, short) => `${AREA_CLEANUP[areaSlug].prefix}${short}`
