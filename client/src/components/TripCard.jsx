import { formatDayRange } from '../format.js';

/**
 * A trip shown as a card: pairing id, day range, credit. Optionally selectable
 * (used when building a post) and expandable to show display-only details.
 */
export default function TripCard({ trip, selectable, selected, onToggle, compact }) {
  const detail = trip.details || {};
  return (
    <div
      onClick={selectable ? onToggle : undefined}
      className={`rounded-xl border p-3 transition ${
        selectable ? 'cursor-pointer' : ''
      } ${
        selected
          ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
          : 'border-slate-200 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-900">{trip.pairingId}</span>
            {selectable && (
              <span
                className={`inline-block h-4 w-4 rounded border ${
                  selected ? 'bg-brand-500 border-brand-500' : 'border-slate-300'
                }`}
              />
            )}
          </div>
          <div className="text-sm text-slate-600">Days {formatDayRange(trip.days)}</div>
        </div>
        <div className="text-right">
          <div className="text-sm font-medium text-slate-900">{Number(trip.creditHours).toFixed(1)}</div>
          <div className="text-[11px] uppercase tracking-wide text-slate-400">credit</div>
        </div>
      </div>

      {!compact && (detail.legs?.length || detail.layovers?.length || detail.report) && (
        <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500 space-y-0.5">
          {detail.legs?.length ? <div>Legs: {detail.legs.join(' · ')}</div> : null}
          {detail.layovers?.length ? <div>Layover: {detail.layovers.join(', ')}</div> : null}
          {detail.hotel ? <div>Hotel: {detail.hotel}</div> : null}
          {detail.report || detail.release ? (
            <div>
              Report {detail.report || '—'} / Release {detail.release || '—'}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
