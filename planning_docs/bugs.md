# Bugs

Known and not fixed yet. Delete a bug when it's fixed; `CHANGELOG.md` is the record.

- **The live database differs slightly from the migrations** (found 2026-12-29 by rebuilding it from empty). Patrons and staff see no effect, and no app code depends on any of it.
  - Missing on live: the policies "Staff can view all profiles" and "Staff can view active reservations", both from migration `0007`
  - Only on live: the function `my_active_holds()` and the index `staff_email_unique`
  - Direct write grants on `staff` were removed on live but not in a migration
  - Fix: one migration that settles each of these
- **Leftover test accounts on live.** Until 2026-12-29 each signup test run created a `playwright-signup-…` account in the live database. New runs don't. The old ones can be deleted.
