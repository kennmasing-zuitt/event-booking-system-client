# Example module

Tickets: FE-026. The pattern other cards copy: a module folder with its API call, routes, page and mock file, and the loading, empty and error states.

Routes: `/example`

## Sub-features

- `src/mods/example/`: `example.api.js` (`listEvents()` → `GET /events` through the shared `api`), `example.routes.js`, `pages/ExamplePage.vue`, `mocks/events.json`.
- Page states: loading ("Loading events…", `aria-busy="true"`), empty ("No events yet."), error ("The events did not load." and a Try again button, `role="alert"`), data (a list of event titles).
- Mock mode: with `VITE_USE_MOCKS=true` the shared `api` reads `mocks/events.json` after a 400 ms delay (`src/mocks.js`). Real API after BE-008 (`GET /api/v1/events`).

## How to get to it (user POV)

- Type `/example` after the site address. There is no header link (the header belongs to FE-001).

## Driving it with verify-ebs

```bash
npm run verify -- up                                   # mocks on (default)
npm run verify -- flow example --width 390,1440        # holds, empties and fails the request on purpose
npm run verify -- down && npm run verify -- up --mocks off --label mocks-off
npm run verify -- flow example --width 390,1440        # the real error: no API at http://localhost:3000/api/v1
```

## What proves it works

- Mocks on, `flow example`: steps loading → ready (3 titles: Midnight Static, Low Tide Orchestra, The Hollow Sessions) → empty → error → Try again shows loading → ready. `requests` lists the mock file `…/assets/events-<hash>.json` with modes hold, empty, fail, hold.
- Mocks off, `flow example`: error, then Try again asks again (a second request to `http://localhost:3000/api/v1/events`) and shows the error again.
- `doctor` shows the build mode: `mocks on (src/mods/*/mocks/)` or `mocks off`, and the API URL.

## Gotchas

- `VITE_USE_MOCKS` and `VITE_API_URL` are read at build time: switching needs `down` then `up --mocks on|off`.
- The flow pauses requests whose URL has `events` in it (XHR and fetch only), on a second DevTools connection. Interception ends when the flow ends.
- The API reference leaves the response body of `GET /events` TBD, so `listEvents()` accepts an array or `{ items }` and treats anything else as an error.
