# App shell

Tickets: Boilerplate, VUE-15 (Amplified Hollow theme), FE-026 (tagline and About link removed). The full app shell comes with FE-001.

Routes: none of its own. It wraps every page.

## Sub-features

- Header: brand "Hollow Hall" (no tagline) and one nav link, Home.
- Below 768 px the nav link hides behind a menu button; the menu closes after a route change.
- `<main class="page">` holds the routed page.

## How to get to it (user POV)

- Every page shows the header.
- On a phone, tap the menu button to see the link.

## Driving it with verify-ebs

```bash
npm run verify -- flow nav --width 390,1440   # Home link through the phone menu, brand link
npm run verify -- text nav
```

## What proves it works

- `text nav` reads `HOLLOW HALL / HOME` (uppercased by CSS): no tagline, no About.
- `flow nav` at 390: the Home link opens `/` and `menuClosed` is `true`; the brand link goes back to `/`; the step "start on Example" lists `links: ["Home"]`.

## Gotchas

- Text is uppercased with CSS: match links and buttons on `textContent`, case-insensitive, not `innerText`.
- The menu uses Bootstrap's collapse animation: wait until `#main-nav` loses the `collapsing` class before a screenshot.
