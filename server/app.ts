import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import express from 'express';
import type { SeatStatus } from '../src/types';
import { sampleStatus } from '../src/data/availability';
import { parseShowtime } from '../src/data/showtimes';
import { getTheatre } from '../src/data/theatres';
import { buildAuditorium } from '../src/features/cinema3d/seatLayout';
import { prepareBooking } from '../src/utils/bookingRules';

export function createApp(dbPath: string) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (reference TEXT PRIMARY KEY, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS booked_seats (
      showtime_id TEXT NOT NULL,
      seat_id TEXT NOT NULL,
      reference TEXT NOT NULL REFERENCES bookings(reference),
      PRIMARY KEY (showtime_id, seat_id)
    );
  `);

  const statusesFor = (showtimeId: string, theatreId: string) => {
    const booked = new Set(
      db.prepare('SELECT seat_id FROM booked_seats WHERE showtime_id = ?').all(showtimeId).map((r) => String(r.seat_id)),
    );
    const statuses: Record<string, SeatStatus> = {};
    for (const s of buildAuditorium(getTheatre(theatreId)!).seats)
      statuses[s.id] = booked.has(s.id) ? 'occupied' : sampleStatus(showtimeId, s.row, s.number);
    return statuses;
  };

  const app = express();
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/showtimes/:id/seats', (req, res) => {
    const show = parseShowtime(req.params.id);
    if (!show) return void res.status(404).json({ error: 'This showtime is no longer on sale.' });
    res.json({ statuses: statusesFor(show.id, show.theatreId), sample: true });
  });

  app.post('/api/bookings', (req, res) => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = prepareBooking(req.body ?? {}, statusesFor, `VG-${randomBytes(4).toString('hex').toUpperCase()}`);
      if (!result.ok) {
        db.exec('ROLLBACK');
        return void res.status(result.status).json({ error: result.error, seats: result.seats });
      }
      const { booking } = result;
      db.prepare('INSERT INTO bookings (reference, data) VALUES (?, ?)').run(booking.reference, JSON.stringify(booking));
      const insert = db.prepare('INSERT INTO booked_seats (showtime_id, seat_id, reference) VALUES (?, ?, ?)');
      for (const s of booking.seats) insert.run(booking.showtimeId, s.id, booking.reference);
      db.exec('COMMIT');
      res.status(201).json(booking);
    } catch (error) {
      db.exec('ROLLBACK');
      console.error(error);
      res.status(500).json({ error: 'The booking could not be saved.' });
    }
  });

  app.get('/api/bookings/:reference', (req, res) => {
    const row = db.prepare('SELECT data FROM bookings WHERE reference = ?').get(req.params.reference);
    if (!row) return void res.status(404).json({ error: 'No booking with that reference.' });
    res.json(JSON.parse(String(row.data)));
  });

  app.use('/api', (_req, res) => void res.status(404).json({ error: 'Not found' }));

  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.use((_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  return app;
}
