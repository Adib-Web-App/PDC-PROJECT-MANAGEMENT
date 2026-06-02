# PDC Project Management

Web-based project schedule tracker for fixture design, NCP, and machining milestones.

## Features

- **Schedule table** — CRUD for all schedule fields with selectable overall status
- **Dashboard** — Totals, completed, delayed, in progress, and upcoming machining (7 days)
- **Gantt chart** — Day or week timeline with color-coded stages and delay highlighting
- **Filters** — Project code, fixture designer, CAM programmer, overall status

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173 and go to **Schedule**.

## Build

```bash
npm run build
npm run preview
```

Data is stored in the browser `localStorage` under `pdc-schedule-items`.
