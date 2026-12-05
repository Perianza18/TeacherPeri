import { test, expect } from '@playwright/test'

// «¿Confirmas el envío?»: everything that goes to Revisión asks first. The
// API is mocked; what the server accepts is tested in server/src/__tests__.
const ANA = { id: 'u-ana', username: 'ana', email: 'ana@example.test', role: 'user', avatar: 'a07', bio: '' }
const QUESTION = '¿Confirmas el envío? Lo revisará el equipo antes de publicarse.'
const SOLUTION = 'Por casillas: con 3 colores y 4 calcetines, dos son del mismo color.'
const problem = { _id: 'p1', codigo: 'TP-1', titulo: 'Calcetines', enunciado: 'Hay $10$ calcetines rojos y $10$ azules.', tema: 'Combinatoria', año: '2026', tipo: 'TeacherPeri', dificultad: 'Media' }

// `fail` makes the first send of each kind answer 500; `slow` delays answers
// so a double click lands while the first request is still open.
async function mockApi(page, { user = ANA, mineSolution = false } = {}) {
  const sent = []
  const failed = new Set()
  await page.addInitScript((u) => localStorage.setItem('teacherperi_auth', JSON.stringify({ token: 'fixture-token', user: u })), user)
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const { pathname } = new URL(request.url())
    const method = request.method()
    if (method !== 'GET') {
      const key = `${method} ${pathname}`
      sent.push(key)
      await new Promise((resolve) => setTimeout(resolve, 400))
      if (!failed.has(key)) {
        failed.add(key)
        return route.fulfill({ status: 500, json: { error: 'El servidor no respondió. Intenta de nuevo.' } })
      }
      if (key === 'POST /api/submissions') return route.fulfill({ json: { _id: 's9', codigo: 'TP-9', latest: { checks: [] } } })
      if (key === 'PUT /api/submissions/mine/s1') return route.fulfill({ json: { _id: 's1', codigo: 'TP-5' } })
      if (key.endsWith('/edit')) return route.fulfill({ json: { createdAt: new Date().toISOString() } })
      return route.fulfill({ json: { ok: true } })
    }
    const json = {
      '/api/auth/me': { user },
      '/api/notifications': { items: [], unread: 0 },
      '/api/submissions/topics': [{ _id: 't1', name: 'Combinatoria', slug: 'combinatoria', parent: null }],
      '/api/tags': [],
      '/api/submissions/folders': [],
      '/api/submissions/mine': [],
      '/api/submissions/mine/s1': { _id: 's1', codigo: 'TP-5', isPublic: false, proposal: { enunciado: 'Encuentra todos los $n$ con $n^2+1$ primo.', topics: [], tags: [], isExam: false, examFolder: null, problemNumber: null, images: [] } },
      '/api/flags/mine': [],
      '/api/solutions/mine': [{ id: 'sol1', status: 'approved', publishedBody: SOLUTION, problem: { href: '/entrenamiento/problemas/p1', label: 'Calcetines' } }],
      '/api/solutions/problem/p1': { items: mineSolution ? [{ id: 'sol1', body: SOLUTION, mine: true, author: { username: user.username, avatar: 'a07', role: user.role } }] : [] },
      '/api/problems/p1': problem,
      '/api/problems/p1/comments': [],
      '/api/problems/p1/solved': { solved: false },
      '/api/profiles/ana': { username: 'ana', avatar: 'a07', role: 'user', bio: '', followers: 0, following: 0, stats: { solved: 0, comments: 0, proposed: 0, badges: 0 }, isOwner: true, isFollowing: false, email: ANA.email },
    }[pathname]
    if (pathname.startsWith('/api/paths')) return route.fulfill({ json: [] })
    if (json === undefined) return route.fulfill({ status: 404, json: { error: 'No existe' } })
    return route.fulfill({ json })
  })
  return sent
}

// The problem page also has «Guardar» (save to a collection).
const solutions = (page) => page.locator('section[aria-labelledby="soluciones-comunidad"]')
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)

