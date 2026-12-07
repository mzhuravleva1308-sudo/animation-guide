# Weekly film discovery

First version of the **discovery** workflow (find + review candidates).  
This is **not** the weekly import/enrichment pipeline (`WEEKLY_FILM_IMPORT.md`).

## Safety defaults

| Action | Default |
|--------|---------|
| Hosted migration apply | **Not run** — local SQL only until you confirm |
| Scheduled live discovery | Gated by `WEEKLY_FILM_DISCOVERY_ENABLED=1` |
| Schedule live writes | Also needs `WEEKLY_FILM_DISCOVERY_LIVE=1` (otherwise dry-run) |
| Seed 50 candidates write | Needs `WEEKLY_FILM_DISCOVERY_SEED_CONFIRM=1` after dry-run |
| Approve | Sets `review_status=approved` only — **no** `films` insert, enrichment, poster, trailer, synopsis |

## Exclusion index (Researcher + Eligibility)

Built in `lib/film-discovery-exclusion.mjs` / `buildRoundExclusionIndex` (workflow).

| Source table | Included rows |
|--------------|---------------|
| `films` | all (compact identity only) |
| `film_discovery_candidates` | `pending_review`, `approved`, permanent `rejected`, retriable `rejected` |
| current run | passed candidates + permanent fails |

**Live Researcher prompt** includes the **full** compact exclusion list (every entry), one line each:

```text
- Seoul Station / 서울역 (2016)
```

Only `title`, `original_title`, `year`. No synopsis/directors/countries/etc.

Programmatic `filterResearcherCandidatesAgainstIndex` and Eligibility still re-check after the model responds.

Retriable rejects also carry prior `source_urls` in the programmatic index. Re-propose only with **new** source URLs.

Permanent `reject_reason` codes: `duplicate`, `not_animation`, `hybrid_animation`, `short_film`, `series_or_episode`, `primarily_for_children`, `not_independent_auteur_festival`.

Retriable: `insufficient_sources`, `metadata_unclear`, `eligibility_uncertain`.

Unicode-safe identity: `normalizeDiscoveryIdentityString` (NFKC, keeps `\p{L}`). Empty norms are never dedupe keys. Fuzzy (≥80 similarity) is a verification signal only — not an automatic FAIL.

Manager never receives the exclusion index (analytics brief only).

## Architecture

```text
catalog-analytics data
        │
        ▼
   Manager brief (deterministic from analyzeFilmCatalog)
        │
        ▼
   Researcher (OpenAI) → up to 3 rounds → 10 candidates
        │
        ▼
   Eligibility reviewer (deterministic + optional LLM)
        │
        ▼
   film_discovery_candidates (pending_review)
        │
        ├── Resend email (owner)
        └── /admin/film-discovery  Approve | Reject
```

Staging tables (migration `20260806_create_film_discovery_candidates.sql`):

- `film_discovery_batches`
- `film_discovery_candidates`

Statuses on candidates:

- `pending_review` — awaiting manual decision
- `approved` — approved **candidate** (not published, not enriched)
- `rejected` — rejected (optional `reject_reason`)

Public catalog still uses only `films.catalog_visible = true`. Discovery rows never appear there.

## Commands

Dry-run discovery (no persist, no email):

```bash
WEEKLY_FILM_DISCOVERY_ENABLED=1 APP_ENV=hosted npm run films:discovery -- --dry-run
```

Dry-run minimal seed (50-film fixture or your file):

```bash
npm run films:discovery-seed -- --file examples/imports/film-discovery-minimal-50.fixture.json --dry-run
```

Real seed write (only after you confirm):

```bash
WEEKLY_FILM_DISCOVERY_SEED_CONFIRM=1 APP_ENV=hosted npm run films:discovery-seed -- --file path/to/real-50.json
```

## Email recipient

Uses existing Resend infra:

1. `WEEKLY_FILM_DISCOVERY_REPORT_EMAIL` if set
2. else `WEEKLY_FILM_IMPORT_REPORT_EMAIL`

From address falls back the same way (`WEEKLY_FILM_DISCOVERY_EMAIL_FROM` → `WEEKLY_FILM_IMPORT_EMAIL_FROM` → Resend onboarding default).

## Admin UI

