# AuthGuard Field

## Context

In ABA therapy, an insurer approves services in advance: a patient, billing codes
(CPT), a number of 15-minute units and a date range. A session outside those limits
risks not being paid, and the therapist often finds out after delivering it.

**AuthGuard** (`../AuthGuard-Interview`) is the existing web app and API. It extracts
a synthetic prior-authorization letter, a person reviews and approves it, and a
deterministic R0-R8 engine marks therapy sessions PASS, WARN or BLOCK. Identity is a
workspace cookie; there is no login. The API is the only source of truth for rules
and units.

**AuthGuard Field** (this repo, `authguard-mobile`) is the therapist's companion. It
answers one question: **"Can I run this session today, and for how long?"**

Both products are delivered together. The web app is the office view; this app is the
field view. The API is read-only from here: no endpoint, schema or migration changes.

## Product constraints

- Expo React Native, TypeScript strict, Android first (Windows development host).
- `../AuthGuard-Interview` is **read only**. If an endpoint or shape is missing, stop
  and propose it; do not change the API.
- The app has no business rules and no unit math. It builds a CSV, sends it to
  `POST /api/checks`, and renders what the API returns. It never computes PASS, WARN,
  BLOCK, units or rule ids.
- Only **non-BLOCK** results may enter the local history. That decision reads the API
  result; it is not a local rule evaluation.
- Synthetic data only, with a permanent banner saying so.
- Never show a session as allowed when a request fails, times out or returns an
  unexpected shape. Fail closed.
- Never log letter text, extracted values, patient refs, prompts or responses.
- API URL from `EXPO_PUBLIC_API_URL`; commit `.env.example`. No secrets in the bundle.
- No machine-specific paths or host commands; resolve paths relative to the repo.
- Code, comments, docs and commit messages in English.
- Check library APIs against current docs (Context7) before writing.

## Identity and API

The API lives under `/api` on `EXPO_PUBLIC_API_URL` (for example
`http://192.168.1.20:8000`). Native `fetch` is not subject to CORS, but the demo
release must be allowed to reach a cleartext LAN address (see risks).

Identity is an httpOnly, SameSite=Lax cookie named `authguard_ws`; only its SHA-256
hash is stored. The app cannot read it, and it must not try to.

- Call **`GET /api/me` once at launch, awaited**, before any other request. Every
  request that arrives without the cookie creates a new workspace. Two parallel first
  requests can mint two workspaces and the later `Set-Cookie` wins, orphaning drafts.
- The cookie must survive app restarts. This is a spike, not an assumption: Android's
  native cookie jar may be in-memory. If it does not persist, stop and propose options
  (the API is read-only).

