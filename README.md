# Pitstop

A team communication dashboard for the Cursor Boston builder cohort, F1-themed.  
Built during Week 2 (Circuit 2) as the comms platform lap.

## What it is

Pitstop is a single-page communication hub that aggregates team activity across channels and platforms. It uses F1 racing terminology throughout — drivers, laps, pit lane, circuits — to match the pace and competitive energy of a build cohort.

## Features

- **Dashboard** — Live circuit overview: countdown timer to the deadline, cohort stats (laps in, drivers on track, open PRs, checklist progress), full driver roster with on-track / in-garage status
- **Garage feed** — Per-channel message feed (`#general`, `#laps`, `#pit-lane`, `#help`) with structured card types: checkpoint (AI-detected deadline), lap submission (with vote), pit lane (PR review), debrief request
- **Pit crew checklist** — Task panel in the right sidebar, auto-populated from detected events
- **Race calendar** — Dynamic calendar built from the current month with event markers
- **Inbox** — Sidebar links to Discord, Slack, and Email (OAuth integration required to show real messages)
- **Driver presence** — All 17 cohort members shown as on track or in garage

## Tech stack

| Layer | Choice |
|---|---|
| Framework | React 18 |
| Language | TypeScript |
| Build tool | Vite |
| Styling | Inline styles + global CSS |
| State | React `useState` / `useEffect` |
| Data | `src/data.ts` — single source of truth |

## Project structure

```
src/
  App.tsx      — all UI components
  data.ts      — cohort roster, circuit config, messages, tasks, events
  types.ts     — TypeScript interfaces
  index.css    — global styles, scrollbars, hover effects
  main.tsx     — React entry point
index.html
vite.config.ts
tsconfig.json
package.json
```

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production build → dist/
npm run preview   # preview the production build
```

## Cohort — Cursor Boston · Season 1

17 members sourced from the [Week 1 PM tool](https://cursor-boston-w1pm-placeholder.vercel.app):

Aarav Raina · Alaska Lam · Antonio Mele · B Raghavendra · Bo Wu · Brad Egan · Brendan Erhard · James Fleck · Jon Littel · Kristjan Varnik · Neha Chaudhari · Paramjeet Singh · Siddharth Tewari · Simran Kumari · Steffi Actor · Thomas Ou · Ying Chen

## Data model

All app data lives in `src/data.ts`. To update for a new circuit:

1. Bump `CURRENT_CIRCUIT.number` and update `deadline`, `codename`, `description`
2. Add a new entry to `CIRCUITS` and set the previous one to `status: 'done'`
3. Update `COHORT` — flip `onTrack`, `lapSubmitted`, `prOpen` as drivers submit
4. Add real messages to `MESSAGES` as they come in

## What needs real integration to go live

| Feature | What's needed |
|---|---|
| Feed messages | Backend / database (Supabase, Firebase, etc.) |
| Discord inbox | Discord OAuth2 + `messages.read` scope |
| Slack inbox | Slack OAuth2 + `channels:history` scope |
| Email inbox | Microsoft Graph API or Gmail API |
| GitHub PR cards | GitHub Webhooks → PR events |
| Lap votes | Persistent storage for vote counts |

## Deployment

```bash
npm run build
# deploy the dist/ folder to Vercel, Netlify, or any static host
```
