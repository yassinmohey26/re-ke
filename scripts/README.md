# scripts/

> ⚠️ **Many of these scripts WRITE to the live Supabase database** (or to `messages/*.json`,
> `lib/`, `public/`). **Do not run any script that writes data without Yassin's explicit
> written approval for that specific batch** — see the HARD RULE in `AGENTS.md`.
> A dry-run is not approval. When in doubt, don't run it.

## Active (kept in place)

| File | Purpose |
|------|---------|
| `seed-admin.js` | Creates the admin Supabase Auth user. Used by `npm run seed:admin`. **Writes to Supabase.** |
| `reviews.test.ts` | Unit tests for review logic (stubbed Supabase, no network). |
| `reviews-migration.test.cjs` | Tests the reviews SQL migration in an in-memory PGlite DB (see header for setup). |

## `one-off/` — archive of scripts that were run once

Kept for history and reference only. They are excluded from `tsc` (`tsconfig.json`) and
`eslint` (`eslint.config.mjs`). Run them from the **repo root**
(e.g. `node scripts/one-off/translations/itin_audit_locale.cjs fr`); paths to
`.env.local`, `messages/`, `public/`, `lib/` and `supabase/migrations/` were updated when the
files were moved here. Some were already broken before the move (e.g. a few of the
`supabase/*blog*` scripts don't parse) and `tours-data/fetch-itineraries.cjs` still uses
Prisma, which is no longer installed.

| Folder | Contents |
|--------|----------|
| `translations/` | Locale audits and fixes (AR/FR/HU/RU/EN): word replacements, itinerary rewrites, FAQ fixes, translation batches, their dumps/dry-run reports. |
| `tours-data/` | Tour import/scraping, price tables, destinations, descriptions, itinerary fetch/fix, airport-transfer seed. |
| `db-schema/` | Column additions, migration runners, schema/table inspection, pricing/featured data migrations. |
| `images/` | Image migration / gallery copy to Cloudinary. |
| `supabase/` | Helper scripts and JSON data that used to live in `supabase/` (blog/FAQ/AR translation work, SQL generators). The SQL files themselves stay in `supabase/`. |
| `root/` | Scripts (and their output files) that used to sit in the repo root: `messages/*.json` patchers, schema/transform fixers, WordPress tour parsing, pricing checks. |
| `scratch/` | Former `scratch/` folder: probes, batch write proposals, rollback script. |
| `seo-spam-audit/` | SEO spam audit results, removal draft and progress notes. |

SQL migrations live in `supabase/migrations/` and were not touched.
