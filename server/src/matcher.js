/**
 * TripTrade matching engine — pure functions, no I/O, no DB.
 *
 * Domain recap:
 *  - A Trip occupies a set of calendar `days` in a given `month`.
 *  - A Post says: "I want to GIVE AWAY these trips (so those days become free),
 *    and I am WILLING TO WORK on `acceptDays` (everything else I want OFF)."
 *  - Two posts match when each pilot's give-away days land entirely on days the
 *    other pilot is willing to work, and nobody ends up double-booked.
 *
 * Credit hours and trip details are intentionally NEVER referenced here — they
 * are display-only and must not influence matching.
 */

/**
 * Resolve the trips referenced by an array of trip ids.
 * Ids are compared loosely-by-string so numeric ids and string ids both work.
 *
 * @param {Array<string|number>} tripIds
 * @param {Array<object>} allTrips
 * @returns {Array<object>} the matching trip objects (missing ids are skipped)
 */
function resolveTrips(tripIds, allTrips) {
  if (!Array.isArray(tripIds)) return [];
  const wanted = new Set(tripIds.map((id) => String(id)));
  return allTrips.filter((trip) => wanted.has(String(trip.id)));
}

/**
 * The set of calendar days a post's give-away trips occupy (a "free up" set).
 *
 * @param {object} post
 * @param {Array<object>} allTrips
 * @returns {Set<number>}
 */
export function giveAwayDays(post, allTrips) {
  const trips = resolveTrips(post.giveAwayTripIds, allTrips);
  const days = new Set();
  for (const trip of trips) {
    for (const day of trip.days || []) days.add(day);
  }
  return days;
}

/**
 * The days a pilot is STILL working after the swap, i.e. days from trips they
 * are KEEPING (not giving away). These are the days a received trip must not
 * collide with.
 *
 * For the MVP we assume the give-away trips are the only trips in play, so a
 * pilot keeps nothing and this set is empty. The function is written so that,
 * once a pilot's full monthly schedule is modeled, it only needs `allTrips` to
 * contain those kept trips and a way to know which trips the pilot owns — the
 * collision logic in `matchPosts` already consumes whatever this returns.
 *
 * @param {object} post
 * @param {Array<object>} allTrips
 * @returns {Set<number>}
 */
export function keptWorkingDays(post, allTrips) {
  // MVP: only give-away trips exist, so nothing is kept.
  // Future: const owned = allTrips.filter(t => String(t.ownerId) === String(post.pilotId) && t.month === post.month);
  //         const giving = new Set(post.giveAwayTripIds.map(String));
  //         return new Set(owned.filter(t => !giving.has(String(t.id))).flatMap(t => t.days));
  return new Set();
}

/** True when every element of `subset` is contained in `superset`. */
function isSubset(subset, superset) {
  for (const value of subset) {
    if (!superset.has(value)) return false;
  }
  return true;
}

/** True when the two sets share at least one element. */
function intersects(a, b) {
  for (const value of a) {
    if (b.has(value)) return true;
  }
  return false;
}

/**
 * Decide whether two posts are a valid mutual trip swap.
 *
 * A and B match when ALL hold:
 *   1. A's give-away days fall ENTIRELY inside B's acceptDays.
 *   2. B's give-away days fall ENTIRELY inside A's acceptDays.
 *   3. No day A RECEIVES (B's give-away days) collides with a day A is still
 *      working (A's kept trips) — and symmetrically for B.
 *   4. Both posts are status === 'open' and in the same month.
 * Plus the obvious guard that a post cannot swap with itself or with another
 * post from the same pilot.
 *
 * @param {object} postA
 * @param {object} postB
 * @param {Array<object>} allTrips
 * @returns {boolean}
 */
export function matchPosts(postA, postB, allTrips) {
  if (!postA || !postB) return false;

  // Can't match a post with itself, nor a pilot with their own other post.
  if (postA.id != null && postA.id === postB.id) return false;
  if (postA.pilotId != null && postA.pilotId === postB.pilotId) return false;

  // (4) status + month gate
  if (postA.status !== 'open' || postB.status !== 'open') return false;
  if (postA.month !== postB.month) return false;

  const aGive = giveAwayDays(postA, allTrips);
  const bGive = giveAwayDays(postB, allTrips);

  // A degenerate post with nothing to give away is not a real swap candidate.
  if (aGive.size === 0 || bGive.size === 0) return false;

  const aAccept = new Set(postA.acceptDays || []);
  const bAccept = new Set(postB.acceptDays || []);

  // (1) A's give-away days must all be days B is willing to work.
  if (!isSubset(aGive, bAccept)) return false;
  // (2) B's give-away days must all be days A is willing to work.
  if (!isSubset(bGive, aAccept)) return false;

  // (3) Collision check: the trips A receives are B's give-away trips, landing
  //     on days `bGive`. Those must not overlap days A is still working.
  const aReceives = bGive;
  const bReceives = aGive;
  if (intersects(aReceives, keptWorkingDays(postA, allTrips))) return false;
  if (intersects(bReceives, keptWorkingDays(postB, allTrips))) return false;

  return true;
}

/**
 * Find every open post that mutually matches `post`.
 *
 * @param {object} post            the post we're finding matches for
 * @param {Array<object>} allOpenPosts  candidate posts (this post may be included; it's skipped)
 * @param {Array<object>} allTrips
 * @returns {Array<object>} the subset of candidates that match `post`
 */
export function findMatches(post, allOpenPosts, allTrips) {
  if (!post) return [];
  return allOpenPosts.filter(
    (candidate) =>
      candidate.id !== post.id && matchPosts(post, candidate, allTrips)
  );
}
