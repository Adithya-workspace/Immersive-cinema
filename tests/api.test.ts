import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../server/app';
import { showtimesFor, upcomingDates } from '../src/data/showtimes';

let server: Server;
let base = '';
const show = showtimesFor('the-last-meridian', 'grand', upcomingDates()[1])[0];
const post = (body: unknown) =>
  fetch(`${base}/api/bookings`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

beforeAll(async () => {
  server = createApp(':memory:').listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());

describe('booking API', () => {
  it('books free seats once, pricing them on the server', async () => {
    const { statuses } = (await (await fetch(`${base}/api/showtimes/${show.id}/seats`)).json()) as { statuses: Record<string, string> };
    const free = Object.keys(statuses).filter((id) => statuses[id] === 'available' && id.startsWith('D')).slice(0, 2);
    const body = { showtimeId: show.id, seatIds: free, name: 'Test', email: 't@example.com', total: 1 };
    const first = await post(body);
    expect(first.status).toBe(201);
    const booking = (await first.json()) as { total: number; reference: string };
    expect(booking.total).toBe(2 * 260 + 2 * 35);
    expect((await post(body)).status).toBe(409);
    const after = (await (await fetch(`${base}/api/showtimes/${show.id}/seats`)).json()) as { statuses: Record<string, string> };
    expect(after.statuses[free[0]]).toBe('occupied');
    expect((await fetch(`${base}/api/bookings/${booking.reference}`)).status).toBe(200);
  });
  it('rejects bad input', async () => {
    const ok = { showtimeId: show.id, seatIds: ['E8'], name: 'T', email: 't@example.com' };
    expect((await post({ ...ok, seatIds: ['Z9'] })).status).toBe(400);
    expect((await post({ ...ok, seatIds: ['E8', 'E8'] })).status).toBe(400);
    expect((await post({ ...ok, email: 'nope' })).status).toBe(400);
    expect((await post({ ...ok, showtimeId: 'made~up' })).status).toBe(404);
  });
});
