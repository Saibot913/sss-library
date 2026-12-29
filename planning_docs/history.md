# History

What was built and the reasons worth remembering. `CHANGELOG.md` has the full list.

## 2026-12: tests off the live library, BMAD removed
- Tests run against a throwaway local database with made-up books. They used to borrow real ones.
- The BMAD review skills were removed because nothing used them. The hook that blocks bad Playwright patterns stays.

## 2026-11: email, issue form, Thought for the Day retired
- Sign-in emails send from the library's own Gmail through Supabase custom SMTP, and arrive in the inbox.
- Help page's "Report an Issue" opens a Google Form. Reviews and volunteer sign-up are Google Forms too.
- Thought for the Day was retired. Code and lessons: [archive/thought-for-the-day](archive/thought-for-the-day/README.md). `/thought` redirects home and the table is still in the live database.
- Category data was cleaned up and the staff list reviewed.

## 2026-10: v1 loan lifecycle
- available -> reserved (5 days) -> checked out by the patron -> return shelf -> staff put it back. Staff can release a reservation but don't mark pickups.
- Reservations expire when someone next loads the catalog or reserves. There is no scheduler.
- No confirmation or reminder emails, on purpose: the dialog and My Books show the collect-by date.
- Dashboard counts were checked and are right: "Active holds" includes 5-day reservations, and returned books leave "Active loans".
- The site password was removed; first-time visitors get a sign-in popup.
- Each copy's `location` code shows to patrons as "Section".
- Browser tests run one at a time, because two of them share a test patron.

## 2026-09: MVP
- **Codes instead of magic links.** A link opens the session on whichever device reads the email, which breaks on the shared front-desk iPad.
- **Ready for Pickup list instead of automatic emails.** Emailing patrons needed a paid domain, so staff contact people on the waitlist themselves.
- **Live updates** through Supabase Realtime. A released hold reaches the patron's own browser on a private channel.
- **Returns had never worked.** A name clash in `staff_return_book()` made every return fail silently (`0025`). The staff list had a date type mismatch (`0021`).
- **Checkout** broke because the cart covered the sign-in form, and the profile form could open off-screen.
- **Covers** come from Google Books, then Open Library. Most of these titles are in neither, so the 📖 placeholder is normal, not a bug. A failed lookup is never remembered as "no cover".
- Titles became editable (`0023`), the waitlist opened, and the cart hold went back to 5 minutes.
- Hosting is Netlify: `main` goes live, each PR gets a preview.
