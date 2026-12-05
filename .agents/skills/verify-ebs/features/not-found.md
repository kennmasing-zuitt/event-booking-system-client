# Not found

Tickets: Boilerplate, VUE-15 (theme), FE-026 (the old `/about` address lands here).

Routes: `/:pathMatch(.*)*`

## Sub-features

- Big outlined "404" over a waveform, "Nothing playing here /", a short message and a "Back to home" link.

## How to get to it (user POV)

- Open any address the app doesn't know, e.g. `/this-page-does-not-exist`, or the removed `/about`.

## Driving it with verify-ebs

```bash
npm run verify -- go /about
npm run verify -- flow tour --width 390,1440   # /about and an unknown address both show 404
npm run verify -- flow nav                     # opens /about, clicks Back to home
```

## What proves it works

- `/about` and `/this-page-does-not-exist` show h1 "404" and keep the address (no redirect).
- "Back to home" lands on `/`.

## Gotchas

- `flow tour` loads each stop as a fresh page, so this also proves `vite preview` serves deep links under the base path.
