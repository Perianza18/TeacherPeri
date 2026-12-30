import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app.js'
import Category from '../models/Category.js'
import List from '../models/List.js'
import Tag from '../models/Tag.js'
import Topic from '../models/Topic.js'
import { addExternalResources } from '../scripts/add-external-resources.js'

describe('external resources script', () => {
  it('needs the imported content', async () => {
    await expect(addExternalResources({ apply: true })).rejects.toThrow(/Import the content first/)
    expect(await List.countDocuments()).toBe(0)
  })

  it('adds only the missing resources, with the ids this database uses, and re-runs change nothing', async () => {
    const omm = await Category.create({ name: 'Preparación para la OMM' })
    const category = await Category.create({ name: 'Cómo entrenar', parent: omm._id })
    const topic = await Topic.create({ name: 'Cómo entrenar', slug: 'omm-orientation' })
    await Tag.create({ name: 'teacherperi-original', slug: 'teacherperi-original', label: 'Original TeacherPeri' })
    await List.create({ title: 'NRICH — explorar y justificar', summary: 'Editado en el sitio.', sourceOrganization: 'NRICH', sourceUrl: 'https://nrich.maths.org/', publicationStatus: 'published' })

    const dry = await addExternalResources()
    expect(dry.added).toHaveLength(9)
    expect(dry.kept).toEqual(['NRICH — explorar y justificar'])
    expect(await List.countDocuments()).toBe(1)

    await addExternalResources({ apply: true })
    const res = await request(app).get('/api/lists?source=external&limit=50')
    expect(res.body.total).toBe(10)
    expect(res.body.items.map((item) => item.title)).toEqual(expect.arrayContaining(['Revista Tzaloa', 'Art of Problem Solving (AoPS)', 'Apuntes de Evan Chen']))
    const aops = await List.findOne({ title: 'Art of Problem Solving (AoPS)' }).lean()
    expect(String(aops.categories[0])).toBe(String(category._id))
    expect(String(aops.topics[0])).toBe(String(topic._id))
    expect((await List.findOne({ title: /NRICH/ }).lean()).summary).toBe('Editado en el sitio.')

    expect((await addExternalResources({ apply: true })).added).toEqual([])
  })
})
