import { describe, expect, it } from 'vitest'
import { examBrowseContents, examBrowseTree } from '../../../src/lib/examBrowse.js'

describe('exam browsing folders', () => {
  it('shows only competitions with exams and preserves the folder path', () => {
    const categories = [
      { _id: 'root', name: 'Exámenes', kind: 'exam' },
      { _id: 'omm', name: 'OMM', parent: 'root', kind: 'exam' },
      { _id: 'omm-year', name: '2024', parent: 'omm', kind: 'exam' },
      { _id: 'omm-eb', name: 'OMMEB', parent: 'root', kind: 'exam' },
      { _id: 'eb-year', name: '2025', parent: 'omm-eb', kind: 'exam' },
      { _id: 'state', name: 'OMM Estatal', parent: 'root', kind: 'exam' },
      { _id: 'chiapas', name: 'Chiapas', parent: 'state', kind: 'exam' },
      { _id: 'empty', name: 'IMO', parent: 'root', kind: 'exam' },
      { _id: 'general', name: 'Entrenamiento mixto', kind: 'general' },
    ]
    const originals = { _id: 'a', competition: 'TeacherPeri', year: '2026', categories: [{ _id: 'general' }] }
    const omm = { _id: 'b', categories: [{ _id: 'omm-year' }] }
    const eb = { _id: 'c', categories: [{ _id: 'eb-year' }] }
    const state = { _id: 'd', categories: [{ _id: 'chiapas' }] }
    const tree = examBrowseTree([originals, omm, eb, state], categories)
    expect(tree.children.map((c) => c.name)).toEqual(['TeacherPeri Originals', 'OMMEB', 'OMM Estatal', 'OMM'])
    expect(tree.children[0].children[0]).toMatchObject({ name: '2026', exams: [originals] })
    expect(tree.children[1].children[0]).toMatchObject({ name: '2025', exams: [eb] })
    expect(tree.children[2].children[0]).toMatchObject({ name: 'Chiapas', exams: [state] })
    expect(examBrowseContents(tree.children[1])).toEqual({ folders: [], exams: [eb] })
    expect(examBrowseContents(tree.children[3])).toEqual({ folders: [], exams: [omm] })
    expect(examBrowseContents(tree.children[0])).toEqual({ folders: [], exams: [originals] })
    // «Chiapas» holds the problems itself, so it is the exam (content, not name).
    expect(examBrowseContents(tree.children[2])).toEqual({ folders: [], exams: [state] })
  })

  it('decides exam or carpeta by content, never by the folder name', () => {
    const categories = [
      { _id: 'root', name: 'Exámenes', kind: 'exam' },
      { _id: 'omm', name: 'OMM', parent: 'root', kind: 'exam' },
      { _id: 'y2025', name: '2025', parent: 'omm', kind: 'exam' },
      { _id: 'o2026', name: 'OMM 2026', parent: 'omm', kind: 'exam' },
      { _id: 'igo', name: 'IGO', parent: 'root', kind: 'exam' },
      { _id: 'igo2015', name: '2015', parent: 'igo', kind: 'exam' },
      { _id: 'adv', name: 'Avanzado', parent: 'igo2015', kind: 'exam' },
      { _id: 'ele', name: 'Elemental', parent: 'igo2015', kind: 'exam' },
    ]
    const y2025 = { _id: 'e1', competition: 'OMM', year: '2025', categories: [{ _id: 'y2025' }] }
    const o2026 = { _id: 'e2', competition: 'OMM', year: '2026', categories: [{ _id: 'o2026' }] }
    const adv = { _id: 'e3', competition: 'IGO', year: '2015', round: 'Avanzado', categories: [{ _id: 'adv' }] }
    const ele = { _id: 'e4', competition: 'IGO', year: '2015', round: 'Elemental', categories: [{ _id: 'ele' }] }
    const tree = examBrowseTree([y2025, o2026, adv, ele], categories)
    const omm = tree.children.find((c) => c.name === 'OMM')
    // «OMM 2026» sits next to «OMM 2025» as an exam card, newest first.
    expect(examBrowseContents(omm)).toEqual({ folders: [], exams: [o2026, y2025] })
    // A year with levels is a carpeta; each level inside is an exam card.
    const igo = tree.children.find((c) => c.name === 'IGO')
    expect(examBrowseContents(igo).folders.map((f) => f.name)).toEqual(['2015'])
    expect(examBrowseContents(igo.children[0])).toEqual({ folders: [], exams: [adv, ele] })
    // Top level: competitions are carpetas.
    expect(examBrowseContents(tree).exams).toEqual([])
  })

  it('a folder with an exam and subfolders stays a carpeta that lists both', () => {
    const inner = { name: 'Final', exams: [{ _id: 'f' }], children: [] }
    const mixed = { name: 'OMM 2026', exams: [{ _id: 'own' }], children: [inner] }
    expect(examBrowseContents({ exams: [], children: [mixed] })).toEqual({ folders: [mixed], exams: [] })
    expect(examBrowseContents(mixed)).toEqual({ folders: [], exams: [{ _id: 'own' }, { _id: 'f' }] })
  })

  it('keeps years that have subfolders navigable', () => {
    const year = { name: '2025', exams: [{ _id: 'direct' }], children: [{ name: 'Final', exams: [], children: [] }] }
    expect(examBrowseContents({ exams: [], children: [year] })).toEqual({ folders: [year], exams: [] })
  })
})
