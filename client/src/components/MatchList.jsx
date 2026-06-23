import { formatDayRange } from '../format.js';
import TripCard from './TripCard.jsx';

/**
 * Renders matches grouped by the current pilot's posts. Each match shows the
 * other pilot's contact and which trips would change hands. TripTrade only
 * MATCHES — the actual swap is coordinated by the pilots in FLICA.
 */
export default function MatchList({ matchGroups }) {
  const totalMatches = matchGroups.reduce((n, g) => n + g.matches.length, 0);

  if (matchGroups.length === 0) {
    return <p className="text-sm text-slate-500">You have no open posts yet. Post a trip to find a swap.</p>;
  }

  return (
    <div className="space-y-5">
      {totalMatches === 0 && (
        <p className="text-sm text-slate-500">
          No matches yet across your {matchGroups.length} open post{matchGroups.length > 1 ? 's' : ''}.
          Check back as more pilots post.
        </p>
      )}

      {matchGroups.map((group) =>
        group.matches.length === 0 ? null : (
          <div key={group.post.id}>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Matches for your post (give away days {formatDayRange(
                group.matches[0].myTrips.flatMap((t) => t.days)
              )})
            </h4>
            <div className="mt-2 space-y-3">
              {group.matches.map((m) => (
                <div key={m.post.id} className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-900">{m.pilot?.name}</div>
                      <div className="text-xs text-slate-500">
                        {m.pilot?.base} · {m.pilot?.aircraft}
                      </div>
                    </div>
                    <a
                      href={contactHref(m.pilot?.contact)}
                      className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
                    >
                      Contact: {m.pilot?.contact}
                    </a>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div>
                      <div className="mb-1 text-xs font-medium text-slate-500">You give them</div>
                      <div className="space-y-2">
                        {m.myTrips.map((t) => (
                          <TripCard key={t.id} trip={t} compact />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 text-xs font-medium text-slate-500">You get</div>
                      <div className="space-y-2">
                        {m.theirTrips.map((t) => (
                          <TripCard key={t.id} trip={t} compact />
                        ))}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    TripTrade only matches you two — coordinate and execute the swap in FLICA.
                  </p>
                </div>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}

function contactHref(contact = '') {
  if (contact.includes('@')) return `mailto:${contact}`;
  return `tel:${contact.replace(/[^0-9+]/g, '')}`;
}
