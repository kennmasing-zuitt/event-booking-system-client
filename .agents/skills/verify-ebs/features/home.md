# Home

Tickets: Boilerplate (Pinia counter demo). FE-026 removes the counter demo.

Routes: `/`

## Sub-features

- Heading "Home" with the label "Pinia counter /".
- Counter demo: "Count: N (double: 2N)" and an "Add One" button that adds 1 and shows a toast.

## How to get to it (user POV)

- Open the site, or pick Home in the header, or the brand.

## Driving it with verify-ebs

```bash
npm run verify -- go /
npm run verify -- shot / --width 390,1440
npm run verify -- eval '[...document.querySelectorAll("main button")].find((b) => b.textContent.trim() === "Add One").click()'
npm run verify -- text main
```

## What proves it works

- `go /`: h1 "Home".
- After one "Add One" click: `Count: 1 (double: 2)` and the toast `Count is now 1`.

## Gotchas

- The count lives in page memory: `reset` (a reload) sets it back to 0.
