# App shell

Tickets: Boilerplate, VUE-15 (Amplified Hollow theme). The full app shell comes with FE-001.

Routes: none of its own. It wraps every page.

## Sub-features

- Header: brand "Hollow Hall" with the tagline "Live · Events · Tickets", nav links Home and About.
- Below 768 px the nav links hide behind a menu button; the menu closes after a route change.
- `<main class="page">` holds the routed page.

## How to get to it (user POV)

- Every page shows the header.
- On a phone, tap the menu button to see the links.

## Driving it with verify-ebs

```bash
npm run verify -- flow nav --width 390,1440   # header links, phone menu, brand link
npm run verify -- text nav
```

## What proves it works

- `text nav` reads `HOLLOW HALL / LIVE · EVENTS · TICKETS / HOME / ABOUT` (uppercased by CSS).
- `flow nav` at 390: the About link opens `/about` and `menuClosed` is `true`; the brand link goes back to `/`.

## Gotchas

- Text is uppercased with CSS: match links and buttons on `textContent`, case-insensitive, not `innerText`.
- The menu uses Bootstrap's collapse animation: wait until `#main-nav` loses the `collapsing` class before a screenshot.