### Endpoints

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/api/me` | — | `{ workspace_id, plan: "free"\|"pro", usage, limit }` |
| GET | `/api/samples` | — | `{ letters: [{ id, title, text }], csvs: [{ id, title, content }] }` |
| POST | `/api/extractions` | `{ text }` | `DraftAuthorization`; `402` quota, `429` daily cap, `503` extractor/draft failure |
| GET | `/api/authorizations/{id}` | — | `DraftAuthorization` |
| PATCH | `/api/authorizations/{id}` | partial patch + `confirm` | `DraftAuthorization`; `404`, `409`, `422` |
| POST | `/api/authorizations/{id}/approve` | — | `DraftAuthorization`; `409` already approved, `422` missing fields |
| POST | `/api/checks` | `{ csv }` | `{ id, results: CheckRowResult[] }`; `422` invalid CSV |

`402` detail: `{ error: "quota_exceeded", plan, usage, limit }`.
`429` detail: `{ error: "daily_cap_exceeded" }`.
`422` approve detail: `{ error: "incomplete_authorization", missing_fields: string[] }`.
`422` checks detail: `{ error: "invalid_csv", errors: [{ row, message }] }`.

### Draft evidence

Every extracted field is `Evidence<T>`:

```ts
type Evidence<T> = {
  value: T | null;
  quote: string | null;
  verified: boolean; // quote exists in the letter and contains the value
  flagged: boolean;  // verification failed; a human must confirm
};
```

`DraftAuthorization` fields: `id`, `status: "draft" | "approved" | "superseded"`,
`supersedes_id`, `patient_ref`, `payer`, `auth_number`, `start_date`, `end_date`,
`lines: { cpt_code, units_approved, period: "per_auth" | "per_week" }[]`.

Setup rules:

- Show every value with its quote. `value: null` means "not found in the letter
  (never guessed)"; it cannot be approved until edited.
- A `flagged` field needs explicit confirmation before approval. Confirm with
  `PATCH { confirm: ["patient_ref", "lines[0].cpt_code", ...] }`. Setting a value in
  the same patch also counts as confirmation.
- Missing values block approval. The client mirrors the API list: `patient_ref`,
  `payer`, `auth_number`, `start_date`, `end_date`, and every line's `cpt_code`,
  `units_approved`, `period`.
- The approve endpoint validates **missing values only**. It does not reject flagged
  fields, so the app must not call it while a flag is unconfirmed.

### Checks CSV

Exact header:

```
patient_ref,payer,cpt_code,date,minutes,provider_role,supervisor_ref,note_signed
```

- `date` is `YYYY-MM-DD`; `minutes` is an integer ≥ 0; `note_signed` is `true` or
  `false`; an empty `supervisor_ref` is allowed by the parser (R5 blocks 97153).
- Each request is a self-contained history: the engine counts only the rows sent.
  To check a candidate, send the saved history **plus the candidate row**.
- **Send rows sorted ascending by date.** The engine evaluates in `(date, row_number)`
  order, but the route zips results against CSV order; an unsorted CSV attaches
  results to the wrong rows. The candidate is the latest date and therefore last.
- `CheckRowResult` carries `row_number`, `units`, `result`, `rules` and `reasons`
  (`[{ rule, message }]`). Read the candidate's own row; do not recompute anything.
- The parser caps the body at 200,000 characters. Reject larger histories locally.

### Quota

Free = 20 extractions per workspace lifetime; Pro = 100 per billing period. Checks do
not consume quota; extractions do. The setup screen must handle `402` (show the quota
state and stop asking the API), `429` (daily cap) and `503` (extractor unavailable).
The quota badge reads `/api/me`; refresh it after an extraction.

## Demo data (verified against the API)

Prerequisites on the API host: `EXTRACTOR=fake` for deterministic extraction,
`uv run alembic upgrade head` and `uv run python -m scripts.seed_payer_config`. Without
the payer configs every 97153 row gets R8 (WARN), which changes the expected table.

The main repo's `npm run start` binds `127.0.0.1`, which a phone cannot reach. Start
the API with `uv run uvicorn app.main:app --host 0.0.0.0 --port 8000` from `api/`, or
expose it through an HTTPS tunnel and put that URL in `EXPO_PUBLIC_API_URL`.

Fixed demo date shown on screen: **Tuesday 2026-11-10**. The device clock is never used
for rules; the API evaluates the dates in the CSV.

Golden letter (`GET /api/samples`, `letters[0]`, id `sunrise-golden`, title
`Sunrise Health - prior authorization letter`):

- Payer `Sunrise Health`, patient `PT-1001`, auth `AU-2026-441707`.
- Valid `2026-09-01` through `2027-02-28`.
- `97153` = 40 units per week; `97155` = 100 units per authorization.
- Payer config (seeded): `97153` daily max 32, `97155` 24, `97156` 16, rounding
  remainder 8.

Local seeded history (this app's state, not a server endpoint):

```
PT-1001,Sunrise Health,97153,2026-11-09,480,RBT,SUP-1,true
```

480 minutes = 32 units in the Monday 2026-11-09 week. Second patient: `PT-3001`,
`Sunrise Health`, `97153`, with no authorization.

| Check (history + candidate) | Expected |
|---|---|
| PT-1001, 2026-11-10, 60 min | PASS (32 + 4 = 36 ≤ 40) |
| PT-1001, 2026-11-10, 90 min | PASS (32 + 6 = 38 ≤ 40) |
| PT-1001, 2026-11-10, 120 min | PASS (32 + 8 = 40 ≤ 40) |
| PT-1001, 2026-11-10, 150 min | BLOCK, R3 (32 + 10 > 40) |
| PT-1001, 2026-11-16, 150 min | PASS (new week, 10 ≤ 40) |
| PT-3001, 2026-11-10, any option | BLOCK, R1 (no authorization) |
| PT-1001 close, 2026-11-10, 120 min, note unsigned | BLOCK, R5 |

"Before the session" assumes supervisor `SUP-1` and a signed note; the screen says so.
"Close the session" uses the real supervisor and signed-note values, runs the final
check, and saves to history only when the result is not BLOCK.

## Screens

1. **Setup** (once): `GET /api/me`, then load the golden sample; extract, show values
   with quotes, confirm flags, approve. Persist `setup` locally. Re-entering setup
   offers "use the saved authorization" instead of spending another extraction.
2. **My day:** the two patients with a plain-language status. It states the demo date
   and the permanent synthetic-data banner.
3. **Before the session:** check 60, 90, 120 and 150 minutes, one request each, with
   the history included. Show which fit and the longest that fits. Reasons in plain
   language; the rule id in small text.
4. **Find another day** (only when the reasons include R3): check the same duration on
   `2026-11-16`. If not blocked, offer to add it to a local "Planned" list, separate
   from history. Otherwise show "Needs office review".
5. **Close the session:** real supervisor and signed-note values, final check. Save to
   history only if not blocked; otherwise show what to fix.
6. **Reset demo:** clears local state, re-seeds the history and removes the planned
   list. It never calls the API to delete anything.

## Design: Arc UI

The visual source of truth is the web app's Arc design system:
`../AuthGuard-Interview/web/src/components/arc/foundation.css` plus the component
modules next to it. Do not invent a new palette; mirror its semantic tokens.

React Native cannot parse `oklch`. Convert the Arc tokens to sRGB hex **once** in
`src/presentation/theme/tokens.ts`; components read only semantic names, never raw hex
or oklch.

### Themes

The web uses `data-accent="blue"`, Geist for display, Inter for body, a compact scale
and a dark theme. Mirror both themes and pick the accent from the table.

| Token | Light | Dark |
|---|---|---|
| background | `#ffffff` | `#141414` |
| surface | `#ffffff` | `#191919` |
| surface-raised | `#ffffff` | `#1f1f1f` |
| surface-muted | `#f8f8f8` | `#242424` |
| foreground | `#0b0b0b` | `#f2f2f2` |
| text-secondary | `#585858` | `#b4b4b4` |
| text-muted | `#7d7d7d` | `#8c8c8c` |
| border | `#e9e9e9` | `#2b2b2b` |
| border-strong | `#c4c4c4` | `#484848` |
| accent | `#0562ef` | `#6ba3ff` |
| accent-strong | `#074db7` | `#a4c7ff` |
| success | `#00774d` | `#55d69f` |
| warning | `#9f6202` | `#f2bd68` |
| danger | `#bb2c54` | `#f0738f` |
| info | `#136d9e` | `#7cc4f0` |