// Opens the step with `submit`, then checks: focus, locked field, «Seguir
// editando», Escape, a failed send, and a double click that sends once.
async function walkThrough(page, { submit, field, sent, request }) {
  const step = page.getByRole('group', { name: QUESTION })
  // By position: its name changes to «Enviando…» while sending.
  const confirm = step.getByRole('button').first()

  await submit.click()
  await expect(step).toBeVisible()
  await expect(confirm).toHaveText('Confirmar envío')
  await expect(confirm).toBeFocused()
  await expect(field).toBeDisabled()
  expect(sent).toEqual([])

  // Buttons are at least 44px tall and stack at 375px.
  const keep = step.getByRole('button', { name: 'Seguir editando' })
  // Measured together: moving focus may still be scrolling the page.
  const [a, b] = await step.evaluate((box) => [...box.querySelectorAll('button')].map((button) => button.getBoundingClientRect().toJSON()))
  for (const box of [a, b]) expect(box.height).toBeGreaterThanOrEqual(44)
  if (page.viewportSize().width < 640) expect(b.y).toBeGreaterThan(a.y + a.height - 1)
  else expect(Math.abs(b.y - a.y)).toBeLessThan(2)
  expect(await fits(page)).toBe(true)

  await keep.click()
  await expect(step).toBeHidden()
  await expect(field).toBeEnabled()
  await expect(submit).toBeFocused()

  await submit.click()
  await expect(confirm).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(step).toBeHidden()
  await expect(field).toBeEnabled()
  await expect(submit).toBeFocused()
  expect(sent).toEqual([])

  // The first send fails: the error shows and the step stays to retry.
  await submit.click()
  await confirm.click()
  await expect(confirm).toHaveText('Enviando…')
  await expect(confirm).toBeDisabled()
  await expect(page.getByRole('alert').filter({ hasText: 'El servidor no respondió' })).toBeVisible()
  await expect(confirm).toHaveText('Confirmar envío')
  await expect(confirm).toBeEnabled()
  await expect(field).toBeDisabled()
  expect(sent).toEqual([request])

  // A double click sends only once.
  await confirm.dblclick()
  await expect.poll(() => sent.length).toBe(2)
  await page.waitForTimeout(600)
  expect(sent).toEqual([request, request])
}

test('«Proponer un problema» pide confirmar antes de enviarlo a revisión', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/entrenamiento/problemas/proponer')
  const field = page.getByLabel('Enunciado')
  await field.fill('Encuentra todos los enteros $n$ tales que $n^2+1$ divide a $n^3+1$.')
  await walkThrough(page, { submit: page.getByRole('button', { name: 'Enviar a revisión' }), field, sent, request: 'POST /api/submissions' })
  await expect(page.getByText('quedó en revisión')).toBeVisible()
})

test('editar un problema propio pide confirmar antes de enviarlo de nuevo', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/mis-envios/s1')
  const field = page.getByLabel('Enunciado')
  await field.fill('Encuentra todos los enteros positivos $n$ con $n^2+1$ primo.')
  await walkThrough(page, { submit: page.getByRole('button', { name: 'Guardar y enviar a revisión' }), field, sent, request: 'PUT /api/submissions/mine/s1' })
  await expect(page).toHaveURL(/\/mis-envios$/)
  await expect(page.getByText('Guardamos los cambios de TP-5; quedaron en revisión.')).toBeVisible()
})

test('«Proponer una solución» pide confirmar antes de enviarla', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/entrenamiento/problemas/p1')
  await page.getByRole('button', { name: 'Proponer una solución' }).click()
  const field = page.getByRole('textbox', { name: 'Solución', exact: true })
  await field.fill(SOLUTION)
  await walkThrough(page, { submit: page.getByRole('button', { name: 'Enviar solución' }), field, sent, request: 'POST /api/solutions' })
  await expect(page.getByText('¡Gracias! Revisaremos tu solución.')).toBeVisible()
})

test('«Editar mi solución» en el problema pide confirmar antes de enviar el cambio', async ({ page }) => {
  const sent = await mockApi(page, { mineSolution: true })
  await page.goto('/entrenamiento/problemas/p1')
  await page.getByText('Soluciones de la comunidad').click()
  await page.getByRole('button', { name: 'Editar mi solución' }).click()
  const field = page.getByRole('textbox', { name: 'Solución', exact: true })
  await field.fill(`${SOLUTION} Así que basta con 4.`)
  await walkThrough(page, { submit: solutions(page).getByRole('button', { name: 'Guardar', exact: true }), field, sent, request: 'POST /api/solutions/sol1/edit' })
  await expect(page.getByText('Guardamos tu edición.')).toBeVisible()
})

test('«Editar mi solución» en Mis envíos del perfil pide confirmar', async ({ page }) => {
  const sent = await mockApi(page)
  await page.goto('/perfil/ana?tab=envios')
  await page.getByRole('button', { name: 'Editar mi solución' }).click()
  const field = page.getByRole('textbox', { name: 'Solución', exact: true })
  await field.fill(`${SOLUTION} Así que basta con 4.`)
  await walkThrough(page, { submit: page.getByRole('button', { name: 'Guardar', exact: true }), field, sent, request: 'POST /api/solutions/sol1/edit' })
  await expect(page.getByText('Guardamos tu edición; quedó en revisión.')).toBeVisible()
})

test('la edición de un autor con rol Editor también vuelve a Revisión', async ({ page }) => {
  const sent = await mockApi(page, { user: { ...ANA, role: 'editor' }, mineSolution: true })
  await page.goto('/entrenamiento/problemas/p1')
  await page.getByText('Soluciones de la comunidad').click()
  await page.getByRole('button', { name: 'Editar mi solución' }).click()
  const field = page.getByRole('textbox', { name: 'Solución', exact: true })
  await field.fill(`${SOLUTION} Así que basta con 4.`)
  await walkThrough(page, { submit: solutions(page).getByRole('button', { name: 'Guardar', exact: true }), field, sent, request: 'POST /api/solutions/sol1/edit' })
})
