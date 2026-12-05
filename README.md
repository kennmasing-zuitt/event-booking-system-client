# Event Booking System — Client

Web app for the Event Booking System: Vue 3, Vite, Bootstrap 5 and Pinia. Works on desktop, tablet and mobile.

> **Disclaimer.** Bootcamp demo project for Zuitt. Zuitt may use screenshots for instruction. All bookings, people and prices are fictional; payments are simulated; artists are named for illustration only, with no affiliation.

## Links

- API: [event-booking-system-server](https://github.com/kennmasing-zuitt/event-booking-system-server)
- Wireframes: [Figma, page 01 · Wireframes](https://www.figma.com/design/Slqy7eXUPG4SayBfH5s7z7/Amplified-Hollow-%E2%80%94-Event-Booking)
- Design notes: [DESIGN.md](DESIGN.md)
- ERD: [server docs/erd.pdf](https://github.com/kennmasing-zuitt/event-booking-system-server/blob/main/docs/erd.pdf)
- Tasks: [Trello board](https://trello.com/b/j3CusqrK/event-booking-system-fe-be)

## Requirements

- Node.js 22 and npm
- The server running locally (see its README)

## Setup

```bash
npm ci
echo "VITE_API_URL=http://localhost:3000/api/v1" > .env.local   # must end with /api/v1
# or, without the server: echo "VITE_USE_MOCKS=true" >> .env.local
npm run dev     # http://localhost:5173
```

`.env.local` is not committed.

## Scripts

| Command                                 | What it does                                                          |
| --------------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                           | Start the dev server                                                  |
| `npm run build` / `npm run preview`     | Build to `dist/` and preview it                                       |
| `npm run lint` / `npm run format:check` | ESLint and Prettier                                                   |
| `npm run verify -- help`                | Drive the app like a user and save proof (see [AGENTS.md](AGENTS.md)) |

## Modules

Each feature lives in `src/mods/<module>/`. The example module shows the pattern:

```text
src/mods/example/
├── example.api.js       # calls the API through the shared `api` from src/api.js
├── example.routes.js    # this module's routes
├── mocks/events.json    # mock data for GET /events
└── pages/ExamplePage.vue  # loading, empty and error states, with Try again
```

To add a module:

1. Copy `src/mods/example/` to `src/mods/<module>/` and rename the files (`<module>.api.js`, `<module>.routes.js`).
2. Import `<module>.routes.js` in `src/router/index.js`, before the catch-all route.
3. Use `api` from `src/api.js` only. Don't create another Axios instance.
4. Mocks: put `mocks/<path>.json` in the module, where `<path>` is the API path with `/` replaced by `.` (`GET /events/pick` reads `mocks/events.pick.json`). Set `VITE_USE_MOCKS=true` in `.env.local` to use them.
5. Add the page to the verify feature map (`.agents/skills/verify-ebs/features/`) and run `npm run verify -- map-check`.

## Contributing

Work on a branch and open a pull request into `main`. One approval from a group member is needed before merging.
