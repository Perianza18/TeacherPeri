import { describe, expect, it } from 'vitest'
import { orderTopics, searchTopics, suggestTopics, topicTree, withTopic, withoutArea } from '../../../src/lib/topics.js'
import { aliasesFor } from '../data/topicAliases.js'
import { existingTopicNamed, parseTopicName, rootOf } from '../lib/topics.js'

const topics = [
  { _id: 'geo', name: 'Geometría', slug: 'omm-geometry', parent: null },
  { _id: 'alg', name: 'Álgebra', slug: 'omm-algebra', parent: null },
  { _id: 'com', name: 'Combinatoria', slug: 'omm-combinatorics', parent: null },
  { _id: 'proof', name: 'Demostraciones', slug: 'omm-proof', parent: null },
  { _id: 'how', name: 'Cómo entrenar', slug: 'omm-orientation', parent: null },
  { _id: 'casillas', name: 'Principio de casillas', parent: 'com', aliases: aliasesFor({ name: 'Principio de casillas' }) },
  { _id: 'opt', name: 'Optimización', parent: 'com', aliases: aliasesFor({ name: 'Optimización' }) },
  { _id: 'des', name: 'Desigualdades', parent: 'alg', aliases: aliasesFor({ name: 'Desigualdades' }) },
  { _id: 'tri', name: 'Triángulos', parent: 'geo', aliases: aliasesFor({ name: 'Triángulos' }) },
  { _id: 'abs', name: 'Contradicción', parent: 'proof', aliases: aliasesFor({ name: 'Contradicción' }) },
]

describe('buscar temas', () => {
  it('encuentra un tema por otro nombre y dice cuál coincidió', () => {
    const [first] = searchTopics('palomar', topics)
    expect(first.topic._id).toBe('casillas')
    expect(first.root.name).toBe('Combinatoria')
    expect(first.alias).toBe('palomar')
    expect(searchTopics('pitagoras', topics)[0].topic._id).toBe('tri')
  })

  it('no ofrece las técnicas de demostración ni otras raíces', () => {
    expect(searchTopics('absurdo', topics)).toEqual([])
    expect(searchTopics('contradiccion', topics)).toEqual([])
  })

  it('ignora signos, guiones y espacios, y perdona errores pequeños', () => {
    for (const typed of ['ma-mg', 'mamg', 'MA MG', 'am-gm']) expect(searchTopics(typed, topics)[0].topic._id).toBe('des')
    expect(searchTopics('casilas', topics)[0].topic._id).toBe('casillas')
    expect(searchTopics('principio de casilas', topics)[0].topic._id).toBe('casillas')
    expect(searchTopics('pitagorass', topics)[0].topic._id).toBe('tri')
  })

  it('sin coincidencias sugiere los más cercanos («¿Quisiste decir…?»)', () => {
    expect(searchTopics('trianguloss rectos', topics)).toEqual([])
    expect(suggestTopics('trianguloss rectos', topics).map(({ topic }) => topic._id)).toContain('tri')
    expect(suggestTopics('desiguldaes', topics)[0].topic._id).toBe('des')
    expect(suggestTopics('zzzzzz', topics)).toEqual([])
  })

  it('ignora acentos y mayúsculas y no busca con una sola letra', () => {
    expect(searchTopics('TRIANGULO', topics)[0].topic._id).toBe('tri')
    expect(searchTopics('t', topics)).toEqual([])
  })

  it('pone primero las áreas elegidas y deja fuera lo ya elegido', () => {
    // «máximo» is another name of both Optimización and Desigualdades.
    const results = searchTopics('maximo', topics, { preferRoots: ['alg'] })
    expect(results.map((r) => [r.topic._id, r.root.name])).toEqual([['des', 'Álgebra'], ['opt', 'Combinatoria']])
    const rest = searchTopics('maximo', topics, { exclude: ['alg', 'des'] })
    expect(rest.map((r) => [r.topic._id, r.root.name])).toEqual([['opt', 'Combinatoria']])
  })

  it('arma las cuatro áreas en orden, sin las técnicas', () => {
    const tree = topicTree(topics)
    expect(tree.areas.map((a) => a.name)).toEqual(['Geometría', 'Álgebra', 'Combinatoria'])
    expect(tree.areas.find((a) => a.name === 'Combinatoria').children.map((t) => t._id)).toEqual(['opt', 'casillas'])
    expect(tree).not.toHaveProperty('technique')
  })

  it('elegir un subtema agrega su área; quitar el área quita sus subtemas', () => {
    const { byId } = topicTree(topics)
    const chosen = withTopic(['geo'], 'casillas', byId)
    expect(chosen).toEqual(['geo', 'com', 'casillas'])
    expect(withoutArea(chosen, 'com', byId)).toEqual(['geo'])
    expect(orderTopics(['tri', 'geo', 'tri'], byId)).toEqual(['geo', 'tri'])
  })
})

describe('temas propuestos (servidor)', () => {
  it('valida el nombre y lo empieza con mayúscula', () => {
    expect(parseTopicName('  palomar  ')).toEqual({ name: 'Palomar' })
    expect(parseTopicName('')).toHaveProperty('error')
    expect(parseTopicName('<b>')).toHaveProperty('error')
  })

  it('reconoce un tema que ya existe por nombre o por otro nombre en la misma área', () => {
    expect(existingTopicNamed('Pichoneras', 'com', topics)?._id).toBe('casillas')
    expect(existingTopicNamed('MA-MG', 'alg', topics)?._id).toBe('des')
    expect(existingTopicNamed('palomar', 'geo', topics)).toBeNull()
  })

  it('sabe de qué área cuelga un subtema', () => {
    const byId = new Map(topics.map((t) => [t._id, t]))
    expect(rootOf('casillas', byId).name).toBe('Combinatoria')
    expect(rootOf('geo', byId).name).toBe('Geometría')
  })
})
