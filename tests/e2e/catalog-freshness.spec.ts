import { test, expect } from '../support/merged-fixtures'
import { grantSiteAccess } from '../support/helpers/site-access'
import { stubFirstBookLoan } from '../support/helpers/stub-catalog'

// A returned book kept showing "On Loan" for up to five minutes, even after a
// reload, because the page trusted the catalog saved in the browser.
test.describe('Catalog freshness', () => {
  for (const { how, act } of [
    { how: 'reloading the page', act: 'reload' },
    { how: 'coming back to the tab', act: 'refocus' },
  ] as const) {
    test(`[P0] a returned book shows as available after ${how}`, async ({ page, interceptNetworkCall }) => {
      // Given: a browser that saved the catalog while a book was on loan
      let onLoan = true
      const loadedTitle = stubFirstBookLoan(interceptNetworkCall, () => onLoan)
      await grantSiteAccess(page)
      await page.goto('/catalog')
      const title = await loadedTitle
      const card = page.locator('h3').first()
      await expect(card).toHaveText(title)
      await expect(page.getByText('All on loan', { exact: true })).toBeVisible()

      // When: the book is returned, and the patron looks again
      onLoan = false
      if (act === 'reload') await page.reload()
      else await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

      // Then: it's available again
      await expect(card).toHaveText(title)
      await expect(page.getByText('All on loan', { exact: true })).not.toBeVisible()
    })
  }
})
