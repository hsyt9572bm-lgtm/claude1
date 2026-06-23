import { describe, it, expect } from 'vitest';
import { matchPosts, findMatches, giveAwayDays } from '../src/matcher.js';

/**
 * Shared trip fixtures. `creditHours` and `details` are deliberately set to
 * absurd / asymmetric values to prove they never influence a match.
 */
const trips = [
  // Alice holds trip T1 on the 10th-12th.
  { id: 'T1', pairingId: 'I7028', ownerId: 'alice', days: [10, 11, 12], creditHours: 18.5, details: {}, month: '2026-07' },
  // Bob holds trip T2 on the 20th-21st.
  { id: 'T2', pairingId: 'I7100', ownerId: 'bob', days: [20, 21], creditHours: 6.0, details: {}, month: '2026-07' },
  // Carol holds two short trips she wants to shed together.
  { id: 'T3', pairingId: 'I7200', ownerId: 'carol', days: [5, 6], creditHours: 99.9, details: {}, month: '2026-07' },
  { id: 'T4', pairingId: 'I7201', ownerId: 'carol', days: [7], creditHours: 0.1, details: {}, month: '2026-07' },
  // Dave holds one trip spanning the 5th-7th (mirror of Carol's two trips).
  { id: 'T5', pairingId: 'I7300', ownerId: 'dave', days: [5, 6, 7], creditHours: 14.2, details: {}, month: '2026-07' },
];

describe('giveAwayDays', () => {
  it('unions the days of all referenced give-away trips', () => {
    const post = { giveAwayTripIds: ['T3', 'T4'] };
    expect([...giveAwayDays(post, trips)].sort((a, b) => a - b)).toEqual([5, 6, 7]);
  });

  it('returns an empty set when no trips are referenced', () => {
    expect(giveAwayDays({ giveAwayTripIds: [] }, trips).size).toBe(0);
  });
});

describe('matchPosts — clean 1-for-1 match', () => {
  // Alice gives away T1 (days 10-12); she'll work the 20th-21st.
  const alicePost = {
    id: 'P1', pilotId: 'alice', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T1'], acceptDays: [20, 21],
  };
  // Bob gives away T2 (days 20-21); he'll work the 10th-12th. Exact mirror.
  const bobPost = {
    id: 'P2', pilotId: 'bob', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
  };

  it('matches when each give-away set fits the other pilot exactly', () => {
    expect(matchPosts(alicePost, bobPost, trips)).toBe(true);
  });

  it('is symmetric', () => {
    expect(matchPosts(bobPost, alicePost, trips)).toBe(true);
  });

  it('still matches when accept windows are wider than needed', () => {
    const bobWide = { ...bobPost, acceptDays: [9, 10, 11, 12, 13, 14] };
    const aliceWide = { ...alicePost, acceptDays: [19, 20, 21, 22] };
    expect(matchPosts(aliceWide, bobWide, trips)).toBe(true);
  });

  it('ignores credit hours and details entirely', () => {
    // creditHours on T1 (18.5) and T2 (6.0) differ wildly; match still holds.
    expect(matchPosts(alicePost, bobPost, trips)).toBe(true);
  });
});

describe('matchPosts — multi-trip-for-1 match', () => {
  // Carol gives away T3+T4 (days 5,6,7); she'll work the 5-7 window too? No —
  // she wants Dave's single trip, which also lands on 5-7. So she must accept 5-7.
  const carolPost = {
    id: 'P3', pilotId: 'carol', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T3', 'T4'], acceptDays: [5, 6, 7],
  };
  // Dave gives away T5 (days 5,6,7); he'll work Carol's days 5,6,7.
  const davePost = {
    id: 'P4', pilotId: 'dave', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T5'], acceptDays: [5, 6, 7],
  };

  it('matches two small trips against one larger trip when the day sets line up', () => {
    expect(matchPosts(carolPost, davePost, trips)).toBe(true);
  });
});

describe('matchPosts — non-matches', () => {
  const alicePost = {
    id: 'P1', pilotId: 'alice', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T1'], acceptDays: [20, 21],
  };

  it('does not match when give-away days do not fit the accept window', () => {
    // Bob will only work the 22nd-23rd, but Alice's trip is on 10-12.
    const bobNarrow = {
      id: 'P2', pilotId: 'bob', month: '2026-07', status: 'open',
      giveAwayTripIds: ['T2'], acceptDays: [22, 23],
    };
    expect(matchPosts(alicePost, bobNarrow, trips)).toBe(false);
  });

  it('does not match when only one direction fits', () => {
    // Bob accepts Alice's days (10-12) but Alice does NOT accept Bob's (20-21).
    const aliceBadAccept = { ...alicePost, acceptDays: [25, 26] };
    const bobPost = {
      id: 'P2', pilotId: 'bob', month: '2026-07', status: 'open',
      giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
    };
    expect(matchPosts(aliceBadAccept, bobPost, trips)).toBe(false);
  });

  it('does not match across different months', () => {
    const bobAug = {
      id: 'P2', pilotId: 'bob', month: '2026-08', status: 'open',
      giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
    };
    expect(matchPosts(alicePost, bobAug, trips)).toBe(false);
  });

  it('does not match unless both posts are open', () => {
    const bobMatched = {
      id: 'P2', pilotId: 'bob', month: '2026-07', status: 'matched',
      giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
    };
    expect(matchPosts(alicePost, bobMatched, trips)).toBe(false);
  });

  it('does not match a pilot with their own other post', () => {
    const aliceOther = {
      id: 'P9', pilotId: 'alice', month: '2026-07', status: 'open',
      giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
    };
    expect(matchPosts(alicePost, aliceOther, trips)).toBe(false);
  });
});

describe('findMatches', () => {
  const alicePost = {
    id: 'P1', pilotId: 'alice', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T1'], acceptDays: [20, 21],
  };
  const bobPost = {
    id: 'P2', pilotId: 'bob', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T2'], acceptDays: [10, 11, 12],
  };
  const carolPost = {
    id: 'P3', pilotId: 'carol', month: '2026-07', status: 'open',
    giveAwayTripIds: ['T3', 'T4'], acceptDays: [5, 6, 7],
  };

  it('returns only the posts that mutually match, excluding the query post', () => {
    const matches = findMatches(alicePost, [alicePost, bobPost, carolPost], trips);
    expect(matches.map((p) => p.id)).toEqual(['P2']);
  });

  it('returns an empty array when nothing matches', () => {
    const lonely = {
      id: 'P5', pilotId: 'erin', month: '2026-07', status: 'open',
      giveAwayTripIds: ['T1'], acceptDays: [1, 2, 3],
    };
    expect(findMatches(lonely, [bobPost, carolPost], trips)).toEqual([]);
  });
});
