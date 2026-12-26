import { pool } from '../db/pool.js';
import { getReportRanges, getTodayDateString, isValidDateString } from '../utils/dates.js';
import { getSlotLabel, getSlotOrder } from '../utils/slots.js';

function summarizeReadings(readings) {
  if (readings.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = -Infinity;
  let lowest = Infinity;
  let sum = 0;

  for (const r of readings) {
    const val = Number(r.value);
    if (val > highest) highest = val;
    if (val < lowest) lowest = val;
    sum += val;
  }

  return {
    count: readings.length,
    highest,
    lowest,
    average: Math.round((sum / readings.length) * 10) / 10,
  };
}

function mapReadingRow(row) {
  return {
    id: Number(row.id),
    date: row.reading_date,
    slot: row.slot,
    slotLabel: getSlotLabel(row.slot),
    value: Number(row.value),
    notes: row.notes || '',
  };
}

export async function getReports(req, res, next) {
  try {
    const rawDate = req.query.date || getTodayDateString();
    if (!isValidDateString(rawDate)) {
      return res.status(400).json({ error: 'Please provide a valid date (YYYY-MM-DD).' });
    }

    const ranges = getReportRanges(rawDate);

    // Fetch everything from previous month start through selected date in one query
    const { rows } = await pool.query(
      `
        SELECT id, reading_date, slot, value, notes
        FROM readings
        WHERE user_id = $1
          AND reading_date >= $2
          AND reading_date <= $3
        ORDER BY reading_date ASC
      `,
      [req.user.id, ranges.monthly.startDate, ranges.daily.endDate]
    );

    const allReadings = rows.map(mapReadingRow).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return getSlotOrder(a.slot) - getSlotOrder(b.slot);
    });

    const dailyReadings = allReadings.filter((r) => r.date === ranges.daily.startDate);
    const mtdReadings = allReadings.filter(
      (r) => r.date >= ranges.monthToDate.startDate && r.date <= ranges.monthToDate.endDate
    );
    const monthlyReadings = allReadings.filter(
      (r) => r.date >= ranges.monthly.startDate && r.date <= ranges.monthly.endDate
    );

    return res.json({
      date: rawDate,
      daily: {
        ...ranges.daily,
        ...summarizeReadings(dailyReadings),
        readings: dailyReadings,
      },
      monthToDate: {
        ...ranges.monthToDate,
        ...summarizeReadings(mtdReadings),
        readings: mtdReadings,
      },
      monthly: {
        ...ranges.monthly,
        ...summarizeReadings(monthlyReadings),
        readings: monthlyReadings,
      },
    });
  } catch (err) {
    return next(err);
  }
}
