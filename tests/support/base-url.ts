// Shared by playwright.config.ts and auth-fixture.ts so the two can't drift.
// Not 8457: a `pnpm dev` already running there talks to the live library.
export const PORT = process.env.PORT || '8458'

export function getBaseUrl(): string {
  return `http://localhost:${PORT}`
}
