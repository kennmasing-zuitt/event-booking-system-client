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
echo "VITE_API_URL=http://localhost:3000/api/v1" > .env.local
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

## Contributing

Work on a branch and open a pull request into `main`. One approval from a group member is needed before merging.
