# AuthGuard Field — implementation plan

Deadline: Monday 2026-11-30, 09:00 (Buenos Aires). Two products ship together:
the existing web app/API (`../AuthGuard-Interview`) and this mobile companion
(`authguard-mobile`).

Read `docs/MOBILE_SPEC.md` first: it holds the product contract, the exact API
shapes and the verified demo expectations. This file is the build order.

## 1. Principle

**The API decides. The app asks, shows and records.** Every PASS / WARN / BLOCK,
every unit count and every rule id comes from `POST /api/checks`. Nothing in this
repo may compute or override them, and a failed request must never render as
"allowed".

## 2. Ground rules

- Expo React Native, TypeScript `strict`, Android first, Windows dev host.
- `../AuthGuard-Interview` is read-only: no API, schema or migration changes.
- Synthetic data only; permanent banner; no logging of letters, values or refs.
- Identity is an httpOnly cookie created by `GET /api/me`; the app cannot read it.
- `EXPO_PUBLIC_API_URL` is the only configuration. No secrets in the bundle.
- No machine-specific paths or host commands; everything is repo-relative.
- English for code, comments, docs and commits.
- Every library API is verified against current docs (Context7) before use.

## 3. Architecture (Clean Architecture + SOLID)

Dependency rule: `domain ← application ← infrastructure/presentation`. Imports may
only point inward. `domain` imports no React, Expo, storage or network module.

```
src/
  app/                         # Expo Router routes (presentation entry)
  domain/
    entities/                  # AuthorizationDraft, Evidence, SessionRecord, CheckResult
    services/                  # pure functions: CSV, approval gate, reason copy, selection
  application/
    ports/                     # AuthGuardGateway, LocalStore (interfaces)
    use-cases/                 # LoadWorkspace, ExtractLetter, ConfirmField,
                               # ApproveAuthorization, CheckSession, SavePlan, ResetDemo
  infrastructure/
    api/                       # HttpAuthGuardGateway (fetch, error mapping)
    storage/                   # AsyncStorageLocalStore (v3 instance API)
  presentation/
    theme/                     # Arc tokens (hex), typography, spacing, motion
    components/                # Button, Badge, Card, Alert, EmptyState, Skeleton, ...
    screens/                   # screen-level composition; routes stay thin
    composition/               # the single place that wires adapters to use cases
__tests__/ or *.test.ts(x)     # colocated unit + component tests
```

SOLID application:

| Principle | Where |
|---|---|
| Single responsibility | One use case per action; one adapter per external concern; screens render only. |
| Open/closed | New duration options or reason copy extend `domain/services` without touching transport. |
| Liskov | `FakeAuthGuardGateway` and `HttpAuthGuardGateway` satisfy the same port. |
| Interface segregation | Small ports (`WorkspacePort`, `ExtractionPort`, `ChecksPort`, `HistoryStore`, `SetupStore`). |
| Dependency inversion | Use cases receive ports; only `presentation/composition` imports concrete adapters. |

Business decisions never live in components. `approvalGate` and `buildSessionsCsv`
are pure and unit-tested; the transport is replaceable.

## 4. Stack and documentation anchors (Context7)

Verified against Context7 on 2026-11-29:

| Package | Version | Anchor and API to use |
|---|---|---|
| `expo` | 58.1.0 (SDK 58) | `/expo/expo` — `create-expo-app`, Expo Router, `experiments.typedRoutes`, `EXPO_PUBLIC_*`, `useFonts`, safe areas, `jest-expo`, EAS APK profile |
| `expo-router` | SDK 58 | `/expo/expo` — `src/app/_layout.tsx` with `<Stack />`; typed `href`s after `npx expo customize tsconfig.json` |
| `react-native-safe-area-context` | Expo-compatible | `/expo/expo` — `SafeAreaView` or `useSafeAreaInsets` |
| `@react-native-async-storage/async-storage` | 3.1.1 | `/react-native-async-storage/async-storage` — v3 is instance-based: `createAsyncStorage(name)`; the default export is the legacy v2 singleton |
| `@testing-library/react-native` | v14 | `/callstack/react-native-testing-library` — `render` is **async**; use `await render(...)`, `userEvent.setup()`, async `user.press/type` |
| `jest-expo` + `jest` + `@types/jest` | 58.0.16 | `/expo/expo` — `"jest": { "preset": "jest-expo" }` |
| `lucide-react-native` | 1.84.0 | `/lucide-icons/lucide` — `LucideProps` (`size`, `color`, `strokeWidth`), optional `LucideProvider`; needs `react-native-svg` |
| `@expo-google-fonts/geist` / `@expo-google-fonts/inter` | 0.4.2 | `/expo/expo` — `useFonts` in the root layout, hide the splash when loaded |
| `eslint-config-expo` | 58.0.4 | flat config; `npm run lint` |