`/admin/film-discovery` — Approve / Reject for `pending_review` rows.  
Shows production `countries` and `primary_country` (— when uncertain).  
API: `POST /api/admin/film-discovery/review` with `{ id, action, reject_reason? }`.

Researcher must consider `primary_country` on every candidate (evidence rules in `PRIMARY_COUNTRY_RESEARCH_BRIEF`); leave null when unsure. Co-productions without a primary get a soft release warning `missing_primary_country` (not a hard blocker).

## Relation to weekly import

| | Discovery | Import queue |
|--|-----------|--------------|
| Table | `film_discovery_candidates` | `film_import_queue` |
| Goal | Find + manual gate | Enrich + insert into `films` |
| Schedule | Thu 22:00 UTC (gated) | Fri 18:00 UTC |
| Email | discovery report | import run report |

Approved discovery candidates are **auto-enqueued** into `film_import_queue` with `origin=discovery_release` and `catalog_visible=false`. Prep starts **immediately after Approve** (same `process-film-batch` path; profile scores deferred). Public visibility is a separate **batch Go Live** on `/admin/film-releases` (scores **only the new film IDs** for every profile; likes still use full rebuild jobs). Already-filled staging fields are preserved and never overwritten.

See migration `20260815_discovery_release_queue.sql` for `release_status` / checklist columns.

## Media curator

Order: Manager → Researcher → Eligibility → **Media curator** → email → manual approve/reject.

Media curator fills staging-only external poster/trailer fields (TMDB `poster_path` → `image.tmdb.org/t/p/w500`, YouTube trailer via existing TMDB/YouTube selection). It does **not** write `films`, Storage `film-posters`, synopsis, mood, or festivals.

Trailer priority:

1. TMDB `Trailer` + `official=true` (prefer `iso_639_1=en` among ties)
2. Official TMDB `Teaser`
3. Official TMDB `Clip` (beats fan/unofficial Trailers — e.g. Hair High HD preview)
4. Other TMDB `Trailer` on identity-confirmed match
5. Trusted-channel Clip
6. If the chosen TMDB trailer is **non-English and has no English-subtitle signal**, YouTube search for **original language + English subtitles** (may replace that TMDB pick). Skipped after first 429 in a run.
7. If TMDB has **no** Trailer/Teaser/Clip and the film is not English-original, same YouTube **original + English subtitles** pass first, then general YouTube search
8. Otherwise keep the non-English TMDB trailer, or use the general YouTube result
9. General YouTube ranking prefers `english_accessible` cuts; an English **release title** (when original title differs) counts as english-accessible even without “English subs” wording
10. Otherwise `media_partial` / `media_failed` — no random video

Channel resolve for TMDB Clip trust uses YouTube **oEmbed** (not Search API quota).

Statuses: `media_pending` | `media_complete` | `media_partial` | `media_failed` | `media_needs_review`.

Media-only for existing seeds:

```bash
APP_ENV=hosted npm run films:discovery-media -- --source manual_seed --dry-run
WEEKLY_FILM_DISCOVERY_MEDIA_CONFIRM=1 APP_ENV=hosted npm run films:discovery-media -- --source manual_seed
```

Requires migration `20260807_film_discovery_candidates_media.sql` before real writes.

## Content curator + Content reviewer

Order: … → Media curator → **Content curator** → **Content reviewer** → optional single revision → email → manual approve/reject.

Staging fields mirror `films`: `synopsis`, `the_mood`, `technique`, `moods`, plus minimal service fields `content_status` (`pending` | `ready` | `ready_with_note` | `failed`), `content_note`, `content_revision_count` (0–1), `content_updated_at`. Reviewer/research diagnostics stay in dry-run JSON only. Style guide: `lib/film-discovery-content-style-guide.mjs` (`CONTENT_STYLE_GUIDE_VERSION`).

Content-only backfill (no email, no films write):

```bash
APP_ENV=hosted npm run films:discovery-content -- --source manual_seed --dry-run
WEEKLY_FILM_DISCOVERY_CONTENT_CONFIRM=1 APP_ENV=hosted npm run films:discovery-content -- --source manual_seed
```

Requires migration `20260808_film_discovery_candidates_content.sql` before real writes.
