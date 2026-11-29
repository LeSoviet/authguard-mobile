# AuthGuard Field: agent rules

AuthGuard Field is the therapist's mobile companion to the AuthGuard web app/API
(`../AuthGuard-Interview`). The API extracts a synthetic prior-authorization letter,
a human approves it, and a deterministic engine marks therapy sessions PASS, WARN or
BLOCK. Product contract: `docs/MOBILE_SPEC.md`. Build order: `PLAN.md`.

## Principle
**The API decides. The app asks, shows and records.** No code in this repo may
compute or change a PASS / WARN / BLOCK, a unit count or a rule id. Every result comes
from `POST /api/checks`, and a failed or unexpected response is never shown as allowed.

## Stack
- Expo SDK 58, React Native, TypeScript strict, Expo Router (typed routes).
- State: React hooks + application use cases; no state library.
- Storage: `@react-native-async-storage/async-storage` v3 (`createAsyncStorage`).
- Icons: `lucide-react-native` (+ `react-native-svg`).
- Quality: eslint (`eslint-config-expo`), `tsc --noEmit`, Jest (`jest-expo`) and
  React Native Testing Library v14 (async `render`, `userEvent`).
- Build: EAS preview profile producing an Android APK.

## Layout (Clean Architecture)
```
src/
  app/              Expo Router routes; thin, no logic
  domain/           entities + pure services (no React, Expo, fetch or storage)
  application/      ports (interfaces) + use cases
  infrastructure/   API and storage adapters
  presentation/     theme, components, screens, composition root
```
Imports only point inward: `domain ← application ← infrastructure/presentation`.
Only the composition root imports concrete adapters.

## Commands
- `npm start` — Expo dev server.
- `npm run android` — run on a connected Android device/emulator.
- `npm run lint` — eslint.
- `npm run typecheck` — tsc strict, no emit.
- `npm run test` — Jest.
- `npm run check` — lint, typecheck and tests. Run it before saying a task is done.
- `npx eas build -p android --profile preview` — preview APK.

## Hard rules
1. `../AuthGuard-Interview` is read-only. Do not change the API, schemas, migrations
   or web app. If an endpoint is missing, stop and propose it.
2. Synthetic data only. Never add real names, payer IDs or patient data.
3. Never log letter text, extracted values, patient refs, prompts or responses.
   Log ids only, if anything.
4. Never compute units, PASS/WARN/BLOCK or rule outcomes locally. Render the API's
   `units`, `result`, `rules` and `reasons`.
5. Fail closed: a failed, timed-out or unexpected response is never "allowed".
6. Only non-BLOCK results may be saved to history. This reads the API result; it does
   not evaluate a rule.
7. Setup may not approve a draft with a missing value or an unconfirmed flag. The
   approve endpoint checks missing values only; the client enforces flags.
8. Await one `GET /api/me` before any other request. Parallel first requests create
   separate workspaces.
9. Build check CSVs sorted ascending by date with the candidate last; the engine
   evaluates chronologically while the response is zipped to CSV order.
10. Secrets and URLs come from `EXPO_PUBLIC_*` environment variables. Never commit
    `.env`; commit `.env.example`. No secret in the client bundle.
11. Use the Arc UI tokens from the web app, converted to hex once in
    `src/presentation/theme/tokens.ts`. No raw hex or `oklch` in components.
12. No machine-specific paths or host commands. Resolve paths relative to the repo.
13. Code, comments, docs and commit messages in English. Comments explain why.
14. Check library APIs against current docs (Context7) before writing.
15. Never weaken, skip or delete a test to make it pass.
16. Keep accessibility: text labels for status, 44×44 touch targets, accessible
    names on icon-only controls, reduced motion honoured.

## Working agreement
- Small commits, one logical change each, Conventional Commits.
- Rules and pure services get a passing test, a failing test and a boundary test
  before implementation.
- New dependencies and API changes need the owner's approval.
- Report: what changed, how it was verified, what was not verified, assumptions made.
- No git hooks; the app must work on native Windows for Android.
