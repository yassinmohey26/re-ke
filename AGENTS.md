<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# HARD RULE — Write Approval (no exceptions)

**No script may be run with `--execute`, `--apply`, or any other direct-write flag under any circumstances unless Yassin has posted explicit written approval in this chat for that specific batch of changes.**

- Before ANY write is proposed: show Yassin the actual draft text (the full content that will be written, not a summary or a count).
- Wait for an explicit, written "approved / go ahead / apply" message from Yassin covering that specific batch.
- A completed dry-run report is NOT approval. Being told a step is "recommended" is NOT approval. Approval from the question tool dialog is NOT approval unless Yassin also posts written confirmation of the exact batch.
- When in doubt, do not write. Run dry-run / read-only modes only, or ask.

This rule covers all scripts that mutate the Supabase database or any other live data. Violations are treated as serious process failures.

**Broken/failed approved scripts at execute-time:** If a previously-approved script fails, is non-functional, or needs modification when it is actually run, the agent must STOP. Do not silently write a replacement write-loop (or any other substitute implementation) and run it, even if the agent is confident it does the same thing. Instead: show Yassin the corrected code / the diff of what needs to change, and wait for fresh explicit written approval before running it. This counts as a NEW batch requiring its own approval — it is NOT a continuation of the old approval. A failed run or a non-functional script never authorizes a substitute write path by itself.

# Session — Jul 30 2026: Translation Cleanup (German→Locale)

## Scripts
- `scripts/one-off/translations/translation-audit-huge.cjs` — multi-locale German word audit against Supabase
- `scripts/one-off/translations/fix-ar.cjs` — AR word-level replacements (22 rows)
- `scripts/one-off/translations/fix-ar-content.cjs` — AR title + sentence translation (21 rows)
- `scripts/one-off/translations/fix-ar-exact.cjs` — AR exact body matches (23 rows)
- `scripts/one-off/translations/fix-ar-last.cjs` — AR final stragglers (6 fields)
- `scripts/one-off/translations/fix-word-replacements.cjs` — FR/HU/RU universal word replacements

## Result
| Locale | Before | After |
|--------|--------|-------|
| EN | 0 | 0 |
| AR | ~89 | 0 |
| FR | ~89 | 0 |
| HU | ~101 | 0 |
| RU | ~78 | 0 |

**Total: 0 German words across 26 tours × 6 locales.**

# Session — Jul 30 2026: Full Site Hardcoded Text Audit

## Files scanned
- 19 marketing pages under `app/[locale]/(marketing)/`
- 46 components under `components/`
- 7 layout/utility files
- 6 locale message files under `messages/*.json`

## Issues found (3 → 0)
| File | Issue | Fix |
|------|-------|-----|
| `components/tours/InteractivePricingTable.tsx:39-41` | Hardcoded `"Person"/"Personen"` | Added `t('person')` key |
| `app/[locale]/(marketing)/terms/page.tsx:78` | Hardcoded locale-checked `"Address"` | Replaced with `t('contact.addressLabel')` |
| `app/[locale]/(marketing)/kontakt/page.tsx:203-211` | 6 hardcoded German FAQs | Moved to `contact.faqQ1–faqA6` keys |

## New translation keys added (`messages/*.json`)
- `tours.person` — singular "Person" (6 locales)
- `terms.contact.addressLabel` — "Address" label (6 locales)
- `contact.faqSectionTitle`, `faqSectionDesc`, `faqQ1–6`, `faqA1–6` — contact page FAQs (6 locales)**

# Session — Aug 09 2026: Full Itinerary Rewrites (FR/HU/RU)

Word-level replacements couldn't fully clean itineraries, so flagged tours got **full professional rewrites** of every itinerary step.

## Scripts
- `scripts/one-off/translations/itin_full_locale.cjs` — READ-ONLY dump of DE + locale itinerary for flagged tours → `{locale}_itin_full.json`
- `scripts/one-off/translations/itin_audit_locale.cjs <fr|hu|ru>` — READ-ONLY itinerary audit; has **per-locale native-word exclusions** (`fr`: `des`,`Tour`; `hu`: `mit`; `ru`: none)
- `scripts/one-off/translations/fix-fr-itineraries.cjs` — 22 FR full rewrites (flag `--apply`)
- `scripts/one-off/translations/fix-hu-itineraries.cjs` — 23 HU full rewrites (flag `--apply`)
- `scripts/one-off/translations/fix-ru-itineraries.cjs` — 21 RU full rewrites (flag `--execute`)

## Data model notes
- `content_translations.itinerary` is NULL — itineraries live in `content` (JSON array of `{title, content}` steps). Audits read `itinerary ?? content`.

