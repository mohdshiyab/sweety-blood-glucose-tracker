import { config } from '../config.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date as 'YYYY-MM-DD' in the configured app timezone.
 */
export function getTodayDateString(timeZone = config.appTimezone) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Validates that a string is a real Gregorian calendar date in YYYY-MM-DD format.
 */
export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Formats a UTC Date object as 'YYYY-MM-DD'.
 */
export function formatUtcDate(date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Adds (or subtracts) whole days from a YYYY-MM-DD string.
 */
export function addDays(dateStr, days) {
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return formatUtcDate(date);
}

/**
 * Computes exact date ranges for the 3 required reports relative to selectedDate:
 *  - Daily: selectedDate .. selectedDate
 *  - Month-to-date: 1st of selected month .. selectedDate
 *  - Monthly: 1st .. last day of the full previous calendar month
 */
export function getReportRanges(selectedDate) {
  const [year, month] = selectedDate.split('-').map(Number);

  const mtdStart = formatUtcDate(new Date(Date.UTC(year, month - 1, 1)));
  const prevMonthStart = formatUtcDate(new Date(Date.UTC(year, month - 2, 1)));
  // Day 0 of the current month is the last day of the previous month (handles leap years & Jan -> Dec).
  const prevMonthEnd = formatUtcDate(new Date(Date.UTC(year, month - 1, 0)));

  return {
    daily: { startDate: selectedDate, endDate: selectedDate },
    monthToDate: { startDate: mtdStart, endDate: selectedDate },
    monthly: { startDate: prevMonthStart, endDate: prevMonthEnd },
  };
}
