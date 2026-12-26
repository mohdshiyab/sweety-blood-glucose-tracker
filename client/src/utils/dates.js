const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Returns today's local calendar date as 'YYYY-MM-DD'.
 */
export function getLocalToday() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats '2026-10-15' -> '15 Oct 2026'.
 */
export function formatDisplayDate(dateStr, { includeYear = true, includeWeekday = false } = {}) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;

  const base = `${d} ${MONTHS_SHORT[m - 1]}${includeYear ? ` ${y}` : ''}`;
  if (!includeWeekday) return base;

  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAYS_SHORT[utcDate.getUTCDay()]}, ${base}`;
}

/**
 * Formats a range like '2026-10-01'..'2026-10-15' -> '1 Oct – 15 Oct 2026'.
 */
export function formatDateRange(startDate, endDate) {
  if (!startDate || !endDate) return '';
  if (startDate === endDate) {
    return formatDisplayDate(startDate, { includeYear: true });
  }
  const [sy] = startDate.split('-');
  const [ey] = endDate.split('-');
  const startLabel = formatDisplayDate(startDate, { includeYear: sy !== ey });
  const endLabel = formatDisplayDate(endDate, { includeYear: true });
  return `${startLabel} – ${endLabel}`;
}
