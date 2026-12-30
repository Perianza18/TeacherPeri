import { test, expect } from '@playwright/test'

const EDITOR = { id: 'editor-1', username: 'edith', role: 'editor', avatar: 'a04', frame: 'lapiz' }
const ORIGINAL = '  Primero contamos los colores.\n\nHay $3+1$ calcetines.\n'
const EDITED = 'Primero contamos los colores. Hay $4>3$ calcetines.'

test('revisar una solución muestra la vista previa y restaura el texto tal como se envió', async ({ page }) => {
  await page.addInitScript((user) => localStorage.setItem('teacherperi_auth', JSON.stringify({ token: 'fixture-token', user })), EDITOR)
  const item = {
    id: 'solution-1', author: 'ana', body: ORIGINAL, findings: [], createdAt: '2026-11-23T12:00:00Z',
    problem: { id: 'problem-1', codigo: 'P-1', titulo: 'Casillas', enunciado: 'Cuenta los calcetines.' },
  }
  let decision
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === `/api/solutions/${item.id}/approve`) {
      decision = route.request().postDataJSON()
      return route.fulfill({ json: { id: item.id } })
    }
    const responses = {
      '/api/auth/me': { user: EDITOR },
      '/api/notifications': { items: [], unread: 0 },
      '/api/review': { submissions: [], topics: [], folders: [] },
      '/api/solutions/pending': { items: decision ? [] : [item] },
    }
    return route.fulfill({ json: responses[path] ?? [] })
  })

  await page.goto('/panel/revision')
  const card = page.getByRole('article').filter({ hasText: '@ana' })
  await card.getByRole('button', { name: 'Revisar' }).click()
  const solution = card.getByRole('textbox', { name: 'Solución' })
  const revert = card.getByRole('button', { name: 'Revertir a original' })
  await expect(solution).toHaveValue(ORIGINAL)
  await expect(revert).toBeDisabled()
  await solution.fill(EDITED)
  await expect(card.locator('.katex math annotation')).toHaveText('4>3')
  await revert.click()
  await expect(solution).toHaveValue(ORIGINAL)
  await expect(card.locator('.katex math annotation')).toHaveText('3+1')
  await solution.fill(EDITED)
  await card.getByRole('textbox', { name: 'Mensaje para el autor (opcional)' }).fill('Gracias por tu solución.')
  await card.getByRole('button', { name: 'Aprobar', exact: true }).click()
  await expect(card).toHaveCount(0)
  expect(decision).toEqual({ body: EDITED, message: 'Gracias por tu solución.' })
})
