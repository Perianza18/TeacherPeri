import { test, expect } from '@playwright/test'

// Browser fixture for /rankings. Who is counted and how is tested against the
// database in server/src/__tests__/rankings.test.js; here we check the
// podium, the countdown, following from the page and switching
// between Problemas / Soluciones and this week / this month.
const ME = { id: 'u-lalo', username: 'lalo', email: 'lalo@example.test', role: 'user', avatar: 'a04', frame: 'bronce' }
const person = (username, value, rank, extra = {}) => ({ rank, value, user: { username, avatar: 'a04', avatarColor: null, frame: 'lapiz', role: 'user' }, isMe: false, isFollowing: false, ...extra })
const ITEMS = [person('ana', 90, 1), person('beto', 60, 2, { isFollowing: true }), person('caro', 30, 3), person('dani', 25, 4), person('lalo', 10, 5, { isMe: true })]

async function mockApi(page, { signedIn, team = false, unranked = false, empty = false, populatedSolutions = false }) {
  const calls = { rankings: [], follows: [] }
  if (signedIn) await page.addInitScript((user) => localStorage.setItem('teacherperi_auth', JSON.stringify({ token: 'fixture-token', user })), ME)
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/api/rankings') {
      calls.rankings.push(url.search)
      const type = url.searchParams.get('type')
      const period = url.searchParams.get('period')
      const items = (type === 'solutions' && !populatedSolutions) || empty ? [] : ITEMS
      const week = { from: new Date(Date.now() - 2 * 86400e3).toISOString(), to: new Date(Date.now() + 5 * 86400e3).toISOString() }
      return route.fulfill({ json: { type, period, ...week, total: items.length, items, me: signedIn ? (team ? { rank: null, value: 0, of: 5, reason: 'team' } : unranked ? { rank: null, value: 0, of: 5, reason: 'none' } : { rank: 5, value: 10, of: 5 }) : null } })
    }
    if (url.pathname.endsWith('/follow')) {
      calls.follows.push(`${route.request().method()} ${url.pathname}`)
      return route.fulfill({ json: { followers: 1, following: 1 } })
    }
    const json = { '/api/auth/me': { user: ME }, '/api/notifications': { items: [], unread: 0 } }[url.pathname]
    return route.fulfill({ json: json ?? { items: [] } })
  })
  return calls
}

