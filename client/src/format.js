// Display helpers.

/** "10, 11, 12" -> "10–12"; non-contiguous -> "5–6, 9". */
export function formatDayRange(days = []) {
  if (!days.length) return '—';
  const sorted = [...days].sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
      start = prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}–${prev}`);
  return ranges.join(', ');
}

/** "2026-07" -> "Jul 2026" */
export function formatMonth(month) {
  if (!month) return '';
  const [y, m] = month.split('-').map(Number);
  const name = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1];
  return `${name} ${y}`;
}
