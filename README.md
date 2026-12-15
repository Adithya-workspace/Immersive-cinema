# Vantage: Immersive Cinema

**Live demo: https://immersive-cinema-y1se.vercel.app/**

Movie ticket booking with a 3D auditorium: pick seats from above, fly into any of
them, look around, and compare views before booking. The demo uses sample films
and venues, simulated payment, and saves bookings in your own browser only.

## Quickest way to see it

Double-click `Vantage-Immersive-Cinema.html` (delivered alongside this project).
It runs in the browser with no install (tested in Chromium); bookings are saved in
that browser. Rebuild it with `npm run build:standalone` (output:
`dist-standalone/index.html`).

## Run the full app with its server (Windows, macOS or Linux)

Needs Node.js 22.13 or newer (`node -v`).

```bash
npm install
npm run dev
```

Open http://localhost:5173. The API runs on port 8787.

Production build: `npm run build`, then `npm start` and open http://localhost:8787.

`npm test` runs the geometry, camera-path and booking API tests.

## Deploy to Vercel

Vercel hosts static sites and serverless functions, so it cannot run the Express +
SQLite server. `vercel.json` therefore builds the **web mode** (`npm run build:web`):
the same app, with bookings saved in each visitor's browser instead of on a server.
Push to GitHub, import the repo in Vercel and deploy; no settings need changing.
To run that build locally: `npm run build:web && npx vite preview --mode web`.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/data/theatres.ts` | Theatre configs: screen, room, rows, prices, lighting, seat limit (`maxSeats`) |
| `src/data/auditoriumConfig.ts` | Viewing-quality thresholds, eye height, fees, group-spread distance |
| `src/features/cinema3d/` | 3D scene, seats, camera paths, first-person look, visibility rays, comparison |
| `src/pages/` | Home, details, theatres, showtimes, auditorium, checkout, confirmation, account |
| `server/` | Express API with SQLite (`data/vantage.db`, created on first run) |

## Controls

Overview: drag to orbit, scroll or pinch to zoom, click or tap to select.
Seat view: drag or arrow keys to look around; "Face screen" recentres.

## How the estimates work

Distance and angles come from each seat's eye point and the screen rectangle.
Visibility casts 512 rays (32 x 16) from the eye to the screen and tests them
against the seat backs and seated heads of every seat ahead. The rating is the
weakest of four factors (screen width angle, look-up angle, off-centre angle,
visibility). These describe the 3D model, not a surveyed real auditorium.

## What is simulated

Films, cast, ratings, venues, addresses, distances to venues and availability are
sample data. Payment is simulated and no card details are collected. There is no
user sign-in: the account page is local to the browser, and anyone with a booking
reference can read that booking. Add authentication before storing real customer data.

## Not done yet

- Real payment gateway and theatre booking backend
- Seat holds during checkout (the server rejects double bookings at confirm time)
- Video trailers (the teaser is an animation made from the key art)
- PostgreSQL (the SQL is confined to `server/app.ts`)
- Performance profiling on physical low-end devices (tested only in headless Chromium)
- Per-seat angling: every chair faces straight ahead, with no curved rows