test('seguir y dejar de seguir desde el podio', async ({ page }) => {
  const calls = await mockApi(page, { signedIn: true })
  await page.goto('/rankings')
  await expect(page.getByRole('heading', { name: 'Rankings' })).toBeVisible()
  await expect(page.getByText(/La semana cierra en/)).toBeVisible()
  const podium = page.getByRole('list', { name: 'Podio de problemas' })
  await expect(podium.getByRole('link', { name: '@ana' })).toBeVisible()

  await page.getByRole('button', { name: 'Seguir a @ana' }).click()
  await expect(page.getByRole('button', { name: 'Dejar de seguir a @ana' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Dejar de seguir a @beto' }).click()
  await expect(page.getByRole('button', { name: 'Seguir a @beto' })).toBeVisible()
  expect(calls.follows).toEqual(['PUT /api/profiles/ana/follow', 'DELETE /api/profiles/beto/follow'])

  await page.getByRole('link', { name: '@caro' }).click()
  await expect(page).toHaveURL(/\/perfil\/caro$/)
})

test('las cuatro vistas muestran solo los tres primeros lugares', async ({ page }) => {
  await mockApi(page, { signedIn: true, populatedSolutions: true })
  await page.goto('/rankings')
  for (const [tipo, semana] of [
    ['Problemas', 'Esta semana'],
    ['Soluciones', 'Esta semana'],
    ['Soluciones', 'Este mes'],
    ['Problemas', 'Este mes'],
  ]) {
    await page.getByRole('button', { name: tipo, exact: true }).click()
    await page.getByRole('button', { name: semana, exact: true }).click()
    const main = page.getByRole('main')
    const podium = main.getByRole('list', { name: `Podio de ${tipo.toLowerCase()}` })
    await expect(podium.getByRole('link', { name: '@ana' })).toBeVisible()
    await expect(main.getByRole('listitem')).toHaveCount(3)
    await expect(main.getByRole('link', { name: /@dani|@lalo/ })).toHaveCount(0)
    await expect(main.getByText(/^(4|5)\.$/)).toHaveCount(0)
    await expect(main.getByRole('status')).toHaveCount(0)
  }
})

test('cambiar de ranking y de periodo; sin sesión, seguir pide entrar', async ({ page }) => {
  const calls = await mockApi(page, { signedIn: false })
  await page.goto('/rankings')
  await page.getByRole('button', { name: 'Soluciones' }).click()
  await expect(page).toHaveURL(/tipo=soluciones/)
  await expect(page.getByText(/^Cada semana gana/)).toBeVisible()
  await page.getByRole('button', { name: 'Este mes' }).click()
  await expect(page).toHaveURL(/periodo=mes/)
  await expect.poll(() => calls.rankings.at(-1)).toBe('?type=solutions&period=month')
  await expect(page.getByText(/mensual!/)).toBeVisible()
  await expect(page.getByText(/La semana cierra en/)).toHaveCount(0)
  await expect(page.getByText(/^Cada semana gana/)).toHaveCount(0)

  await page.getByRole('button', { name: 'Problemas' }).click()
  await page.getByRole('button', { name: 'Seguir a @ana' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByText('Tu lugar')).toHaveCount(0)
})

test('el ranking no muestra el aviso del equipo ni el párrafo eliminado', async ({ page }) => {
  await mockApi(page, { signedIn: true, team: true })
  const response = page.waitForResponse((res) => res.url().includes('/api/rankings'))
  await page.goto('/rankings')
  await response
  await expect(page.getByRole('heading', { name: 'Rankings' })).toBeVisible()
  await expect(page.getByText('El equipo no aparece en los rankings.')).toHaveCount(0)
  await expect(page.getByText(/Solo cuenta lo que el equipo acepta/)).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveCount(0)
})

test('sin lugar esta semana no muestra el panel ni el botón Proponer', async ({ page }) => {
  await mockApi(page, { signedIn: true, unranked: true })
  await page.goto('/rankings')
  await expect(page.getByRole('list', { name: 'Podio de problemas' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveCount(0)
  await page.getByRole('button', { name: 'Soluciones' }).click()
  await expect(page.getByRole('list', { name: 'Podio de soluciones' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^Proponer( un problema)?$/ })).toHaveCount(0)
})

test('un ranking vacío muestra solo el podio, en cualquier tipo y periodo', async ({ page }) => {
  await mockApi(page, { signedIn: true, unranked: true, empty: true })
  for (const tipo of ['problemas', 'soluciones']) {
    for (const periodo of ['semana', 'mes']) {
      await page.goto(`/rankings?tipo=${tipo}&periodo=${periodo}`)
      await expect(page.getByText('¡Puede ser tuyo!')).toHaveCount(3)
      await expect(page.getByText('¡El podio está vacío!')).toHaveCount(0)
      await expect(page.getByRole('status')).toHaveCount(0)
      await expect(page.getByRole('link', { name: /^Proponer( un problema)?$/ })).toHaveCount(0)
    }
  }
})

test('los enlaces anteriores siguen funcionando', async ({ page }) => {
  await mockApi(page, { signedIn: false })
  for (const [semana, label] of [['actual', 'Esta semana'], ['pasada', 'Este mes']]) {
    await page.goto(`/rankings?semana=${semana}`)
    await expect(page.getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'true')
  }
})

test('con «reducir movimiento», los nombres del podio se ven', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await mockApi(page, { signedIn: false })
  await page.goto('/rankings')
  const name = page.getByRole('link', { name: '@ana' })
  await expect(name).toBeVisible()
  // toBeVisible ignores opacity, so check every element around the name.
  const opacity = await name.evaluate((el) => {
    let lowest = 1
    for (let node = el; node; node = node.parentElement) lowest = Math.min(lowest, Number(getComputedStyle(node).opacity))
    return lowest
  })
  expect(opacity).toBe(1)
})
