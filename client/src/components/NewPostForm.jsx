import { useState } from 'react';
import DayPicker from './DayPicker.jsx';
import TripCard from './TripCard.jsx';

/**
 * Create a post: pick one or more give-away trips, then tap the days you're
 * WILLING to work (everything else you want off).
 */
export default function NewPostForm({ month, trips, onCreate, onCancel }) {
  const [selectedTripIds, setSelectedTripIds] = useState([]);
  const [acceptDays, setAcceptDays] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function toggleTrip(id) {
    setSelectedTripIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (selectedTripIds.length === 0) return setError('Pick at least one trip to give away.');
    if (acceptDays.length === 0) return setError('Tap the days you are willing to work.');
    setSaving(true);
    try {
      await onCreate({ giveAwayTripIds: selectedTripIds, acceptDays, month });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <span className="text-sm font-medium text-slate-700">
          Trips to give away <span className="text-slate-400">(days you want OFF)</span>
        </span>
        {trips.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Add a trip first, then come back to post it.</p>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2">
            {trips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                compact
                selectable
                selected={selectedTripIds.includes(trip.id)}
                onToggle={() => toggleTrip(trip.id)}
              />
            ))}
          </div>
        )}
      </div>

      <div>
        <span className="text-sm font-medium text-slate-700">
          Days you're willing to WORK instead <span className="text-slate-400">(tap the calendar)</span>
        </span>
        <div className="mt-2">
          <DayPicker value={acceptDays} onChange={setAcceptDays} accent="green" />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? 'Posting…' : 'Post & find matches'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
          Cancel
        </button>
      </div>
    </form>
  );
}
