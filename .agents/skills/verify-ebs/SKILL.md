---
name: verify-ebs
description: "Drive the Event Booking System client (Vue 3, Vite) like a user and capture proof: screenshots at 390/1440, whole journeys, a page-coverage check. Use before calling any UI change done, to reproduce a bug, or to attach evidence to a PR."
---

# Verify the Event Booking System client

`npm run verify -- <command>` runs one isolated instance per checkout: a production build served by `vite preview` on a free port (under the GitHub Pages base `/event-booking-system-client/`), plus headless Chrome. Every command prints one JSON object. On failure it has `error` and a `hint` that says what to do. Exit code 1 means a failed command or check.

Read [`features/README.md`](features/README.md) first: it maps every route to its feature file, with the commands that drive it and the end state that proves it works.

## Launch

```bash
npm ci                                      # once per checkout
npm run verify -- up --label FE-026         # build + serve + Chrome; a few seconds
npm run verify -- up --mocks off --api http://localhost:3000/api/v1   # build against a real API
```

Ready means `up` printed `"ok": true` with a `base` URL. `--mocks on|off` (default on) and `--api <url>` (default `http://localhost:3000/api/v1`) set `VITE_USE_MOCKS` and `VITE_API_URL` for the build; `doctor` shows which. `--no-build` reuses `dist/` (doctor then flags it). Chrome comes from `CHROME_BIN` or `~/.cache/ms-playwright`; no npm package is needed.

## Doctor

Run it first whenever anything looks off:

```bash
npm run verify -- doctor
```

It checks: both processes alive, the app and Chrome answer, the build matches the current files (any edit after `up` makes it fail with "run `down` then `up`"), the Vue app mounted, the current page, and the build mode (mocks on or off, API URL).

## Drive

```bash
npm run verify -- go /about                     # router path, without the base; no reload
npm run verify -- shot / --width 390,1440 --full
npm run verify -- text main                     # what a user reads
npm run verify -- eval 'document.title'
npm run verify -- flow --list                   # example, tour, nav
npm run verify -- flow tour --width 390,1440    # every route as a fresh page load
npm run verify -- flow nav --width 390,1440     # header link, phone menu, /about is 404, Back to home
npm run verify -- flow example --width 390,1440 # loading, empty, error, Try again (see features/example.md)
npm run verify -- map-check                     # feature map + tour cover every route (no browser)
```

- A flow runs once per width, start to end, with a screenshot per step (`<step>-<width>.png`).
- Selectors and journeys live in `scripts/verify/project.mjs`. Add a flow there when a card adds a journey; don't paste long `eval` scripts into PRs.
- `go` to the page you are already on does nothing. Go somewhere else first.

## Evidence

Files go to `.verify/evidence/<label>/` (git-ignored). `down` keeps them. Proof standards:

- Exercise the real user path (the nav link, the button), not store setters, unless the feature map says otherwise.
- Capture the action and the result: the steps of a flow, not only the last screen.
- UI change: screenshots at 390 and 1440 of every changed page, plus the `flow` results.
- Bug fix: the failing output before the fix and the passing output after it, from the same command.
- Paste the JSON results (trimmed) and list the screenshot files in the PR's Verification section. Say what you did not check.

## Cleanup

```bash
npm run verify -- down --dry-run   # shows what it would stop and delete
npm run verify -- down             # stops only what `up` started (by process group), deletes the Chrome profile; keeps evidence
```

Never kill Chrome or vite by name: other checkouts and agents may run their own.

## Helpers

- `scripts/verify/cli.mjs`, `core.mjs`: shared core (copied from the Hermes `verify-core` skill, version 1; change it there first).
- `scripts/verify/project.mjs`: this app's layer (build/serve, flows, `TOUR`, `map-check`).

## Keep it current

A card that adds, moves or removes a page adds or updates its feature file and the row in `features/README.md`, adds a `TOUR` stop, and runs `npm run verify -- map-check` (it fails otherwise). Run `flow tour` before handing over a change that touches routing or layout.