## Result
| Locale | Rewrites | Audit after |
|--------|----------|-------------|
| FR | 22 | 0 flagged (29 clean) |
| HU | 23 | 0 flagged (29 clean) |
| RU | 21 | 0 flagged (29 clean) |

**Total: 66 itinerary rewrites applied; 0 German words remain.** `des`/`Tour` (native FR) and `mit` (native HU) are known false positives, excluded per-locale in the audit.

# Session — Aug 11 2026: Homepage Featured Destinations (superseded)

## Current truth (updated Aug 11 2026)
- **Homepage displays ALL destinations** returned by `getDestinations(locale)` — there is **no 5-destination homepage cap** and no featured filter.
- **`featured` / `display_order` are no longer used** by the destination dashboard or homepage visibility. The dashboard form has no star toggle / position / homepage-column controls (those keys were removed from `app/ZAIMOZ/admin-i18n.ts` too).
- **The database columns may remain** because migration `supabase/migrations/009_destinations_featured.sql` has already been applied — they are inert for dashboard/homepage purposes.
- Destination CRUD mutations **still trigger revalidation** via `revalidateDestinationPages()`.

## Data model
- `destinations.featured` (boolean) + `destinations.display_order` (int, nullable) exist from migration `009`. Not used by the dashboard or homepage anymore; kept only because the migration is already applied.
- Migration seeds the original 5 homepage destinations as featured with positions 1-5 and adds `idx_destinations_featured_display_order`.

## Files
- `supabase/migrations/009_destinations_featured.sql` — ALTER TABLE + index + seed (applied; columns now inert)
- `lib/data/tours.ts` — `Destination` interface carries `featured`/`display_order` (mapped in `mergeDestinationTranslation`); `getDestinations()` returns all rows ordered `created_at` ASC
- `app/[locale]/(marketing)/page.tsx` — homepage renders ALL destinations, no featured filter or cap
- `components/sections/Destinations.tsx` + `Destinations.module.css` — renders all cards (`grid-auto-rows` lets extra cards flow)
- `app/api/admin/destinations/route.ts` + `[id]/route.ts` — POST/PUT/DELETE CRUD; all mutations call `revalidateDestinationPages()`
- `app/api/admin/destinations/revalidate.ts` — `revalidatePath('/[locale]')`, `/destinationen`, and `/destinationen/[slug]` for all 6 locales
- `app/ZAIMOZ/destinations/page.tsx` + `page.module.css` — plain create/edit form (name, slug, tagline, description, image), no featured controls

## i18n
Admin UI strings live in `app/ZAIMOZ/admin-i18n.ts` (per-admin, not in `messages/*.json`). Homepage section strings are in `messages/*.json` under `homeDest`.

# Session — Aug 11 2026: Fix Destination CREATE not-null `name` regression

## Bug
POST `/api/admin/destinations` failed with `null value in column "name" of relation "destinations" violates not-null constraint` even when the dashboard form contained a valid name (e.g. "sohag").

## Root cause
The committed POST handler inserted only `slug` + `image`, omitting `name` (and `tagline`/`description`).

## Fix (working copy, uncommitted)
- `app/api/admin/destinations/route.ts` POST now:
  - validates `name` → HTTP 400 `"Destination name is required"` when missing/blank
  - inserts `name` explicitly (plus `tagline`/`description`)
  - defaults `featured` to false and `display_order` to null (not part of the dashboard form)
  - calls `revalidateDestinationPages()`
- `app/ZAIMOZ/destinations/page.tsx` sends `{ name, slug, tagline, description, image }`.

## Constraints honored
- `destinations.name` NOT NULL is untouched; no schema change; no new migration.
- Homepage behavior unchanged (renders all destinations); featured/position NOT reintroduced as homepage controls.

## Verification status
- `npx tsc --noEmit` passes; `npm run build` exits 0.
- Live POST test skipped by decision (no admin credentials used, no temp auth user created). User verifies create/edit from the dashboard.

# Session — Aug 11 2026: Home destination cards reuse Trips/Search filter

## Goal
Make a Home page destination click behave exactly like selecting that destination in the Trips/Search filter.

## Root cause of 21 vs 29
- Home card previously linked to `/destinationen/<slug>`, whose page filtered `t.destinationSlug === slug` → 21 tours for Hurghada.
- The Trips/Search page destination filter is a **no-op for non-special destinations** (only `SPECIAL_DEST_SLUGS` = el-quseir/marsa-alam/kairo/luxor trigger the hardcoded `LONG_DISTANCE_SLUGS` filter), so selecting Hurghada there shows **all 29 tours**.

## Change (smallest possible, no schema change)
- `components/sections/Destinations.tsx` — home card links to `/touren?destination=<slug>` (was `/destinationen/<slug>`).
- `app/[locale]/(marketing)/touren/ToursClient.tsx` — `appliedDestination` now initializes from the `destination` URL param (`useState(paramsDest)`), so landing on `/touren?destination=hurghada` applies the exact same filter as manually selecting + searching.

