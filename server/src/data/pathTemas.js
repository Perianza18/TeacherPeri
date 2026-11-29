import { PATH_TEMAS } from '../../../shared/pathTemas.js'

const fourAreas = PATH_TEMAS.slice(0, 4)
const byArea = {
  algebra: ['Álgebra'],
  combinatorics: ['Combinatoria'],
  geometry: ['Geometría'],
  'number-theory': ['Teoría de números'],
  orientation: ['General'],
  proof: ['Demostraciones'],
  strategy: ['Demostraciones'],
  curriculum: [...fourAreas, 'Demostraciones'],
  mixed: fourAreas,
  simulation: fourAreas,
}

// Classify by the training goal. A worked example alone does not turn a
// lesson on organizing practice into a lesson in that example's subject.
const bySlug = {
  'fundamentos-para-olimpiadas': ['Demostraciones'],
  'entrenamiento-mixto-ciclo-1': [...fourAreas, 'Demostraciones'],
  'estrategia-durante-una-olimpiada': ['General'],
  'como-aprovechar-un-simulacro': ['General'],
  'juegos-y-estrategias': ['Combinatoria', 'Demostraciones'],
  'principio-extremal': ['Combinatoria', 'Demostraciones'],
  'principios-combinatorios-1': ['Combinatoria', 'Demostraciones'],
  'invariantes-y-monovariantes': ['Combinatoria', 'Demostraciones'],
  'fibonacci-y-conteo-recursivo': ['Álgebra', 'Combinatoria'],
  'biyecciones-y-conteo-recursivo': ['Álgebra', 'Combinatoria'],
  'salto-de-vieta': ['Álgebra', 'Teoría de números', 'Demostraciones'],
  'descenso-infinito': ['Teoría de números', 'Demostraciones'],
  'estrategias-de-teoria-de-numeros': ['Álgebra', 'Teoría de números', 'Demostraciones'],
  'construcciones-auxiliares-y-estrategias-geometricas': ['Geometría', 'Demostraciones'],
  'construcciones-auxiliares': ['Geometría', 'Demostraciones'],
  'estrategias-geometricas': ['Geometría', 'Demostraciones'],
  'estrategias-de-desigualdades': ['Álgebra', 'Demostraciones'],
  'estrategias-algebraicas': ['Álgebra', 'Demostraciones'],
  'estrategias-combinatorias': ['Combinatoria', 'Demostraciones'],
}

export function temasForPath({ slug, area }) {
  const temas = bySlug[slug] ?? byArea[area]
  if (!temas) throw new Error(`Falta clasificar la ruta ${slug}.`)
  return [...temas]
}