No state library, no axios, no NativeWind. The screen/theme layer uses React Native
`StyleSheet` and the Arc tokens.

## 5. Local state

```ts
type SetupState = {
  authorizationId: string;
  approvedAt: string;
} | null;

type SessionRecord = {
  patientRef: string;
  payer: string;
  cptCode: string;
  date: string;        // YYYY-MM-DD
  minutes: number;
  providerRole: string;
  supervisorRef: string;
  noteSigned: boolean;
};

type PlannedSession = { patientRef: string; date: string; minutes: number };

type LocalState = {
  setup: SetupState;
  history: SessionRecord[];
  planned: PlannedSession[];
};
```

Seed on first launch: `setup = null`, one history row (`PT-1001`, `2026-11-09`,
480 min, `RBT`, `SUP-1`, signed), `planned = []`. Reset restores exactly this.

## 6. Build order (checklist)

Stop and report after each phase. Do not start a phase before the previous gate
passes.

### Phase 0 — Spike, scaffold and theme

- [ ] Create the Expo app (SDK 58) with TypeScript and Expo Router; enable
      `experiments.typedRoutes` and set `scheme: "authguard-field"`.
- [ ] Add `AGENTS.md`, `README.md`, `.env.example`
      (`EXPO_PUBLIC_API_URL=http://<LAN-IP>:8000`), `.gitignore`.
- [ ] `tsconfig.json`: `strict: true`, `noUncheckedIndexedAccess: true`,
      `exactOptionalPropertyTypes: true`, path alias `@/* → src/*`.
- [ ] **Cookie spike (blocker).** On a real Android device: `GET /api/me` twice,
      then kill and relaunch the app; assert the same `workspace_id` each time and
      that a `POST /api/extractions` after relaunch lands in that workspace. Record
      the result in `README.md`. If the cookie does not persist, **stop** and propose
      options; do not modify the API.
- [ ] Theme module `src/presentation/theme/tokens.ts` with the Arc light/dark hex
      table from `docs/MOBILE_SPEC.md`; no raw hex outside this file.
- [ ] Fonts via `useFonts` (Geist + Inter); splash hidden after load.
- [ ] Base layout: safe area, permanent synthetic-data banner, light/dark following
      the OS (no theme switch required).
- [ ] Tooling: `eslint-config-expo`, `tsc --noEmit`, `jest-expo`, RNTL, fonts,
      `lucide-react-native` + `react-native-svg`, AsyncStorage.
- [ ] `npm run check` = `npm run lint && npm run typecheck && npm run test`.
- [ ] GitHub Actions workflow `.github/workflows/check.yml`: Node from
      `.nvmrc`, `npm ci`, `npm run check` on `ubuntu-latest` (no git hooks).
- [ ] API reachability: the main repo's `npm run start` binds `127.0.0.1`, so a
      phone cannot reach it. Either start uvicorn with `--host 0.0.0.0` or expose it
      through an HTTPS tunnel. Record the chosen URL in `.env.example` guidance.
- [ ] Gate: app boots on the phone, banner visible, theme and fonts applied,
      `npm run check` passes, spike result recorded.

### Phase 1 — Domain (pure, tests first)

- [ ] Entities mirroring the contract: `Evidence<T>`, `DraftAuthorization`,
      `CheckRowResult`, `SessionRecord`, `RuleId`, `CheckOutcome`.
- [ ] `buildSessionsCsv(history, candidate)`: exact header, CSV quoting (RFC 4180),
      ascending date order with the candidate last, `note_signed` as `true|false`.
      Unit tests: pass, fail, boundary (comma/quote in a field, empty supervisor,
      unsorted input is rejected or sorted), 200,000-character limit.
- [ ] `approvalGate(draft)`: returns missing paths and unconfirmed flagged paths.
      Tests: clean draft, missing value, one flag, multiple flags, line paths.
- [ ] `candidateResult(run, candidateRowNumber)`: finds the candidate row without
      recomputing units or outcome. Tests: found, missing, duplicate row numbers.
- [ ] `durationOptions` and `longestAllowed(results)`: pure selection over API results.
- [ ] `reasonCopy`: R0-R8 → plain-language copy plus the rule id; unknown id falls back
      to the API message. Tests for every id.
- [ ] Gate: every service has passing, failing and boundary tests; no I/O imports.

### Phase 2 — Application ports and use cases

- [ ] Ports: `WorkspacePort` (`me`), `ExtractionPort` (`samples`, `extract`,
      `getDraft`, `patchDraft`, `approve`), `ChecksPort` (`runCheck`), `LocalStore`
      (`load`, `save`, `reset`).
- [ ] `LoadWorkspace`: one awaited `/api/me` at launch; exposes plan/usage/limit and
      a typed failure.
