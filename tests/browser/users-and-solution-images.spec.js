import { Buffer } from 'node:buffer'
import { expect, test } from '@playwright/test'

const EDITOR = { id: 'editor1', username: 'edith', email: 'edith@example.test', role: 'editor', avatar: 'a04' }
const ADMIN = { id: 'admin1', username: 'admin', email: 'admin@example.test', role: 'admin', avatar: 'a04' }
const USER = { id: 'user1', username: 'ana', email: 'ana@example.test', role: 'user', avatar: 'a04' }
const PROBLEM = { _id: 'p1', codigo: 'TP-1', titulo: 'Casillas', enunciado: 'Hay cuatro calcetines de tres colores.', dificultad: 'Media' }
const BODY = 'Por el principio de casillas, dos de los calcetines son del mismo color.'
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2sAAAAASUVORK5CYII=', 'base64')
const ATTACHMENT = { image: 'img1', alt: 'Tres cajas de colores.', placement: 'solution' }
const PATH = '/entrenamiento/problemas/p1'
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
const account = (user) => ({ ...user, _id: user.id, teamRankingIncluded: true })

async function mockApi(page, user) {
  const accounts = [ADMIN, EDITOR, USER].map(account)
  const submissions = []
  let pending = [{ ...ATTACHMENT }]
  await page.addInitScript((value) => localStorage.setItem('teacherperi_auth', JSON.stringify({ token: 'fixture', user: value })), user)
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const method = request.method()
    const url = new URL(request.url())
    const { pathname } = url
    if (pathname === '/api/users') {
      const q = url.searchParams.get('q') ?? ''
      const role = url.searchParams.get('role')
      const items = accounts.filter((value) => (!role || value.role === role)
        && (value.username.includes(q) || value.email.includes(q)))
      return route.fulfill({ json: { items, total: items.length } })
    }
    if (pathname.startsWith('/api/users/')) {
      const selected = accounts.find(({ id }) => pathname.includes(id))
      const { included, role } = request.postDataJSON()
      if (included !== undefined) selected.teamRankingIncluded = included
      if (role) selected.role = role
      return route.fulfill({ json: selected })
    }
    if (pathname.startsWith('/api/images/')) return route.fulfill({ body: PNG, contentType: 'image/png' })
    if (pathname === '/api/images' && method === 'POST') return route.fulfill({ json: { _id: 'img-new' } })
    if (pathname === '/api/submissions' && method === 'POST') {
      submissions.push(request.postDataJSON())
      return route.fulfill({ status: 201, json: { _id: 'p1', codigo: 'TP-1' } })
    }
    if (pathname === '/api/solutions' && method === 'POST') {
      submissions.push(request.postDataJSON())
      return route.fulfill({ status: 201, json: { id: 'submitted' } })
    }
    if (pathname === '/api/solutions/published' && method === 'PUT') {
      submissions.push(request.postDataJSON())
      return route.fulfill({ json: { id: 'published' } })
    }
    if (pathname === '/api/solutions/s1/approve' && method === 'POST') {
      pending = pending.filter((item) => !(request.postDataJSON().removeImages ?? []).includes(item.image))
      return route.fulfill({ json: { id: 's1' } })
    }
    const payload = {
      '/api/auth/me': { user },
      '/api/notifications': { items: [], unread: 0 },
      '/api/problems/p1': { ...PROBLEM, proposer: USER },
      '/api/problems/p1/comments': [],
      '/api/problems/p1/solved': { solved: false },
      '/api/edicion/solutions': { items: [{ id: 'published', author: EDITOR, body: BODY, images: [ATTACHMENT] }] },
      '/api/solutions/problem/p1': { items: [{ id: 'published', author: EDITOR, body: BODY, images: [ATTACHMENT] }] },
      '/api/review': { submissions: [], folders: [], topics: [] },
      '/api/flags': [],
      '/api/solutions/pending': { items: pending.length ? [{ id: 's1', author: 'ana', problem: { id: 'p1', ...PROBLEM }, kind: 'new', body: BODY, images: pending, findings: [], createdAt: '2026-12-01T00:00:00Z' }] : [] },
      '/api/profiles/ana': { ...USER, followers: 0, following: 0, stats: { solved: 0, proposed: 0, solutions: 0, badges: 0 } },
      '/api/profiles/edith': { ...EDITOR, followers: 0, following: 0, stats: { solved: 0, proposed: 0, solutions: 0, badges: 0 } },
    }[pathname]
    return route.fulfill({ json: payload ?? [] })
  })
  return submissions
}

test('Admin combina búsqueda y rol, controla el ranking y promueve a un Editor', async ({ page }) => {
  await mockApi(page, ADMIN)
  await page.goto('/panel/usuarios')
  await expect(page.getByText('3 personas', { exact: true })).toBeVisible()
  await page.getByRole('combobox', { name: 'Rol' }).selectOption('editor')
  await expect(page.getByText('1 persona', { exact: true })).toBeVisible()
  const search = page.getByRole('searchbox', { name: 'Buscar por usuario o correo' })
  await search.fill('ana')
  await expect(page.getByText('0 personas', { exact: true })).toBeVisible()
  await search.fill('edith')
  const checkbox = page.getByRole('checkbox', { name: /Aparece en el ranking: @edith/ })
  await expect(checkbox).toBeChecked()
  await checkbox.uncheck()
  await expect(checkbox).not.toBeChecked()
  await page.getByRole('button', { name: 'Nombrar Admin' }).click()
  await page.getByRole('button', { name: 'Sí', exact: true }).click()
  await expect(page.getByText('0 personas', { exact: true })).toBeVisible()
  expect(await fits(page)).toBe(true)
})

