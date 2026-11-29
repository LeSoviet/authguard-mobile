# AuthGuard Field

The therapist's phone companion to [AuthGuard](../AuthGuard-Interview). It answers one
question before a session: **can I run this session today, and for how long?**

**The API decides. This app asks, shows and records.** Every PASS / WARN / BLOCK, every
unit count and every rule id comes from `POST /api/checks`. Nothing in this repo computes
a rule, a unit or an outcome, and a failed, timed-out or unparseable response is never
rendered as allowed.

Product contract: [`docs/MOBILE_SPEC.md`](docs/MOBILE_SPEC.md). Build order and decisions:
[`PLAN.md`](PLAN.md). Repo rules: [`AGENTS.md`](AGENTS.md).

## Status

Built and verified in this repository:

- `npm run check` (eslint, `tsc --noEmit` strict, Jest + React Native Testing Library).
- The full API flow against a live `EXTRACTOR=fake` instance:
  `me → samples → extract → approve → checks`, including the expected-results table below
  (`npm run test:api`), direct and through the dev proxy over the LAN address.
- An Android bundle produced by Metro (`npx expo export --platform android`).
- The app recovers from a lost workspace: if the saved authorization is not in the current
  workspace the setup state is cleared and the app asks for a new extraction.
- A floating help button opens a right-side guide to the product, the three answers and
  each screen.

Not verified here (needs the phone):

