/**
 * A simple month-grid day picker. Pilots tap calendar days to toggle them.
 * `value` is a sorted array of day numbers; `onChange` gets the new array.
 *
 * This is intentionally a plain 1..N grid (no weekday alignment) — pilots think
 * in "day of the month" numbers, and bid packets read the same way.
 */
export default function DayPicker({ value = [], onChange, daysInMonth = 31, accent = 'brand' }) {
  const selected = new Set(value);

  function toggle(day) {
    const next = new Set(selected);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    onChange([...next].sort((a, b) => a - b));
  }

  const accentOn =
    accent === 'green'
      ? 'bg-emerald-500 border-emerald-500 text-white'
      : 'bg-brand-500 border-brand-500 text-white';

  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const on = selected.has(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => toggle(day)}
              className={`h-9 rounded-md border text-sm font-medium transition
                ${on ? accentOn : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400'}`}
            >
              {day}
            </button>
          );
        })}
      </div>
      {value.length > 0 && (
        <p className="mt-2 text-xs text-slate-500">
          Selected: {value.join(', ')}
        </p>
      )}
    </div>
  );
}
