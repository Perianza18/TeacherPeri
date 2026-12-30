import { expect, test } from '@playwright/test'

test('the old resources address opens Recursos externos', async ({ page }) => {
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url())
    const items = url.searchParams.get('source') === 'external' ? [{ _id: 'a'.repeat(24), title: 'Revista Tzaloa', summary: 'Resumen.', sourceOrganization: 'OMM' }] : []
    return route.fulfill({ json: url.pathname === '/api/categories' ? [] : { items, total: items.length, totalPages: 1 } })
  })
  await page.goto('/recursos')
  await expect(page).toHaveURL(/\/entrenamiento\/recursos$/)
  await expect(page.getByRole('heading', { name: 'Recursos externos', level: 1 })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Revista Tzaloa' })).toBeVisible()
})
