import { pool } from '../db/pool.js';
import {
  getSlotDuplicateMessage,
  getSlotLabel,
  MAX_READINGS_PER_DAY,
  VALID_SLOT_KEYS,
} from '../utils/slots.js';
import { isValidDateString } from '../utils/dates.js';
import { validateReadingInput } from '../utils/validation.js';

const SLOT_ORDER_SQL = `
  CASE slot
    WHEN 'morning_fasting' THEN 1
    WHEN 'after_breakfast' THEN 2
    WHEN 'after_lunch' THEN 3
    WHEN 'after_dinner' THEN 4
    ELSE 99
  END
`;

export function serializeReading(row) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    date: row.reading_date,
    slot: row.slot,
    slotLabel: getSlotLabel(row.slot),
    value: Number(row.value),
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseReadingId(rawId) {
  if (!/^\d+$/.test(String(rawId))) return null;
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function listReadings(req, res, next) {
  try {
    const userId = req.user.id;
    const rawPage = req.query.page ?? '1';
    const rawLimit = req.query.limit ?? '20';

    const page = Math.max(1, parseInt(rawPage, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(rawLimit, 10) || 20));
    const offset = (page - 1) * limit;

    const conditions = ['user_id = $1'];
    const params = [userId];

    if (req.query.date) {
      if (!isValidDateString(req.query.date)) {
        return res.status(400).json({ error: 'Invalid date filter. Use YYYY-MM-DD.' });
      }
      params.push(req.query.date);
      conditions.push(`reading_date = $${params.length}`);
    }

    if (req.query.startDate) {
      if (!isValidDateString(req.query.startDate)) {
        return res.status(400).json({ error: 'Invalid startDate filter. Use YYYY-MM-DD.' });
      }
      params.push(req.query.startDate);
      conditions.push(`reading_date >= $${params.length}`);
    }

    if (req.query.endDate) {
      if (!isValidDateString(req.query.endDate)) {
        return res.status(400).json({ error: 'Invalid endDate filter. Use YYYY-MM-DD.' });
      }
      params.push(req.query.endDate);
      conditions.push(`reading_date <= $${params.length}`);
    }

    if (req.query.slot) {
      if (!VALID_SLOT_KEYS.includes(req.query.slot)) {
        return res.status(400).json({ error: 'Invalid slot filter.' });
      }
      params.push(req.query.slot);
      conditions.push(`slot = $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM readings WHERE ${whereClause}`,
      params
    );
    const total = countResult.rows[0].total;

    const dataParams = [...params, limit, offset];
    const { rows } = await pool.query(
      `
        SELECT id, user_id, reading_date, slot, value, notes, created_at, updated_at
        FROM readings
        WHERE ${whereClause}
        ORDER BY reading_date DESC, ${SLOT_ORDER_SQL} ASC
        LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
      `,
      dataParams
    );

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.json({
      readings: rows.map(serializeReading),
      meta: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : totalPages,
        hasNextPage: page < totalPages && total > 0,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReading(req, res, next) {
  try {
    const id = parseReadingId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const { rows } = await pool.query(
      `
        SELECT id, user_id, reading_date, slot, value, notes, created_at, updated_at
        FROM readings
        WHERE id = $1 AND user_id = $2
      `,
      [id, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.json({ reading: serializeReading(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

export async function createReading(req, res, next) {
  const client = await pool.connect();
  let currentSlot = req.body?.slot;

  try {
    const { valid, errors, data } = validateReadingInput(req.body);
    if (!valid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ error: firstError, errors });
    }
    currentSlot = data.slot;

    await client.query('BEGIN');

    // Serialize concurrent inserts for the same user & date
    await client.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [
      req.user.id,
      data.date,
    ]);

    const { rows: countRows } = await client.query(
      'SELECT COUNT(*)::int AS count FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, data.date]
    );

    if (countRows[0].count >= MAX_READINGS_PER_DAY) {
      await client.query('ROLLBACK');
      const message = 'You can add only 4 readings per day.';
      return res.status(400).json({ error: message, errors: { date: message } });
    }

    const { rows: dupRows } = await client.query(
      'SELECT 1 FROM readings WHERE user_id = $1 AND reading_date = $2 AND slot = $3',
      [req.user.id, data.date, data.slot]
    );

    if (dupRows.length > 0) {
      await client.query('ROLLBACK');
      const message = getSlotDuplicateMessage(data.slot);
      return res.status(409).json({ error: message, errors: { slot: message } });
    }

    const { rows } = await client.query(
      `
        INSERT INTO readings (user_id, reading_date, slot, value, notes)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, user_id, reading_date, slot, value, notes, created_at, updated_at
      `,
      [req.user.id, data.date, data.slot, data.value, data.notes]
    );

    await client.query('COMMIT');
    return res.status(201).json({ reading: serializeReading(rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      const message = getSlotDuplicateMessage(currentSlot);
      return res.status(409).json({ error: message, errors: { slot: message } });
    }
    return next(err);
  } finally {
    client.release();
  }
}

export async function updateReading(req, res, next) {
  const id = parseReadingId(req.params.id);
  if (!id) {
    return res.status(400).json({ error: 'Invalid reading ID.' });
  }

  const client = await pool.connect();
  let currentSlot = req.body?.slot;

  try {
    const { valid, errors, data } = validateReadingInput(req.body);
    if (!valid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ error: firstError, errors });
    }
    currentSlot = data.slot;

    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      'SELECT id, reading_date, slot FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (existingRows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Reading not found.' });
    }

    await client.query('SELECT pg_advisory_xact_lock($1, hashtext($2))', [
      req.user.id,
      data.date,
    ]);

    const { rows: countRows } = await client.query(
      `
        SELECT COUNT(*)::int AS count
        FROM readings
        WHERE user_id = $1 AND reading_date = $2 AND id <> $3
      `,
      [req.user.id, data.date, id]
    );

    if (countRows[0].count >= MAX_READINGS_PER_DAY) {
      await client.query('ROLLBACK');
      const message = 'You can add only 4 readings per day.';
      return res.status(400).json({ error: message, errors: { date: message } });
    }

    const { rows: dupRows } = await client.query(
      `
        SELECT 1
        FROM readings
        WHERE user_id = $1 AND reading_date = $2 AND slot = $3 AND id <> $4
      `,
      [req.user.id, data.date, data.slot, id]
    );

    if (dupRows.length > 0) {
      await client.query('ROLLBACK');
      const message = getSlotDuplicateMessage(data.slot);
      return res.status(409).json({ error: message, errors: { slot: message } });
    }

    const { rows } = await client.query(
      `
        UPDATE readings
        SET reading_date = $1, slot = $2, value = $3, notes = $4, updated_at = now()
        WHERE id = $5 AND user_id = $6
        RETURNING id, user_id, reading_date, slot, value, notes, created_at, updated_at
      `,
      [data.date, data.slot, data.value, data.notes, id, req.user.id]
    );

    await client.query('COMMIT');
    return res.json({ reading: serializeReading(rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23505') {
      const message = getSlotDuplicateMessage(currentSlot);
      return res.status(409).json({ error: message, errors: { slot: message } });
    }
    return next(err);
  } finally {
    client.release();
  }
}

export async function deleteReading(req, res, next) {
  try {
    const id = parseReadingId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const { rowCount } = await pool.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2',
      [id, req.user.id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}
