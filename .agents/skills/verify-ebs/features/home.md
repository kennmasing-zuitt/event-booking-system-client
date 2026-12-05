# Home

Tickets: Boilerplate; FE-026 removed the counter demo. The real home page comes with its own card.

Routes: `/`

## Sub-features

- Heading "Home" only, for now.

## How to get to it (user POV)

- Open the site, or pick Home in the header, or the brand.

## Driving it with verify-ebs

```bash
npm run verify -- go /
npm run verify -- shot / --width 390,1440
npm run verify -- text main
```

## What proves it works

- `go /`: h1 "Home". `text main` reads only `HOME` (no counter, no button).

## Gotchas

- None yet.
