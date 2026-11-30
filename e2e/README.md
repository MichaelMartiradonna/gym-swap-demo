# Gym Swap — Playwright E2E Smoke Suite

[![Playwright E2E](https://github.com/MichaelMartiradonna/gym-swap-demo/actions/workflows/e2e.yml/badge.svg)](https://github.com/MichaelMartiradonna/gym-swap-demo/actions/workflows/e2e.yml)

Automated end-to-end browser tests covering Gym Swap's core swap flow, equipment filtering, `localStorage` persistence, workout resume, and responsive layout across both **desktop (`1280×800`)** and **phone (`390×844`)** Chromium viewports.

Pairs directly with the manual QA test plan in [qa/test-plan.md](../qa/test-plan.md): the highest-value manual cases are automated here and wired into GitHub Actions ([.github/workflows/e2e.yml](../.github/workflows/e2e.yml)).

## Test Coverage (13 Tests × 2 Viewports = 26 Browser Checks)

Two spec files: `swap-flow.spec.mjs` (6 smoke tests, below) and `qa-regressions.spec.mjs` (7 regression tests, one per QA bug, further down).

| Spec ID | Manual Plan Link | What It Verifies |
|---|---|---|
| `E2E-01` | `TC-01`, `TC-16` | Page loads cleanly with 0 console/page errors, visible mode controls, and 0 px horizontal overflow on desktop (`1280×800`) and phone (`390×844`) |
| `E2E-02` | `TC-03`, `TC-04` | Exact search (`seated cable row`), trimmed partial search (`"  row  "` → `Horizontal rowing`), and safe no-match handling for XSS-like input (`<script>alert(1)</script>`) |
| `E2E-03` | `TC-06` | Pick `Seated cable row` → inspect reviewed swap card (`Keeps` / `Changes` / `Check`) → expand written `<details>` instructions → confirm `Use this swap` |
| `E2E-04` | `TC-07`, `TC-08` | Report `"two dumbbells busy"` → enable `Filter by my equipment` → verify `Chest-supported dumbbell row` is excluded while `Seated band row` and `Seated machine row` remain → open `Seated band row` → undo equipment report |
| `E2E-05` | `TC-10` | Favorite a swap and log temporary busy equipment → reload → verify Favorite persists in `localStorage` while temporary equipment state resets cleanly |
| `E2E-06` | `TC-02`, `TC-13` | Create a 2-exercise workout, advance to Exercise 2, reload, confirm `Resume` restores position; visit `/about/` and return via `Return to app` |

### QA regressions (`qa-regressions.spec.mjs`)

One test per bug in [qa/bug-reports.md](../qa/bug-reports.md), following the bug's own steps. Each fails on build 2.8.1 and passes on 2.8.2. Every test also fails on any uncaught page error.

| Test | Bug | What It Verifies |
|---|---|---|
| `GS-1` | Importer merged lines into notes | The 5 numbered lines (`3. Burpees 3x15`, `5. Lat Puldown 3x12` included) become 5 entries; `Machine Chest Press` keeps `3x8` as its only note |
| `GS-2` | Favorite lost after hide/restore | Favorite → hide → restore in Exercise preferences → reload: `Chest-supported dumbbell row` still shows `Remove favorite` |
| `GS-3` | Mode bar out of sync | `View original exercise` leaves `Browse exercises` pressed and `Replace an exercise` unpressed |
| `GS-4` | Heading order | Exactly one visible `h1`, before any `h2`, on landing, on a swap card and in the workout view |
| `GS-5` | Equipment labels and conflicts | Card and quick equipment controls show identical labels; `Use this swap` is disabled while the pair is `In use`; after a swap only `Undo selection` shows, even after an earlier Favorite |
| `GS-6` | Touch targets and labels | Banner links, source links, choice labels and the filter switch are at least 44×44 px; every choice radio has an explicit `<label for>` |
| `GS-7` | Copy and controls | `Leg press 1 alternative`; Escape closes the suggestions, then clears the search; AI starters disabled (live AI is off in the demo); Replace list ends with `Swap another exercise`; one `Back to workout entry` from a workout |

## Run Locally

From the repository root:

```powershell
npm ci
npx playwright install chromium
npm run test:e2e
```

By default, [playwright.config.mjs](../playwright.config.mjs) serves this repository's `dist/` with the static preview server (`node scripts/preview.mjs 50790`) automatically. To run the same smoke checks against a deployed URL instead:

```powershell
$env:E2E_BASE_URL = "https://gymswap.seeform.ai"
npm run test:e2e
```

## CI Workflow

[.github/workflows/e2e.yml](../.github/workflows/e2e.yml) runs on `push` to `main`, `pull_request`, and manual `workflow_dispatch`:
1. Runs the demo's hosting tests (`npm test`).
2. Installs Playwright Chromium (`npx playwright install --with-deps chromium`).
3. Runs `npm run test:e2e` across both `desktop-chromium` and `mobile-chromium` and uploads `playwright-report/` as an artifact if any check fails.

## Verified Local Run (2026-11-30, build 2.8.2)

- **Playwright E2E (`npm run test:e2e`):** `26 passed`: the 6 smoke tests and the 7 QA regression tests on both `desktop-chromium` and `mobile-chromium`.
- **The same 7 regression tests against the 2.8.1 build** (the previous `dist/` served locally with `E2E_BASE_URL`): `14 failed`, as expected: each one catches its bug.
- **Demo hosting tests (`npm test`):** `10 pass, 0 fail`.
- The live site still serves 2.8.1 until this branch is pushed, so it isn't tested here.

## Earlier Run (2026-11-25, build 2.8.1)

- **Playwright E2E (`npm run test:e2e`):** `12 passed` — all 6 smoke tests passing on both `desktop-chromium` (`1280×800`) and `mobile-chromium` (`390×844`).
- **Demo hosting tests (`npm test`):** `10 pass, 0 fail`.
- **Same suite against the live site (`E2E_BASE_URL=https://gymswap.seeform.ai`):** `12 passed`.
