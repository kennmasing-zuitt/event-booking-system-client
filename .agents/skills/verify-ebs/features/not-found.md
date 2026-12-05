# Not found

Tickets: Boilerplate, VUE-15 (theme).

Routes: `/:pathMatch(.*)*`

## Sub-features

- Big outlined "404" over a waveform, "Nothing playing here /", a short message and a "Back to home" link.

## How to get to it (user POV)

- Open any address the app doesn't know, e.g. `/this-page-does-not-exist`.

## Driving it with verify-ebs

```bash
npm run verify -- go /this-page-does-not-exist
npm run verify -- flow tour --width 390,1440   # the last stop is an unknown address
npm run verify -- flow nav                     # clicks Back to home
```

## What proves it works

- An unknown address shows h1 "404" and keeps the address (no redirect).
- "Back to home" lands on `/`.

## Gotchas

- `flow tour` loads each stop as a fresh page, so this also proves `vite preview` serves deep links under the base path.
