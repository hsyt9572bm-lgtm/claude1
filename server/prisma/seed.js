/**
 * Seed script: 5 fake pilots with trips and posts arranged so matches exist
 * immediately. Run with `npm run seed`.
 *
 * The marquee demo: Alice and Bob are a clean 1-for-1 mirror, and Carol/Dave
 * are a multi-trip-for-1 mirror. Erin is a deliberate non-match so the dashboard
 * shows an open post with zero matches too.
 *
 * The CURRENT_PILOT in the app is Alice (see src/currentUser.js), so logging in
 * shows her post matched against Bob right away.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MONTH = '2026-07';

async function main() {
  // Clean slate so the seed is idempotent.
  await prisma.post.deleteMany();
  await prisma.trip.deleteMany();
  await prisma.pilot.deleteMany();

  const pilots = await Promise.all([
    prisma.pilot.create({ data: { id: 'alice', name: 'Alice Nguyen', base: 'IND', aircraft: 'EM7', contact: 'alice.nguyen@example.com' } }),
    prisma.pilot.create({ data: { id: 'bob', name: 'Bob Carter', base: 'IND', aircraft: 'EM7', contact: '317-555-0142' } }),
    prisma.pilot.create({ data: { id: 'carol', name: 'Carol Diaz', base: 'IND', aircraft: 'EM7', contact: 'carol.diaz@example.com' } }),
    prisma.pilot.create({ data: { id: 'dave', name: 'Dave Olsen', base: 'IND', aircraft: 'EM7', contact: '317-555-0199' } }),
    prisma.pilot.create({ data: { id: 'erin', name: 'Erin Walsh', base: 'IND', aircraft: 'EM7', contact: 'erin.walsh@example.com' } }),
  ]);

  // Trips. creditHours/details are display-only and intentionally varied.
  const trips = await Promise.all([
    // Alice holds a 3-day trip on the 10th-12th she wants OFF.
    prisma.trip.create({ data: {
      id: 'T1', pairingId: 'I7028', ownerId: 'alice', days: [10, 11, 12], creditHours: 18.5, month: MONTH,
      details: { legs: ['IND-ORD', 'ORD-DEN', 'DEN-IND'], layovers: ['DEN'], hotel: 'Westin Denver', report: '06:15', release: '19:40' },
    }}),
    // Bob holds a 2-day trip on the 20th-21st he wants OFF.
    prisma.trip.create({ data: {
      id: 'T2', pairingId: 'I7100', ownerId: 'bob', days: [20, 21], creditHours: 11.2, month: MONTH,
      details: { legs: ['IND-ATL', 'ATL-IND'], layovers: ['ATL'], hotel: 'Marriott Airport', report: '12:00', release: '21:15' },
    }}),
    // Carol holds two short trips (days 5-6 and day 7) she wants OFF together.
    prisma.trip.create({ data: {
      id: 'T3', pairingId: 'I7200', ownerId: 'carol', days: [5, 6], creditHours: 9.8, month: MONTH,
      details: { legs: ['IND-DFW', 'DFW-IND'], layovers: ['DFW'], hotel: 'Hyatt DFW', report: '07:30', release: '18:50' },
    }}),
    prisma.trip.create({ data: {
      id: 'T4', pairingId: 'I7201', ownerId: 'carol', days: [7], creditHours: 4.6, month: MONTH,
      details: { legs: ['IND-MEM', 'MEM-IND'], layovers: [], hotel: null, report: '14:10', release: '22:05' },
    }}),
    // Dave holds one 3-day trip on days 5-7 he wants OFF (mirror of Carol's two).
    prisma.trip.create({ data: {
      id: 'T5', pairingId: 'I7300', ownerId: 'dave', days: [5, 6, 7], creditHours: 16.9, month: MONTH,
      details: { legs: ['IND-LAX', 'LAX-SFO', 'SFO-IND'], layovers: ['LAX', 'SFO'], hotel: 'Hilton LAX', report: '05:50', release: '20:30' },
    }}),
    // Erin holds a trip on days 25-27 but her accept window matches no one.
    prisma.trip.create({ data: {
      id: 'T6', pairingId: 'I7400', ownerId: 'erin', days: [25, 26, 27], creditHours: 15.0, month: MONTH,
      details: { legs: ['IND-SEA', 'SEA-IND'], layovers: ['SEA'], hotel: 'Grand Hyatt Seattle', report: '08:00', release: '23:00' },
    }}),
  ]);

  // Posts — the mirror structure that produces matches.
  await prisma.post.createMany({ data: [
    // Alice: shed T1 (days 10-12); willing to work Bob's days 20-21.
    { id: 'P1', pilotId: 'alice', giveAwayTripIds: ['T1'], acceptDays: [19, 20, 21, 22], month: MONTH, status: 'open' },
    // Bob: shed T2 (days 20-21); willing to work Alice's days 10-12.  -> matches Alice
    { id: 'P2', pilotId: 'bob', giveAwayTripIds: ['T2'], acceptDays: [9, 10, 11, 12, 13], month: MONTH, status: 'open' },
    // Carol: shed T3+T4 (days 5,6,7); willing to work days 5-7.
    { id: 'P3', pilotId: 'carol', giveAwayTripIds: ['T3', 'T4'], acceptDays: [5, 6, 7], month: MONTH, status: 'open' },
    // Dave: shed T5 (days 5-7); willing to work days 5-7.  -> matches Carol
    { id: 'P4', pilotId: 'dave', giveAwayTripIds: ['T5'], acceptDays: [5, 6, 7], month: MONTH, status: 'open' },
    // Erin: shed T6 (days 25-27); only willing to work days 1-3. Matches nobody.
    { id: 'P5', pilotId: 'erin', giveAwayTripIds: ['T6'], acceptDays: [1, 2, 3], month: MONTH, status: 'open' },
  ]});

  console.log(`Seeded ${pilots.length} pilots, ${trips.length} trips, 5 posts.`);
  console.log('Expected matches: Alice(P1)<->Bob(P2), Carol(P3)<->Dave(P4). Erin(P5) matches nobody.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