- The on-device walkthrough of the expected-results table.
- Whether the workspace cookie survives killing and relaunching Expo Go (see
  [Identity](#identity-and-the-cookie)). Reloading the JS bundle keeps the native cookie
  jar; a full app restart may not.
- Dark mode, large font sizes and TalkBack on the device.

## Quick start

1. **API.** From `../AuthGuard-Interview/api`, with Postgres up:

   ```bash
   uv sync
   uv run alembic upgrade head
   uv run python -m scripts.seed_payer_config
   uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```

   `--host 0.0.0.0` matters: the phone cannot reach `127.0.0.1`. Without
   `seed_payer_config` every 97153 row gets R8 and the expected table changes.
   `EXTRACTOR=fake` gives the deterministic demo extraction; `EXTRACTOR=groq` shows the
   real model.

   If the phone still cannot reach that address, use the Windows proxy below and port
   `8100`.

2. **App.** Copy the API address into `.env` (gitignored) using a LAN IP or a tunnel:

   ```dotenv
   EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
   # or http://192.168.1.20:8100 when using `npm run api:proxy`
   ```

   Then:

   ```bash
   npm install
   npm start
   ```

   Scan the QR code with Expo Go on the phone (same Wi-Fi, SDK 58). Expo Go allows
   cleartext HTTP to a LAN address, which is why the demo runs over `http://`.

### Reaching the API from the phone (Windows)

`uvicorn --host 0.0.0.0` is usually enough once Windows Firewall allows the Python
interpreter (profile Private **and** Public when the network is marked Public). Without
that permission the phone gets a connection error while `/api/me` still answers on the
desktop.

If Python stays blocked (no admin rights to add the rule), this repo ships a dev-only Node
proxy: Metro already runs on Node and is allowed, so the proxy reaches the phone where
Python cannot.

```bash
npm run api:proxy     # 0.0.0.0:8100 -> 127.0.0.1:8000
```

Then point `EXPO_PUBLIC_API_URL` at `http://<LAN-IP>:8100`. The proxy forwards bytes and
headers only (cookies included) and logs nothing.

Alternatives: switch the network profile to Private, or expose the API through an HTTPS
tunnel and use that URL.

## Demo walkthrough

Fixed demo day: **Tuesday 2026-11-10**. The device clock is never used for a rule.

1. **Setup.** Extract the synthetic Sunrise Health letter. Every value appears with the
   quote the API found; flagged values need an explicit "I confirmed it"; a value the API
   could not find must be typed in. Approve, and the authorization is saved on the device.
   Re-entering setup offers the saved authorization instead of spending another extraction.
2. **My day.** Two patients, the demo date and the extraction quota from `/api/me`.
3. **Before the session.** Four requests, one per duration (60/90/120/150), history
   included. The longest duration that fits is highlighted; each reason is plain language
   with the rule id in small text.
4. **Find another day.** Offered only when the API blames the authorization bucket (R3);
   the same duration is checked on 2026-11-16 and can be added to a local Planned list.
5. **Close the session.** Supervisor and signed note are real inputs, the final check runs
   through the API and only a non-BLOCK result can be saved to the history.
6. **Reset demo.** Seeds the history again and clears the planned list; the API is never
   asked to delete anything.

Expected results (verified with `EXTRACTOR=fake`, payer configs seeded, and the seeded
history `PT-1001 · 2026-11-09 · 480 min · SUP-1 · signed`):

| Check (history + candidate) | Expected | Verified by |
|---|---|---|
| PT-1001, 2026-11-10, 60 min | PASS (32 + 4 = 36 ≤ 40) | `npm run test:api` |
| PT-1001, 2026-11-10, 90 min | PASS (32 + 6 = 38 ≤ 40) | `npm run test:api` |
| PT-1001, 2026-11-10, 120 min | PASS (32 + 8 = 40 ≤ 40) | `npm run test:api` |
| PT-1001, 2026-11-10, 150 min | BLOCK, R3 | `npm run test:api` |
| PT-1001, 2026-11-16, 150 min | PASS (new week) | `npm run test:api` |
| PT-3001, 2026-11-10, 60 min | BLOCK, R1 | `npm run test:api` |
| PT-1001, 2026-11-10, 120 min, note unsigned | BLOCK, R5 | `npm run test:api` |

## How the two repositories fit

- **`../AuthGuard-Interview`** is the product. It owns the decisions: the FastAPI
  API (`api/`) with PostgreSQL, the extraction pipeline, the R0-R8 engine, the quota
  ledger and test-mode Stripe, plus the Next.js office web app (`web/`) and the
  Playwright suite (`e2e/`).
- **`authguard-mobile`** (this repo) is the therapist's phone view. It has no rules:
  it sends a CSV to `POST /api/checks` and renders the API's units, outcome, rule ids
  and reasons. It needs the API running; the office web app is not needed for the
  mobile demo.

```
phone (Expo Go) ──HTTP──> API :8000 ──> PostgreSQL
                               └──> Groq only while extracting a letter
office browser ──HTTP──> web :3000 ──> same API
```

### Where the AI is

The only model call is the **letter extraction**, and it lives in the API:
`POST /api/extractions`, provider selected with `EXTRACTOR=fake|groq` in
`api/.env`. This app sends the letter text and receives a draft with evidence
quotes; it never holds a provider key. `GROQ_API_KEY` appears in `.env.example` for a
build-time script only and the app never imports it. Checks, units and outcomes are
deterministic code, not a model.

### Starting the other repo (current scripts)

| Command (in `../AuthGuard-Interview`) | What it starts | Port |
|---|---|---|
| `npm start` | **API** (`node scripts/serve.mjs api` → uvicorn) | 8000 |
| `npm run dev` | **Web** (`node scripts/serve.mjs web` → `next dev`) | 3000 |

So `start` is the backend and `dev` is the frontend; the names are the opposite of
the usual convention. Both bind loopback, which the phone cannot reach. Two options:

- run the API on the LAN: `uv run uvicorn app.main:app --host 0.0.0.0 --port 8000`
  from `api/` (needs the Windows firewall to allow Python), or
- keep `npm start` and use `npm run api:proxy` here (Node is already allowed).

Proposed aliases for that repo, if its owner wants them (not applied from this repo):

```json
"scripts": {
  "dev": "node scripts/serve.mjs web",
  "dev:web": "node scripts/serve.mjs web",
  "dev:api": "node scripts/serve.mjs api",
  "start": "node scripts/serve.mjs api"
}
```

## Commands

| Command | What it does |
|---|---|
| `npm start` | Expo dev server; scan the QR with Expo Go. |
| `npm run android` | Same, opening a connected device/emulator. |
| `npm run lint` | eslint (`eslint-config-expo`). |
| `npm run typecheck` | `tsc --noEmit`, strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`. |
| `npm run test` | Jest + React Native Testing Library, hermetic. |
| `npm run check` | lint + typecheck + test. Run before calling a task done. |
| `npm run test:api` | Contract test against a live API; skipped unless `AUTHGUARD_API_URL` is set. |

PowerShell example for the contract test:

```powershell
$env:AUTHGUARD_API_URL = "http://127.0.0.1:8000"; npm run test:api
```

## Configuration

Only `EXPO_PUBLIC_API_URL` is read by the app. It is inlined into the bundle, so it must
never hold a secret.

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.20:8000
GROQ_API_KEY=
```

`GROQ_API_KEY` is documented for build-time scripts only; the app never imports it. No
Groq, Stripe or other key exists in the mobile bundle: extraction runs inside the main API.

## Architecture

Imports point inward only: `domain ← application ← infrastructure/presentation`.

```
src/
  app/            Expo Router routes (thin; composition only)
  domain/         entities + pure services (CSV, approval gate, candidate row, copy)
  application/    ports + use cases (+ fakes for tests)
  infrastructure/ HTTP gateway, AsyncStorage adapter
  presentation/   theme, components, screens, composition root
```

- `buildSessionsCsv` sorts ascending by date, forces the candidate last and refuses a
  candidate older than the saved history; the API zips results onto CSV order.
- `candidateResult` reads the candidate row by `row_number` instead of recomputing units.
  The API numbers data rows from **1** (the header is not counted).
- `approvalGate` mirrors the API's required paths **and** blocks approval while any
  `flagged` evidence is unconfirmed, because the approve endpoint checks missing values
  only.
- Failures are typed values: quota (402), daily cap (429), extractor unavailable (503),
  invalid CSV (422), missing fields (422), plus network, timeout and malformed shapes.
- Nothing logs letter text, extracted values, patient references or response bodies.

## Identity and the cookie

`GET /api/me` is awaited exactly once per launch before any other request, because two
first requests would mint two workspaces. Identity is the httpOnly `authguard_ws` cookie;
the app never reads it.

React Native keeps cookies in an in-memory jar, so a full restart of the Expo Go process
probably starts a new workspace (reloading the JS bundle keeps the same jar). The app does
not fight that: at launch it re-reads the saved authorization and, on `404`, clears it and
asks for a new extraction. Free quota is per workspace, so the demo always has room.

If the cookie turns out **not** to persist across a full restart, that is the documented
failure mode, not a crash: the demo costs one extra extraction. Fixing it would need a
change in the API (for example a workspace id in a header) and is out of scope here.

## Deliberate deviations from the plan

- **AsyncStorage 2.2.0 instead of v3 `createAsyncStorage`.** Expo Go (SDK 58) bundles the
  2.2.0 native module; the v3 instance API is not available there. The storage adapter is
  behind `LocalStore`, so switching later is a one-file change.
- **Reason copy written by hand.** The optional Groq script that would generate
  `reasonCopy.generated.ts` was not added: it would put a provider key in the build host
  for no demo value. `RULE_COPY` lives in `src/domain/services/reasonCopy.ts`.
- **No `expo-build-properties`.** The delivery target is Expo Go over LAN HTTP, which
  allows cleartext. A standalone preview APK would need `usesCleartextTraffic` (or an
  HTTPS tunnel); that is documented in `PLAN.md` §Phase 5 and not enabled here.

## Accessibility

Status always has a text label next to its colour; icon-only controls have accessible
names; touch targets are at least 44×44; the synthetic-data banner cannot be dismissed;
motion durations come from the Arc tokens and the skeleton and navigation honour the OS
reduced-motion setting.

## Out of scope

Login, calendar integration, reminders, chat booking, AI scheduling, offline sync, sharing
a workspace with the web app, app store release, payer policy, deployment.
