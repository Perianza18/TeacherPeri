// Otros nombres comunes de los temas, para que el buscador de «Proponer un
// problema» encuentre «Principio de casillas» aunque alguien escriba
// «palomar». La clave es el nombre del subtema (sin mayúsculas ni acentos);
// cada subtema pertenece a una sola área (lista final en
// data/topicCleanup.js). Incluye los nombres viejos de los subtemas que se
// unieron o renombraron en noviembre de 2026 («Paridad» → Invariantes).
// Los sinónimos que agrega la revisión al unir un tema propuesto se guardan
// en el campo `aliases` de cada Topic y se suman a estos.
import { normalizeSlug } from '../models/content.js'

export const TOPIC_ALIASES = {
  // Combinatoria
  conteo: ['contar', 'combinaciones', 'combinatoria', 'permutaciones', 'variaciones', 'principio multiplicativo', 'principio aditivo', 'principio de la suma', 'regla del producto', 'coeficientes binomiales', 'binomio de Newton', 'triángulo de Pascal', 'conteo doble', 'doble conteo', 'caminos', 'caminos en cuadrícula', 'trayectorias', 'emparejamientos', 'biyecciones', 'inclusión-exclusión', 'barras y estrellas', 'probabilidad'],
  'principio de casillas': ['palomar', 'principio del palomar', 'pichoneras', 'casillas', 'cajones', 'Dirichlet', 'pigeonhole'],
  invariantes: ['invariante', 'monovariante', 'semiinvariante', 'paridad', 'par e impar', 'procesos', 'operaciones repetidas'],
  coloreos: ['colorear', 'coloración', 'colores', 'pintar'],
  grafos: ['gráficas', 'teoría de gráficas', 'vértices', 'aristas', 'redes', 'amigos y conocidos', 'torneos', 'Ramsey'],
  juegos: ['estrategia ganadora', 'estrategias', 'juegos combinatorios', 'Nim', 'dos jugadores'],
  tableros: ['ajedrez', 'cuadrícula', 'cuadriculado', 'casillas del tablero'],
  recubrimientos: ['teselaciones', 'embaldosados', 'mosaicos', 'fichas de dominó', 'dominós', 'poliominós', 'cubrir'],
  conjuntos: ['subconjuntos', 'diagramas de Venn', 'Venn', 'inclusión-exclusión', 'inclusión exclusión'],
  optimizacion: ['máximos y mínimos', 'máximo', 'mínimo', 'extremos', 'mayor cantidad', 'menor cantidad'],
  'combinatoria geometrica': ['geometría combinatoria', 'puntos en el plano', 'regiones', 'convexidad', 'convexos', 'rectas en el plano', 'envolvente convexa'],
  // Geometría
  triangulos: ['triángulo', 'Pitágoras', 'teorema de Pitágoras', 'isósceles', 'equilátero', 'congruencia', 'triángulos congruentes', 'desigualdad triangular', 'perpendiculares'],
  'puntos y rectas notables': ['alturas', 'altura', 'ortocentro', 'baricentro', 'centroide', 'gravicentro', 'incentro', 'circuncentro', 'excentro', 'medianas', 'mediana', 'bisectrices', 'bisectriz', 'mediatrices', 'mediatriz', 'recta de Euler', 'teorema de la bisectriz'],
  circunferencias: ['círculos', 'círculo', 'circunferencia', 'cuerdas', 'arcos', 'tangentes', 'tangencias', 'tangente', 'potencia de un punto', 'cíclicos', 'inscrito', 'circunscrito', 'circuncírculo', 'incírculo'],
  cuadrilateros: ['cuadrilátero', 'cuadrilátero cíclico', 'cuadrados', 'rectángulos', 'paralelogramos', 'trapecios', 'rombos'],
  angulos: ['ángulo', 'ángulos inscritos', 'ángulo central', 'paralelas', 'transversal', 'perpendicularidad', 'perpendiculares'],
  areas: ['área', 'superficie', 'regiones sombreadas', 'razón de áreas', 'Herón'],
  semejanza: ['semejantes', 'triángulos semejantes', 'proporciones', 'proporcionalidad', 'razones', 'Tales', 'Thales', 'homotecia'],
  poligonos: ['polígono', 'polígono regular', 'pentágono', 'hexágono', 'octágono', 'n-ágono'],
  'colinealidad y concurrencia': ['colinealidad', 'colineales', 'puntos alineados', 'concurrencia', 'concurrentes', 'Menelao', 'Ceva', 'cevianas'],
  'lugares geometricos': ['lugar geométrico', 'conjunto de puntos', 'mediatriz', 'bisectriz'],
  'geometria 3d': ['geometría espacial', 'espacial', 'espacio', 'tridimensional', '3D', 'sólidos', 'poliedros', 'cubos', 'cubo', 'prismas', 'pirámides', 'esferas', 'tetraedro', 'volumen'],
  // Teoría de números
  divisibilidad: ['divisible', 'divisores', 'divisor', 'múltiplos', 'múltiplo', 'criterios de divisibilidad', 'número de divisores', 'suma de divisores', 'algoritmo de la división'],
  'primos y factorizacion': ['primos', 'números primos', 'primo', 'primalidad', 'compuestos', 'factorización prima', 'factorización en primos', 'descomposición en primos', 'teorema fundamental de la aritmética', 'Legendre'],
  'mcd y mcm': ['mcd', 'mcm', 'máximo común divisor', 'mínimo común múltiplo', 'gcd', 'lcm', 'Euclides', 'algoritmo de Euclides', 'coprimos', 'primos relativos', 'Bézout'],
  congruencias: ['módulo', 'mod', 'aritmética modular', 'residuos', 'residuo', 'clases de residuos', 'Fermat', 'pequeño teorema de Fermat', 'Euler', 'Wilson', 'último dígito'],
  'ecuaciones diofanticas': ['diofánticas', 'soluciones enteras', 'ecuaciones en enteros', 'ecuaciones con enteros', 'Pell'],
  'cuadrados perfectos': ['cuadrados', 'cuadrado perfecto', 'potencias perfectas', 'cubos perfectos', 'raíz cuadrada entera'],
  'digitos y bases': ['dígitos', 'cifras', 'bases', 'base 2', 'binario', 'sistema decimal', 'sistemas de numeración', 'suma de dígitos', 'capicúas', 'palíndromos', 'criptoaritmética'],
  // Álgebra
  desigualdades: ['desigualdad', 'MA-MG', 'MG-MA', 'AM-GM', 'medias', 'media aritmética', 'media geométrica', 'Cauchy-Schwarz', 'Cauchy', 'reordenamiento', 'Jensen', 'máximos y mínimos', 'optimización', 'máximo', 'mínimo'],
  'ecuaciones y sistemas': ['ecuaciones', 'ecuación', 'sistemas de ecuaciones', 'sistema de ecuaciones', 'ecuación cuadrática', 'cuadráticas', 'Vieta', 'fórmulas de Vieta', 'raíces', 'problemas verbales'],
  'ecuaciones funcionales': ['funcionales', 'funciones', 'función', 'ecuación funcional', 'Cauchy'],
  polinomios: ['polinomio', 'raíces de polinomios', 'coeficientes', 'grado', 'Vieta', 'teorema del residuo', 'división de polinomios'],
  factorizacion: ['factorizar', 'productos notables', 'diferencia de cuadrados', 'identidades', 'identidades algebraicas', 'simplificar', 'manipulación algebraica', 'fracciones algebraicas', 'racionalizar'],
  'sucesiones y series': ['sucesiones', 'sucesión', 'secuencias', 'series', 'serie', 'recurrencias', 'recursión', 'relaciones de recurrencia', 'progresiones aritméticas', 'progresión aritmética', 'progresiones geométricas', 'progresión geométrica', 'sumas', 'sumatorias', 'sumas telescópicas', 'telescópica', 'Fibonacci', 'inducción'],
  'parte entera': ['piso', 'función piso', 'techo', 'función techo', 'floor', 'parte fraccionaria', 'mayor entero'],
  // Técnicas de demostración (ya no se ofrecen en el formulario)
  contradiccion: ['reducción al absurdo', 'absurdo'],
  contraposicion: ['contrarrecíproco'],
  'demostracion por casos': ['casos', 'análisis de casos'],
  'construccion y existencia': ['construcción', 'existencia', 'dar un ejemplo'],
}

const BY_KEY = new Map(Object.entries(TOPIC_ALIASES).map(([name, aliases]) => [normalizeSlug(name), aliases]))

// Common aliases plus the ones stored on the topic, without repeats and
// without the topic's own name.
export function aliasesFor(topic) {
  const own = normalizeSlug(topic.name)
  const seen = new Set([own])
  const result = []
  for (const alias of [...(BY_KEY.get(own) || []), ...(topic.aliases || [])]) {
    const key = normalizeSlug(alias)
    if (!key || seen.has(key)) continue
    seen.add(key)
    result.push(alias)
  }
  return result
}
