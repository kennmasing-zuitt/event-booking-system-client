# Agent notes: Event Booking System client

Read [README.md](README.md) for setup and [DESIGN.md](DESIGN.md) for the look.

## Verify your change like a user

- Before you call a UI change done, drive it with `npm run verify` (skill: `.agents/skills/verify-ebs/SKILL.md`; feature map: `.agents/skills/verify-ebs/features/README.md`).
- Put the evidence in the PR's Verification section: screenshots at 390 and 1440 of each changed page, the `flow` results, and for a bug fix the failing output before and the passing output after. Say what you did not check.
- When you add, move or remove a page, update the feature map and `TOUR` in `scripts/verify/project.mjs`, and run `npm run verify -- map-check`.
