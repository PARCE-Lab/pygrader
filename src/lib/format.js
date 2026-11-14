export function formatDue(date) {
  if (!date) return '';
  return date.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function isPast(date) {
  return Boolean(date) && date.getTime() < Date.now();
}

// Points: 2, 3.5, 0.33 (never 3.50).
export const formatPoints = (n) => String(Number(n.toFixed(2)));