- [ ] `ExtractGoldenLetter`, `ConfirmField(path)`, `ApproveAuthorization`: enforce
      `approvalGate` before calling approve; map `402/429/503/422` to typed results.
- [ ] `CheckSession(patient, minutes, overrides?)`: compose history + candidate,
      send CSV, return the candidate row and the full run for display.
- [ ] `SavePlanned`, `SaveHistory` (only non-BLOCK), `ResetDemo`.
- [ ] `FakeAuthGuardGateway` + in-memory `LocalStore` for tests.
- [ ] Gate: use-case tests with fakes cover success, quota, invalid CSV, network
      failure and fail-closed behavior.

### Phase 3 — Infrastructure

- [ ] `HttpAuthGuardGateway`: base URL from `EXPO_PUBLIC_API_URL`, JSON headers,
      cookie handling verified in the spike, timeouts, typed error mapping; never
      log payloads or refs.
- [ ] `AsyncStorageLocalStore` with `createAsyncStorage("authguard-field")`; JSON
      serialize/parse with schema validation; a corrupt store resets to the seed.
- [ ] Composition root wires the real adapters once.
- [ ] Gate: integration test against the local API (fake extractor) for
      me → samples → extract → confirm → approve → check; no secret in the bundle.

### Phase 4 — Presentation

- [ ] Arc components: Button, Badge, Card, Alert, EmptyState, Skeleton, Progress,
      UsageMeter, Stepper, SegmentedControl, TextInput/Textarea, Banner.
- [ ] Setup screen: values and quotes, "I confirmed it" per flagged field, missing
      fields alert, approve, saved-authorization shortcut.
- [ ] My day: two patients, plain-language status, demo date, plan/quota badge.
- [ ] Before the session: 60/90/120/150 via SegmentedControl, one request per option,
      history included, longest allowed highlighted, reasons with rule id.
- [ ] Find another day: only when R3 is the reason; `2026-11-16`; planned list.
- [ ] Close the session: supervisor and signed note inputs, final check, save only
      when not BLOCK.
- [ ] Reset demo.
- [ ] Loading, empty, offline, quota and server-error states on every screen.
- [ ] Accessibility: labels, 44×44 targets, status text with color, reduced motion.
- [ ] Gate: manual walkthrough on the phone matches the expected-results table.

### Phase 5 — Delivery

- [ ] `eas.json` preview profile: `distribution: "internal"`,
      `android.buildType: "apk"`; set `EXPO_PUBLIC_API_URL` for the preview build.
- [ ] If the APK must reach the local API over `http://`, enable cleartext for the
      preview build only (for example `expo-build-properties`), or point it at an
      HTTPS tunnel. Record the choice in `README.md`.
- [ ] README: what and why, link to `../AuthGuard-Interview`, how to run, expected
      results, limitations (cookie, cleartext, no login, synthetic data).
- [ ] Fresh-clone check: install, `npm run check`, `npx expo start`, device run.
- [ ] Gate: everything in `docs/MOBILE_SPEC.md` under "Done" is true.

## 7. Verification matrix

| Layer | Tool | Command |
|---|---|---|
| Lint | eslint (expo config) | `npm run lint` |
| Types | tsc strict | `npm run typecheck` |
| Domain/use cases | Jest | `npm run test` |
| Screens | RNTL (async render) | `npm run test` |
| API integration | local API, `EXTRACTOR=fake` | manual script |
| Device | Android phone | expected-results table |

## 8. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Workspace cookie does not survive restarts on Android | Phase 0 spike. If it fails: stop and propose; never change the API. |
| Two first requests create two workspaces | Await `/api/me` once before anything else; single-flight identity. |
| API binds `127.0.0.1`; the phone cannot reach it | Start uvicorn with `--host 0.0.0.0` or use an HTTPS tunnel; never assume `npm run start` is enough. |
| Check results misaligned with rows | Always send rows sorted ascending by date, candidate last; never reorder the response. |
| React Native cannot parse Arc `oklch` | Convert tokens to hex once in `theme/tokens.ts`. |
| APK cannot reach a cleartext LAN API | HTTPS tunnel or preview-only cleartext setting, documented. |
| Setup burns quota while testing | Persist the approved authorization; reuse it on re-entry. |
| Stale PASS after a failed request | Fail closed: no result → "Could not verify", never "allowed". |
| Flagged field approved without review | Client gate blocks approve while any flag is unconfirmed. |

## 9. Definition of done

- [ ] `npm run check` passes from a fresh clone.
- [ ] The expected-results table is verified on a real Android phone.
- [ ] Setup never approves a missing or unconfirmed field.
- [ ] No request failure ever renders as allowed.
- [ ] No letter text, extracted value, patient ref or response is logged.
- [ ] Permanent synthetic-data banner on every screen.
- [ ] README states what is verified and what is not.
