import { Router } from 'express';
import { prisma } from '../db.js';
import { CURRENT_PILOT_ID } from '../currentUser.js';
import { findMatches } from '../matcher.js';

export const api = Router();

/** Convert Prisma's Decimal creditHours to a plain number for JSON. */
function serializeTrip(trip) {
  return { ...trip, creditHours: trip.creditHours == null ? null : Number(trip.creditHours) };
}

/** Current logged-in pilot (MVP stub) plus the roster for the user switcher. */
api.get('/me', async (req, res) => {
  const [pilot, pilots] = await Promise.all([
    prisma.pilot.findUnique({ where: { id: CURRENT_PILOT_ID } }),
    prisma.pilot.findMany({ orderBy: { name: 'asc' } }),
  ]);
  res.json({ currentPilotId: CURRENT_PILOT_ID, pilot, pilots });
});

api.get('/pilots', async (req, res) => {
  res.json(await prisma.pilot.findMany({ orderBy: { name: 'asc' } }));
});

/** Trips, optionally filtered by owner. */
api.get('/trips', async (req, res) => {
  const where = {};
  if (req.query.ownerId) where.ownerId = String(req.query.ownerId);
  if (req.query.month) where.month = String(req.query.month);
  const trips = await prisma.trip.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json(trips.map(serializeTrip));
});

/** Manually enter a trip. */
api.post('/trips', async (req, res) => {
  const { pairingId, ownerId, days, creditHours, details, month } = req.body || {};
  if (!pairingId || !month || !Array.isArray(days) || days.length === 0) {
    return res.status(400).json({ error: 'pairingId, month and a non-empty days array are required.' });
  }
  const trip = await prisma.trip.create({
    data: {
      pairingId: String(pairingId),
      ownerId: ownerId ? String(ownerId) : CURRENT_PILOT_ID,
      days: days.map(Number).sort((a, b) => a - b),
      creditHours: creditHours == null ? 0 : Number(creditHours),
      details: details ?? {},
      month: String(month),
    },
  });
  res.status(201).json(serializeTrip(trip));
});

/** Posts, optionally filtered by pilot. */
api.get('/posts', async (req, res) => {
  const where = {};
  if (req.query.pilotId) where.pilotId = String(req.query.pilotId);
  if (req.query.status) where.status = String(req.query.status);
  if (req.query.month) where.month = String(req.query.month);
  const posts = await prisma.post.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: { pilot: true },
  });
  res.json(posts);
});

/** Create a post (pick give-away trips + enter accept days). */
api.post('/posts', async (req, res) => {
  const { pilotId, giveAwayTripIds, acceptDays, month } = req.body || {};
  if (!Array.isArray(giveAwayTripIds) || giveAwayTripIds.length === 0) {
    return res.status(400).json({ error: 'Pick at least one trip to give away.' });
  }
  if (!Array.isArray(acceptDays) || acceptDays.length === 0) {
    return res.status(400).json({ error: 'Enter at least one day you are willing to work.' });
  }
  if (!month) return res.status(400).json({ error: 'month is required.' });

  const post = await prisma.post.create({
    data: {
      pilotId: pilotId ? String(pilotId) : CURRENT_PILOT_ID,
      giveAwayTripIds: giveAwayTripIds.map(String),
      acceptDays: acceptDays.map(Number).sort((a, b) => a - b),
      month: String(month),
      status: 'open',
    },
    include: { pilot: true },
  });
  res.status(201).json(post);
});

/** Update a post's status (e.g. close it). */
api.patch('/posts/:id', async (req, res) => {
  const { status } = req.body || {};
  if (!['open', 'matched', 'closed'].includes(status)) {
    return res.status(400).json({ error: 'status must be open, matched or closed.' });
  }
  const post = await prisma.post.update({
    where: { id: req.params.id },
    data: { status },
    include: { pilot: true },
  });
  res.json(post);
});

/**
 * Find matches for a single post. Returns each matching post enriched with the
 * other pilot and the trips involved (so the UI can show contact + trip cards).
 */
api.get('/posts/:id/matches', async (req, res) => {
  const post = await prisma.post.findUnique({ where: { id: req.params.id } });
  if (!post) return res.status(404).json({ error: 'Post not found.' });

  const matches = await computeMatches(post);
  res.json(matches);
});

/**
 * All matches across the current pilot's open posts, grouped by post. This is
 * what the dashboard "Matches" panel uses.
 */
api.get('/matches', async (req, res) => {
  const pilotId = req.query.pilotId ? String(req.query.pilotId) : CURRENT_PILOT_ID;
  const myPosts = await prisma.post.findMany({ where: { pilotId, status: 'open' } });

  const result = [];
  for (const post of myPosts) {
    const matches = await computeMatches(post);
    result.push({ post, matches });
  }
  res.json(result);
});

/**
 * Shared helper: run the matcher for `post` against all OTHER open posts in the
 * same month, then hydrate each match with pilot + trip detail for display.
 */
async function computeMatches(post) {
  const openPosts = await prisma.post.findMany({
    where: { status: 'open', month: post.month },
  });
  const allTrips = await prisma.trip.findMany({ where: { month: post.month } });

  const matchedPosts = findMatches(post, openPosts, allTrips);

  // Hydrate for display.
  const pilotIds = [...new Set(matchedPosts.map((p) => p.pilotId))];
  const pilots = await prisma.pilot.findMany({ where: { id: { in: pilotIds } } });
  const pilotById = Object.fromEntries(pilots.map((p) => [p.id, p]));
  const tripById = Object.fromEntries(allTrips.map((t) => [String(t.id), serializeTrip(t)]));

  return matchedPosts.map((mp) => ({
    post: mp,
    pilot: pilotById[mp.pilotId],
    // Trips this match would hand to me (their give-away trips):
    theirTrips: mp.giveAwayTripIds.map((id) => tripById[String(id)]).filter(Boolean),
    // Trips I'd hand to them (my give-away trips):
    myTrips: post.giveAwayTripIds.map((id) => tripById[String(id)]).filter(Boolean),
  }));
}
