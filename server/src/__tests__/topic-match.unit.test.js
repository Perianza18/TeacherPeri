import { describe, expect, it } from 'vitest'
import { bestMatch, closest, compact, editDistance, matchRank, typoAllowance } from '../../../src/lib/topicMatch.js'
import { aliasesFor, TOPIC_ALIASES } from '../data/topicAliases.js'
import { AREA_CLEANUP } from '../data/topicCleanup.js'
import { normalizeSlug } from '../models/content.js'
import { matchingTopics } from '../../../src/components/training/filters/areaTree.js'

const FINAL = Object.values(AREA_CLEANUP).flatMap((area) => area.final)

describe('comparar lo escrito con un subtema', () => {
  it('ignora acentos, mayúsculas, signos, guiones y espacios', () => {
    expect(compact('MA-MG')).toBe('mamg')
    for (const typed of ['ma-mg', 'mamg', 'ma mg', 'MA–MG']) expect(matchRank(typed, 'MA-MG')).toBe(0)
    expect(matchRank('geometria 3d', 'Geometría 3D')).toBe(0)
    expect(matchRank('mcd', 'MCD y MCM')).toBe(1)
    expect(matchRank('casillas', 'Principio de casillas')).toBe(2)
  })

  it('perdona 1 error en palabras de 4 a 7 letras y 2 en las más largas', () => {
    expect([3, 4, 7, 8].map(typoAllowance)).toEqual([0, 1, 1, 2])
    expect(matchRank('casilas', 'Principio de casillas')).toBe(5)
    expect(matchRank('congruensias', 'Congruencias')).toBe(5)
    expect(matchRank('pitagoars', 'Pitágoras')).toBe(5) // two letters swapped
    expect(matchRank('grafo', 'Grafos')).toBe(1)
    expect(matchRank('mcm', 'mcd')).toBeNull() // short words must be exact
    expect(matchRank('casiyaz', 'casillas')).toBeNull() // too many changes
  })

  it('mide la distancia de edición con intercambios', () => {
    expect(editDistance('casilas', 'casillas')).toBe(1)
    expect(editDistance('ab', 'ba')).toBe(1)
    expect(editDistance('kitten', 'sitting')).toBe(3)
    expect(editDistance('abc', 'xyzxyz', 1)).toBe(2)
  })

  it('prefiere el nombre y dice qué otro nombre coincidió', () => {
    expect(bestMatch('palomar', 'Principio de casillas', aliasesFor({ name: 'Principio de casillas' }))).toEqual({ rank: 0, alias: 'palomar' })
    expect(bestMatch('conteo', 'Conteo', ['conteo doble'])).toEqual({ rank: 0, alias: null })
  })

  it('sugiere los nombres más cercanos', () => {
    const entries = FINAL.map((name) => ({ name, aliases: aliasesFor({ name }) }))
    expect(closest('polinomeos', entries)[0].name).toBe('Polinomios')
    expect(closest('xq', entries)).toEqual([])
  })
})

describe('sinónimos de los subtemas', () => {
  it('cada subtema final tiene varios sinónimos', () => {
    const keys = new Set(Object.keys(TOPIC_ALIASES).map(normalizeSlug))
    for (const name of FINAL) {
      expect(keys.has(normalizeSlug(name)), name).toBe(true)
      expect(aliasesFor({ name }).length, name).toBeGreaterThanOrEqual(3)
    }
  })

  it('conserva los nombres viejos de los subtemas unidos o renombrados', () => {
    const answers = (oldName, name) => aliasesFor({ name }).some((alias) => normalizeSlug(alias) === normalizeSlug(oldName))
    for (const [oldName, name] of [['Paridad', 'Invariantes'], ['Combinaciones', 'Conteo'], ['Estrategias', 'Juegos'], ['Ortocentro', 'Puntos y rectas notables'], ['Tangencias', 'Circunferencias'], ['Proporciones', 'Semejanza'], ['Poliedros', 'Geometría 3D'], ['Geometría espacial', 'Geometría 3D'], ['Colinealidad', 'Colinealidad y concurrencia'], ['Números primos', 'Primos y factorización'], ['Factorización prima', 'Primos y factorización'], ['Máximo común divisor', 'MCD y MCM'], ['Mínimo común múltiplo', 'MCD y MCM'], ['Divisores', 'Divisibilidad'], ['Dígitos', 'Dígitos y bases'], ['Recurrencias', 'Sucesiones y series'], ['Sumas', 'Sucesiones y series'], ['Progresiones aritméticas', 'Sucesiones y series'], ['Optimización', 'Desigualdades'], ['Ecuaciones', 'Ecuaciones y sistemas'], ['Piso', 'Parte entera']]) {
      expect(answers(oldName, name), `${oldName} → ${name}`).toBe(true)
    }
  })
})

describe('buscador de Problemas', () => {
  const tree = {
    main: [
      { name: 'Combinatoria', count: 5, children: [{ id: 'c1', name: 'Principio de casillas', aliases: aliasesFor({ name: 'Principio de casillas' }), count: 2 }] },
      { name: 'Álgebra', count: 4, children: [{ id: 'a1', name: 'Desigualdades', aliases: aliasesFor({ name: 'Desigualdades' }), count: 3 }] },
    ],
    others: [],
  }
  it('lleva al tema con un sinónimo o con signos distintos', () => {
    expect(matchingTopics(tree, 'palomar').matches.map((m) => m.label)).toEqual(['Combinatoria › Principio de casillas'])
    expect(matchingTopics(tree, 'ma mg').matches.map((m) => m.label)).toEqual(['Álgebra › Desigualdades'])
  })
  it('con un error pequeño pregunta «¿Quisiste decir…?»', () => {
    const { matches, didYouMean } = matchingTopics(tree, 'casilas')
    expect(matches).toEqual([])
    expect(didYouMean.map((m) => m.label)).toEqual(['Combinatoria › Principio de casillas'])
    expect(matchingTopics(tree, 'desigualdaedss').didYouMean.map((m) => m.label)).toEqual(['Álgebra › Desigualdades'])
  })
})