Semantic mapping: `PASS → success`, `WARN → warning`, `BLOCK → danger`, informational
alerts `→ info`, neutral text `→ text-secondary` / `text-muted`.

### Scale

- Fonts: display **Geist** (weight 500, tracking -0.03em, line-height 1.1); body
  **Inter** (tracking -0.01em, line-height 1.4). Load with `expo-font` `useFonts` in
  the root layout; bundle the files or use `@expo-google-fonts/geist` and
  `@expo-google-fonts/inter`.
- Type sizes: 12 / 13 / 15 / 17 / 20 / 22 / 28 / 34 / 40 px. Body default 15; inputs
  16 on phones so the keyboard never zooms (iOS rule; keep it on Android too for
  consistency).
- Spacing: 4, 8, 12, 16, 18, 20, 24, 32, 40, 48, 56, 64.
- Radii: control 14, panel 20, surface 24, pill 9999.
- Control heights: sm 32, md 40, lg 44. Touch targets are at least 44×44.
- Motion: 100 ms instant, 150 ms fast, 200 ms standard, 360 ms considered, 440 ms
  spring; enter `cubic-bezier(.16,1,.3,1)`, standard `cubic-bezier(.22,1,.36,1)`.
  Honour the OS reduced-motion setting.

### Component vocabulary

Mirror the Arc components, not their DOM:

- **Button**: `primary | secondary | ghost | danger`, `sm | md | lg`, loading state.
- **Badge**: `neutral | success | info | warning | danger`, optional dot; sizes sm/md/lg.
- **Card**: raised surface with the Arc radius and resting shadow.
- **Alert**: `info | success | warning | danger`; the danger alert uses the alert role.
- **EmptyState**, **Skeleton**, **Progress**, **UsageMeter** (used/total with the
  remaining label), **Stepper** (horizontal on wide screens, vertical on phones),
  **SegmentedControl** (duration options), **Textarea** / **TextInput** with label,
  description and error.

### Accessibility and states

- Status always has a text label, never color alone.
- Every icon-only control has an accessible name; quotes are announced with the value.
- Design and implement: loading, empty, offline, quota exceeded and server error.
- The permanent banner reads: "Demo only. Synthetic data. Letter text is sent to a
  third-party model." It cannot be dismissed.

## Out of scope

Login, calendar integration, reminders, chat booking, AI scheduling, offline sync,
sharing a workspace with the web app, app store release, payer policy, deployment.

## Done

`npm run check` passes, every expected result is verified on a phone, and the README
works from a fresh clone. Report anything you could not verify.