## Result
Home → Hurghada → `/touren?destination=hurghada` → the existing ToursClient filter runs → same trip count as the Trips/Search page (29). No second filtering implementation; no hardcoded counts.

## Verification
- `npx tsc --noEmit` passes; `npm run build` exits 0.
- The `/destinationen/<slug>` detail page still exists unchanged for direct destination links.

# Session — Aug 11 2026: Premium redesign of the 3 category cards on the Tours page

## Scope
UI-only redesign of the 3 category cards (Cultural / Snorkelling / Safari) in `ToursClient.tsx`. No filter logic, navigation, images, data, or schema changes.

## Changes
- `app/[locale]/(marketing)/touren/ToursClient.tsx`
  - Cards are now data-driven via a `categoryCards` array (key, exact same image URL, title, desc, count, `lucide-react` icon: `Pyramid`/`Waves`/`Compass`).
  - `categoryCounts` useMemo computes per-type counts using the **exact same `TYPE_MAP`** as the type filter — no hardcoded counts.
  - Click behavior unchanged: `onClick={() => { toggleDraftType(card.key); handleSearch(); }}`.
  - Added `toursWord` to the `translations` Props.
- `ToursClient.module.css` — redesigned cards: 3-up desktop (24px gap), 440px height, 24px radius, bottom-left gradient overlay, top circular icon badge, brand-blue `#1B4FD8` "View Tours" pill + arrow, frosted-glass count pill, hover = lift (`translateY(-8px)`) + image zoom (`scale(1.06)`) + CTA/arrow slide. RTL-safe (logical properties + `[dir='rtl']` arrow flip). Responsive: ≤900px = 2-up (340px), ≤600px = 1-up (300px).
- `app/[locale]/(marketing)/touren/page.tsx` + `destinationen/[slug]/page.tsx` — pass `toursWord` translation.
- `messages/{de,en,fr,hu,ru,ar}.json` — new `tours.toursWord` key for the count pill label (de "Touren", en "tours", fr "tours", hu "túra", ru "туров", ar "رحلة").

## Result
Counts render dynamically (13 / 10 / 6 for cultural/snorkel/safari on the current data; sum 29 = all tours). `npx tsc --noEmit` passes; `npm run build` exits 0; dev server serves `/de/touren` with all 3 new cards + pills present.

# Session — Sep 05 2026: Booking card age ranges linked to Child Discounts

## Bug
Booking card guest counters (Adults/Children/Infants) showed hardcoded age ranges from `messages/*.json` (`booking.adultsAge/childrenAge/infantAge` = "Age 11+", "Age 3 – 10", "Age 0 – 2") instead of the tour's actual Child Discounts tiers.

## Fix (single source of truth)
- `lib/child-discounts.ts` — added `findTierForAdult()` (highest `full_price` tier, else last tier) and `getBookingAgeLabels(tiers, locale)` returning `{adults, children, infants}` age strings via the same `formatAgeLabel` used by `TourDiscountTable`.
- `components/tours/TourBookingContext.tsx` — exposes resolved `childDiscounts` (tiers) on the context value.
- `components/tours/TourBookingSidebar.tsx` — guest-counter subtitles now render `getBookingAgeLabels()` (locale via `useLocale()`).
- Checkout form synced too: `app/api/tours/[slug]/route.ts` returns `childDiscounts`; `app/[locale]/(marketing)/booking/page.tsx` passes it; `components/forms/BookingForm.tsx` renders `getBookingAgeLabels()`.
- `messages/{de,en,fr,hu,ru,ar}.json` — removed the now-unused `adultsAge`/`childrenAge`/`infantAge` keys.

## Semantics
Adults = tier whose price is Full Price (highest one if several); Children = tier matching age 5 (`findTierForChild`, same tier the pricing engine uses); Infants = tier matching age 0 (`findTierForInfant`). Defaults (0–2 free / 3–10 50% / 11+ full) still apply when a tour has no rows.

## Verification
- `npx tsc --noEmit` clean; `npm run build` exits 0 (build needs `STRIPE_SECRET_KEY` env — pre-existing gap, unrelated).
- Live prod server: `mahmya-insel-ausflug-hurghada` (custom 0–2 free / 3–7 50% / 8+ full) card shows "Ab 8 Jahre / 3–7 Jahre / 0–2 Jahre" = discount table, de + en. `reiten-in-hurghada…` (3–10 & 11+ both full_price) card adults = "Ab 11 Jahre" (highest full-price tier). Default-tier tour (dolphin-house) shows 0–2/3–10/11+ matching the table. Checkout form verified in browser: same labels as table.
