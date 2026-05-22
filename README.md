# CommonRoom

A cohort communication tool for Cursor Boston — rooms, tables, help threads, sessions, calendar, kudos, and pull requests.

Built during Week 2 as the comms platform lap.

## Features

- **Rooms** — `#general`, `#sessions`, `#help` with filtered feeds and help threads (reply, mark solved)
- **Tables** — small-group chats with meet links, scheduled meets, and member management
- **Calendar** — month/week view with tasks and meets
- **Kudos** — shoutouts with filters and popup form
- **Pull requests** — open and merged PR overview

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 |
| Language | TypeScript |
| Build tool | Vite |
| Styling | Inline styles + global CSS |
| State | React `useState` / `useMemo` |
| Data | `src/data.ts` — seed data and helpers |

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build
```

## Deployment

```bash
npm run build
# deploy the dist/ folder to Vercel, Netlify, or any static host
```
