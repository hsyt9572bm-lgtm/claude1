import { useState } from 'react';
import DayPicker from './DayPicker.jsx';

/** Manually enter a trip: pairing id, days (via the grid), credit, basic details. */
export default function NewTripForm({ month, onCreate, onCancel }) {
  const [pairingId, setPairingId] = useState('');
  const [days, setDays] = useState([]);
  const [creditHours, setCreditHours] = useState('');
  const [legs, setLegs] = useState('');
  const [layovers, setLayovers] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!pairingId.trim()) return setError('Enter a pairing ID.');
    if (days.length === 0) return setError('Tap the calendar to pick the trip days.');
    setSaving(true);
    try {
      await onCreate({
        pairingId: pairingId.trim(),
        days,
        creditHours: creditHours ? Number(creditHours) : 0,
        month,
        details: {
          legs: legs.split(',').map((s) => s.trim()).filter(Boolean),
          layovers: layovers.split(',').map((s) => s.trim()).filter(Boolean),
        },
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Pairing ID</span>
          <input
            value={pairingId}
            onChange={(e) => setPairingId(e.target.value)}
            placeholder="I7028"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Credit hours (display only)</span>
          <input
            value={creditHours}
            onChange={(e) => setCreditHours(e.target.value)}
            type="number"
            step="0.1"
            placeholder="18.5"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </label>
      </div>

      <div>
        <span className="text-sm font-medium text-slate-700">Trip days — tap the calendar</span>
        <div className="mt-2">
          <DayPicker value={days} onChange={setDays} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Legs (comma-separated)</span>
          <input
            value={legs}
            onChange={(e) => setLegs(e.target.value)}
            placeholder="IND-ORD, ORD-DEN"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-slate-700">Layover cities</span>
          <input
            value={layovers}
            onChange={(e) => setLayovers(e.target.value)}
            placeholder="DEN"
            className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Add trip'}
        </button>
        <button type="button" onClick={onCancel} className="rounded-md px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
          Cancel
        </button>
      </div>
    </form>
  );
}
