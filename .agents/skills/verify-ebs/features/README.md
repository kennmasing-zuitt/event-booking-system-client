# Event Booking System client feature map

One file per user-facing feature: what it is, how a user reaches it, how to drive it with `npm run verify`, and what proves it works. Agents read this before verifying a change. Keep it current: a card that adds, moves or removes a route updates this table and the feature file. `npm run verify -- map-check` fails when a router path is missing here or from `flow tour`, when a row names a path the router no longer has, or when a feature file is missing a section.

Routes are router paths. The built app is served under `/event-booking-system-client/`, so the address a user sees is that base plus the route.

| Route              | Feature                      | Tickets                     |
| ------------------ | ---------------------------- | --------------------------- |
| `/`                | [Home](home.md)              | Boilerplate, FE-026         |
| `/example`         | [Example module](example.md) | FE-026                      |
| `/:pathMatch(.*)*` | [Not found](not-found.md)    | Boilerplate, VUE-15, FE-026 |

The header on every page: [App shell](app-shell.md).
