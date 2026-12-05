# About

Tickets: Boilerplate (Pinia counter demo). FE-026 removes this page.

Routes: `/about`

## Sub-features

- Heading "About" with the label "Shared store /".
- Shows the counter from Home: "The store still remembers: N".

## How to get to it (user POV)

- Pick About in the header (in the menu on a phone).

## Driving it with verify-ebs

```bash
npm run verify -- go /about
npm run verify -- text main
npm run verify -- flow nav --width 390,1440
```

## What proves it works

- `go /about`: h1 "About".
- After one "Add One" on Home, `text main` on `/about` reads `The store still remembers: 1`.

## Gotchas

- Use `go` (router, no reload) between Home and About: a fresh load sets the count back to 0.
