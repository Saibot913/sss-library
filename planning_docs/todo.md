# TODO

Open items only, checked against the code and the live catalog on 2026-12-29. Delete an item when it's done; `CHANGELOG.md` is the record. Bugs are in [bugs.md](bugs.md), finished work and why things are the way they are in [history.md](history.md), ideas for later in [future-features.md](future-features.md). Feature work still to build is listed in [project-instructions/README.md](../project-instructions/README.md).

## Time-sensitive

- [ ] **Old Thought for the Day importer.** It writes with a legacy Supabase key and stops by itself when Supabase retires those at the end of 2026. Its Apps Script is in an account we don't have. Its owner can delete the trigger to avoid failure emails.

## Book data (staff can fix these in Manage Books)

- [ ] No author: `GV01.01-E` Gita Vahini, `GSK01` Glory of Sri Krishna, `PH01` Purifying the Heart
- [ ] No tags: `TH01` Transformation of the Heart, `TMF01` To My Father, `US01` Uniqueness of Swami and His Teachings
- [ ] No publisher: `PH01`, `US01`, `TS01` Teachings of Sri Satya Sai Baba
- [ ] Rename book code `GV01.01-E` to drop the leftover `.01` (the other Vahinis are `DMV01-E` and `UV01-E`). Cosmetic.

These show as blank on the book page and leave the book out of Similar Titles. Nothing breaks.

## Decisions, no rush

- [ ] **Two overlapping analytics systems.** `staff_analytics()` and `record_page_view()` exist in the database but nothing in the app uses them. The dashboard uses `staff_dashboard_stats()` and `staff_dashboard_extra()`. Keep one.
- [ ] **BMAD review skills are a major version behind** (6.12, latest 7.3 on 2026-12-29). They still work. Version 7 has a new installer and renames the two test skills, so moving means reinstalling, then updating `AGENTS.md`, `.gitignore`, `.gitleaks.toml` and `tests/README.md`.
- [ ] **Honor system.** A patron can tap Check Out or Return without being at the center. Decide whether that's fine for good.
- [ ] **Email limit.** Sign-in codes go through Gmail, about 500 a day. If that's ever hit, or codes start landing in spam, move to a mail service with our own domain.
