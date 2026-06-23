import { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';
import { formatDayRange, formatMonth } from './format.js';
import TripCard from './components/TripCard.jsx';
import NewTripForm from './components/NewTripForm.jsx';
import NewPostForm from './components/NewPostForm.jsx';
import MatchList from './components/MatchList.jsx';

const MONTH = '2026-07';

export default function App() {
  const [me, setMe] = useState(null);
  const [pilots, setPilots] = useState([]);
  const [currentPilotId, setCurrentPilotId] = useState(null);
  const [trips, setTrips] = useState([]);
  const [posts, setPosts] = useState([]);
  const [matchGroups, setMatchGroups] = useState([]);
  const [showTripForm, setShowTripForm] = useState(false);
  const [showPostForm, setShowPostForm] = useState(false);
  const [loading, setLoading] = useState(true);

  // The MVP has no auth; /me returns a hardcoded pilot but we let you switch
  // pilots in the header so matches are easy to explore from both sides.
  useEffect(() => {
    api.me().then((data) => {
      setMe(data.pilot);
      setPilots(data.pilots);
      setCurrentPilotId(data.currentPilotId);
    });
  }, []);

  const refresh = useCallback(async (pilotId) => {
    if (!pilotId) return;
    setLoading(true);
    const [t, p, m] = await Promise.all([
      api.trips(pilotId, MONTH),
      api.posts(pilotId),
      api.matches(pilotId),
    ]);
    setTrips(t);
    setPosts(p);
    setMatchGroups(m);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (currentPilotId) refresh(currentPilotId);
  }, [currentPilotId, refresh]);

  const currentPilot = pilots.find((p) => p.id === currentPilotId) || me;

  async function handleCreateTrip(data) {
    await api.createTrip({ ...data, ownerId: currentPilotId });
    setShowTripForm(false);
    refresh(currentPilotId);
  }

  async function handleCreatePost(data) {
    await api.createPost({ ...data, pilotId: currentPilotId });
    setShowPostForm(false);
    refresh(currentPilotId);
  }

  async function handleClosePost(id) {
    await api.updatePost(id, 'closed');
    refresh(currentPilotId);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white font-bold">T</div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 leading-none">TripTrade</h1>
              <p className="text-xs text-slate-500">Pilot trip-swap matching · {formatMonth(MONTH)}</p>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-slate-500">Signed in as</span>
            <select
              value={currentPilotId || ''}
              onChange={(e) => setCurrentPilotId(e.target.value)}
              className="rounded-md border border-slate-300 px-2 py-1.5 text-sm font-medium"
            >
              {pilots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.base}/{p.aircraft})
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-6">
        {loading && !currentPilot ? (
          <p className="text-slate-500">Loading…</p>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Matches — the payoff, given the most prominent column. */}
            <section className="lg:col-span-2 lg:row-span-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">Matches found</h2>
                  <button
                    onClick={() => refresh(currentPilotId)}
                    className="text-sm text-brand-600 hover:underline"
                  >
                    Refresh
                  </button>
                </div>
                <MatchList matchGroups={matchGroups} />
              </div>
            </section>

            {/* My posts */}
            <section>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">My posts</h2>
                  <button
                    onClick={() => setShowPostForm((v) => !v)}
                    className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                  >
                    {showPostForm ? 'Close' : 'New post'}
                  </button>
                </div>

                {showPostForm && (
                  <div className="mb-4 rounded-xl bg-slate-50 p-4">
                    <NewPostForm
                      month={MONTH}
                      trips={trips}
                      onCreate={handleCreatePost}
                      onCancel={() => setShowPostForm(false)}
                    />
                  </div>
                )}

                {posts.length === 0 ? (
                  <p className="text-sm text-slate-500">No posts yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {posts.map((post) => (
                      <li key={post.id} className="rounded-lg border border-slate-200 p-3">
                        <div className="flex items-center justify-between">
                          <div className="text-sm">
                            <span className="font-medium text-slate-900">
                              Give away {post.giveAwayTripIds.length} trip
                              {post.giveAwayTripIds.length > 1 ? 's' : ''}
                            </span>
                            <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${statusBadge(post.status)}`}>
                              {post.status}
                            </span>
                          </div>
                          {post.status === 'open' && (
                            <button
                              onClick={() => handleClosePost(post.id)}
                              className="text-xs text-slate-400 hover:text-red-600"
                            >
                              Close
                            </button>
                          )}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Willing to work: days {formatDayRange(post.acceptDays)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* My trips */}
            <section>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">My trips</h2>
                  <button
                    onClick={() => setShowTripForm((v) => !v)}
                    className="rounded-md border border-brand-600 px-3 py-1.5 text-sm font-medium text-brand-600 hover:bg-brand-50"
                  >
                    {showTripForm ? 'Close' : 'Add trip'}
                  </button>
                </div>

                {showTripForm && (
                  <div className="mb-4 rounded-xl bg-slate-50 p-4">
                    <NewTripForm
                      month={MONTH}
                      onCreate={handleCreateTrip}
                      onCancel={() => setShowTripForm(false)}
                    />
                  </div>
                )}

                {trips.length === 0 ? (
                  <p className="text-sm text-slate-500">No trips yet. Add the trips you're holding.</p>
                ) : (
                  <div className="space-y-2">
                    {trips.map((trip) => (
                      <TripCard key={trip.id} trip={trip} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function statusBadge(status) {
  if (status === 'open') return 'bg-emerald-100 text-emerald-700';
  if (status === 'matched') return 'bg-amber-100 text-amber-700';
  return 'bg-slate-100 text-slate-500';
}
