import type { InterceptNetworkCallFn } from '@seontechnologies/playwright-utils/intercept-network-call'

/**
 * Serves the seeded catalog with every copy available except the first book's,
 * which are all checked out while `isOnLoan()` is true. Other specs borrow and
 * return the same copies, so a spec can't rely on what is on loan.
 *
 * Returns the first book's title, once the page has loaded the catalog.
 */
export function stubFirstBookLoan(interceptNetworkCall: InterceptNetworkCallFn, isOnLoan: () => boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    interceptNetworkCall({
      method: 'GET',
      url: '**/rest/v1/books?*',
      handler: async (route, request) => {
        const response = await route.fetch()
        const books = (await response.json()) as { title: string; copies: { status: string }[] }[]
        const isFirstPage = new URL(request.url()).searchParams.get('offset') === '0'
        books.forEach((book, index) => {
          const isFirstBook = isFirstPage && index === 0
          if (isFirstBook) resolve(book.title.trim())
          book.copies.forEach(copy => (copy.status = isFirstBook && isOnLoan() ? 'checked_out' : 'available'))
        })
        await route.fulfill({ response, json: books })
      },
    }).catch(reject)
  })
}
