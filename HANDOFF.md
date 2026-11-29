# Handoff — AuthGuard Field

Read `docs/MOBILE_SPEC.md` (product contract), `PLAN.md` (build order) and
`AGENTS.md` (rules). This file is the state of the repo and the first moves for
opencode.

## Current state

Present:

- `docs/MOBILE_SPEC.md`, `PLAN.md`, `AGENTS.md`, this handoff.
- Expo SDK 58 scaffold **config only**: `package.json`, `app.json`, `tsconfig.json`,
  `.gitignore`, default `assets/`.

Not present yet:

- `node_modules`, `src/`, any screen or test.
- Git repository (the folder has no `.git`; run `git init` when creating the repo).
- `.env` and `.env.example`.

Do **not** run `create-expo-app` again. The config is already pointed at
`expo-router/entry`, typed routes, scheme `authguard-field`, Android package
`com.authguard.field`, and strict TypeScript. It only needs dependencies and code.

## Decisions already made

1. **Stack**: Expo SDK 58 (`expo ~58.1.0`, RN 0.88.1, React 19.3), Expo Router with
   typed routes, TypeScript strict (`noUncheckedIndexedAccess`,
   `exactOptionalPropertyTypes`). No NativeWind, no axios, no state library.
2. **Architecture**: Clean Architecture, imports point inward only
   (`domain ← application ← infrastructure/presentation`). Pure domain services for
   CSV building, approval gating, candidate selection and reason copy. See `PLAN.md`
   §3.
3. **Groq (AI) placement**:
   - The product's AI is the **letter extraction**, and it already lives in the main
     API (`POST /api/extractions`, `EXTRACTOR=groq`). The mobile app consumes it and
     never holds a provider key.
   - **Never** put `GROQ_API_KEY` in an `EXPO_PUBLIC_*` variable: those are inlined in
     the Android bundle and readable. `GROQ_API_KEY` (no prefix) in the mobile `.env`
     is only for a local, build-time script, never imported by app code.
   - Recommended optional use of the key in this repo: a dev script that asks Groq to
     rewrite the R0-R8 messages into patient-facing copy and writes
     `src/domain/services/reasonCopy.generated.ts` (committed). The app stays
     deterministic and offline. If skipped, write the copy by hand.
   - Do not add an AI chat or AI scheduling: the API decides, not the model.
4. **Identity**: httpOnly cookie created by `GET /api/me`. Await one `/api/me` at
   launch before any other request. The cookie must survive restarts; the Phase 0
   spike is a blocker.
5. **Checks**: send the saved history plus the candidate, sorted ascending by date,
   candidate last. The engine evaluates chronologically but the response is zipped
   against CSV order.
6. **Fail closed**: a failed, timed-out or unexpected response is never "allowed".
7. **Design**: mirror Arc UI tokens as hex in
   `src/presentation/theme/tokens.ts`; the table is in `docs/MOBILE_SPEC.md`. No raw
   hex in components, no `oklch` in React Native.
8. **API reachability**: the main repo's `npm run start` binds `127.0.0.1`. Start it
   with `--host 0.0.0.0` or through an HTTPS tunnel. For a preview APK over plain
   HTTP, enable cleartext for that profile only (for example with
   `expo-build-properties`) or use the tunnel.

## Environment

`.env` is gitignored. Create it locally; never commit it:

```bash
# EXPO_PUBLIC_API_URL: the phone must reach this address (LAN IP or tunnel)
{
  echo "EXPO_PUBLIC_API_URL=http://192.168.1.20:8000"
  grep '^GROQ_API_KEY=' ../AuthGuard-Interview/api/.env
} > .env
```

`.env.example` (committed) must contain only placeholders:

```dotenv
EXPO_PUBLIC_API_URL=http://127.0.0.1:8000
# Build-time only; never bundled, never committed with a value.
GROQ_API_KEY=
```

If the build-time Groq script is used, run it as
`node --env-file=.env scripts/generate-reason-copy.mjs`.

## First commands

