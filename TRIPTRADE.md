# TripTrade

A trip-swap **matching engine** for airline pilots. Pilots bid monthly schedules
by seniority and often miss the days off they want. TripTrade lets a pilot post a
trip they're holding (on days they want OFF) plus the days they'd accept working
instead, then automatically finds another pilot whose situation is the mirror
image so both can swap and get their preferred days off.

> TripTrade only **matches** pilots. It does not execute swaps — pilots
> coordinate the actual trade in their company system (FLICA) themselves.

## Monorepo layout

```
/client   React + Vite + Tailwind front end (dashboard, day-grid pickers)
/server   Node + Express API, Prisma + PostgreSQL, and the matcher
/server/src/matcher.js        the core matching algorithm (pure functions)
/server/test/matcher.test.js  unit tests (vitest)
```

## The matching algorithm

The heart of the app lives in `server/src/matcher.js` as pure, testable functions:

- `matchPosts(postA, postB, allTrips) → boolean`
- `findMatches(post, allOpenPosts, allTrips) → Post[]`

Two posts **A** and **B** match when **all** of these hold:

1. The combined days of A's give-away trips fall **entirely inside** B's `acceptDays`.
2. The combined days of B's give-away trips fall **entirely inside** A's `acceptDays`.
3. No day A *receives* collides with a day A is *still working* (collision check).
   For the MVP, give-away trips are the only trips in play, so `keptWorkingDays`
   returns an empty set — but the check is wired in so a full monthly schedule
   drops in later without touching `matchPosts`.
4. Both posts are `status = open` and in the same `month`.

Plus a guard: a post never matches itself or another post from the same pilot.

**Credit hours and trip details are never part of matching** — they are display
only. The tests deliberately use wildly asymmetric credit values to prove it.

Run the tests:

```bash
cd server
npm install
npm test        # 14 tests: clean 1-for-1, multi-trip-for-1, and non-matches
```

## Running the app

### 1. Database

Either use Docker (a `docker-compose.yml` is provided at the repo root):

```bash
docker compose up -d        # Postgres 16 on localhost:5432, db "triptrade"
```

…or point at any PostgreSQL you have.

### 2. Server

```bash
cd server
cp .env.example .env        # default DATABASE_URL matches docker-compose
npm install                 # runs `prisma generate` automatically
npm run prisma:push         # create the tables
npm run seed                # 5 pilots, 6 trips, 5 posts (matches ready to see)
npm start                   # API on http://localhost:4000
```

### 3. Client

```bash
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api -> :4000)
```

## Demo data

The seed creates immediately-visible matches:

- **Alice ↔ Bob** — a clean 1-for-1 mirror (Alice's days 10–12 ⇄ Bob's 20–21).
- **Carol ↔ Dave** — a multi-trip-for-1 mirror (Carol's two trips on 5,6 + 7 ⇄ Dave's single 5–7 trip).
- **Erin** — a deliberate non-match (open post, zero matches).

The header has a pilot switcher (auth is stubbed for the MVP) so you can view the
dashboard from either side of a match.

## MVP scope

Built: manual trip entry (with a tap-to-toggle month-grid day picker), post
creation (pick give-away trips + accept days), automatic matching with the other
pilot's contact info, a dashboard (my posts / my trips / matches), and a seed.

Stubbed/skipped: authentication (single hardcoded current user), notifications,
FLICA integration/scraping, and payments.