for (const account of [EDITOR, ADMIN]) {
  test(`${account.role} ve las etiquetas y envía imágenes desde el formulario de solución`, async ({ page }) => {
    const submissions = await mockApi(page, account)
    await page.goto('/perfil/ana')
    await expect(page.getByRole('heading', { name: '@ana' })).toBeVisible()
    await expect(page.getByText('Usuario', { exact: true })).toHaveCount(0)
    await page.goto('/perfil/edith')
    await expect(page.getByRole('region', { name: '@edith' }).getByText('Editor', { exact: true })).toBeVisible()

    await page.goto(PATH)
    await page.getByText('Soluciones de la comunidad', { exact: true }).click()
    await expect(page.getByRole('img', { name: ATTACHMENT.alt })).toBeVisible()
    await page.getByRole('button', { name: 'Proponer una solución' }).click()
    const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Agregar imagen' }) })
    await form.getByRole('textbox', { name: 'Solución', exact: true }).fill(BODY)
    await expect(form.getByRole('button', { name: '$ LaTeX', exact: true })).toBeVisible()
    await expect(form.getByText('Imágenes (opcional)')).toBeVisible()
    await form.locator('input[type=file]').setInputFiles({ name: 'figura.png', mimeType: 'image/png', buffer: PNG })
    await form.getByRole('textbox', { name: 'Descripción de la imagen 1' }).fill('Figura subida para la solución.')
    await form.getByRole('button', { name: 'Enviar solución' }).click()
    await page.getByRole('button', { name: 'Confirmar envío' }).click()
    await expect.poll(() => submissions).toMatchObject([{ body: BODY, images: [{ image: 'img-new', alt: 'Figura subida para la solución.' }] }])
    expect(await fits(page)).toBe(true)
  })
}

test('Editor quita imágenes en Revisión y Edición', async ({ page }) => {
  const edits = await mockApi(page, EDITOR)
  await page.goto('/panel/revision')
  const card = page.getByRole('article').filter({ hasText: '@ana' })
  await expect(card.getByRole('img', { name: ATTACHMENT.alt })).toBeVisible()
  await card.getByRole('button', { name: 'Revisar' }).click()
  await card.getByRole('button', { name: 'Quitar imagen 1' }).click()
  await expect(card.getByRole('img')).toHaveCount(0)
  await card.getByRole('button', { name: 'Revertir a original' }).click()
  await expect(card.getByRole('img', { name: ATTACHMENT.alt })).toBeVisible()
  await card.getByRole('button', { name: 'Quitar imagen 1' }).click()
  await card.getByRole('button', { name: 'Aprobar', exact: true }).click()
  await expect(card).toHaveCount(0)
  expect(await fits(page)).toBe(true)

  await page.goto('/panel/edicion?tab=soluciones')
  await page.getByRole('button', { name: 'Soluciones', exact: true }).click()
  await expect(page.getByRole('img', { name: ATTACHMENT.alt })).toBeVisible()
  await page.getByRole('button', { name: 'Editar', exact: true }).click()
  await page.getByRole('button', { name: 'Quitar', exact: true }).click()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect.poll(() => edits).toEqual([{ body: BODY, images: [] }])
  expect(await fits(page)).toBe(true)
})


test('adjuntar una imagen a la solución opcional de un problema', async ({ page }) => {
  const submissions = await mockApi(page, USER)
  await page.goto('/entrenamiento/problemas/proponer')
  await page.getByRole('textbox', { name: 'Enunciado' }).fill(PROBLEM.enunciado)
  await expect(page.getByRole('button', { name: 'Agregar imagen', exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: 'Agregar solución' }).click()
  const solution = page.locator('.tp-card-quiet').filter({
    has: page.getByRole('textbox', { name: 'Solución o respuesta (opcional)', exact: true }),
  })
  await expect(solution.getByRole('button', { name: 'Agregar imagen', exact: true })).toBeVisible()
  await expect(solution.getByText('Imágenes (opcional)', { exact: true })).toBeVisible()
  await solution.locator('input[type=file]').setInputFiles({ name: 'figura.png', mimeType: 'image/png', buffer: PNG })
  await solution.getByRole('textbox', { name: 'Descripción de la imagen 1' }).fill(ATTACHMENT.alt)
  expect(await fits(page)).toBe(true)
  await page.getByRole('button', { name: 'Enviar a revisión', exact: true }).click()
  await page.getByRole('button', { name: 'Confirmar envío', exact: true }).click()
  await expect.poll(() => submissions).toMatchObject([{
    enunciado: PROBLEM.enunciado,
    solution: '',
    images: [{ ...ATTACHMENT, image: 'img-new' }],
    includesSolutionImages: true,
  }])
})