```bash
cd authguard-mobile
git init

npm install

npx expo install expo-router react-native-safe-area-context react-native-screens \
  expo-linking expo-constants expo-splash-screen expo-font \
  lucide-react-native react-native-svg \
  @react-native-async-storage/async-storage \
  @expo-google-fonts/geist @expo-google-fonts/inter

npx expo install jest-expo jest @types/jest @testing-library/react-native --dev

npm run check
```

`eslint-config-expo` is pulled by `npx expo lint`; if `npm run lint` asks for it,
install it with `npx expo install eslint-config-expo --dev`. The flat config is:

```js
// eslint.config.js
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([expoConfig, { ignores: ["dist/*", "coverage/*"] }]);
```

Expected until code exists: `typecheck` passes, `test` may fail with "no tests".
Add one real test before leaving Phase 0.

## Next steps (follow `PLAN.md` in order)

1. **Phase 0 — spike and foundation.** Run the cookie spike on a real Android device
   first: `GET /api/me` twice, kill and relaunch, assert the same `workspace_id` and
   that a later extraction lands in it. Record the result in `README.md`. If the
   cookie does not persist, stop and propose options; the API is read-only.
   Then theme tokens, fonts, base layout, permanent synthetic-data banner, tooling.
2. **Phase 1 — domain.** Pure `buildSessionsCsv`, `approvalGate`,
   `candidateResult`, `durationOptions`, `reasonCopy`, with pass/fail/boundary tests.
3. **Phase 2 — application.** Ports and use cases; fakes for tests; enforce the
   approval gate before calling approve.
4. **Phase 3 — infrastructure.** HTTP gateway with typed errors; AsyncStorage v3
   (`createAsyncStorage`) with schema validation; composition root.
5. **Phase 4 — presentation.** Arc components, the six screens, all states,
   accessibility. Manual walkthrough against the expected-results table.
6. **Phase 5 — delivery.** EAS preview APK, README, fresh-clone check.

## API prerequisites (main repo, no edits)

```bash
cd ../AuthGuard-Interview/api
uv sync
uv run alembic upgrade head
uv run python -m scripts.seed_payer_config
uv run uvicorn app.main:app --host 0.0.0.0 --port 8000
```

- `EXTRACTOR=fake` gives deterministic demo extraction. To show real AI, set
  `EXTRACTOR=groq` in `api/.env` locally (the key is already there). Do not commit it.
- Without `seed_payer_config`, every 97153 row gets R8.
- The web app is not needed for the mobile demo.

## Acceptance

- `npm run check` passes from a fresh clone.
- Every row of the expected-results table in `docs/MOBILE_SPEC.md` is verified on a
  real Android phone.
- Setup cannot approve a missing value or an unconfirmed flag.
- No failed request ever renders as allowed.
- No letter text, value, patient ref or response is logged.
- The synthetic-data banner is on every screen.
- README states what is verified and what is not.

## Do not

- Change `../AuthGuard-Interview` (API, schemas, migrations, web).
- Compute units, PASS/WARN/BLOCK or rule ids in the app.
- Put Groq, Stripe or any secret in `EXPO_PUBLIC_*` or in the bundle.
- Commit `.env`.
- Use machine-specific paths or host commands.
- Weaken or delete a test to make it pass.

## Context7 anchors (verify before changing APIs)

| Package | Anchor |
|---|---|
| Expo SDK 58, Expo Router, typed routes, `EXPO_PUBLIC_*`, `useFonts`, safe areas, jest-expo, EAS APK | `/expo/expo` |
| AsyncStorage v3 (`createAsyncStorage`) | `/react-native-async-storage/async-storage` |
| RNTL v14 (async `render`, `userEvent`) | `/callstack/react-native-testing-library` |
| lucide-react-native (`LucideProps`, `LucideProvider`) | `/lucide-icons/lucide` |

## Known risks

- **Cookie persistence** on Android is unproven until the spike. This is the only
  item that could require an API change; it needs the owner's approval and is out of
  scope here.
- **Cleartext HTTP** in a preview APK; use a tunnel or a preview-only setting.
- The scaffold ships Expo default icons; replace only if there is time.
