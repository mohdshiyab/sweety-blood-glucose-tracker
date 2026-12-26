import bcrypt from 'bcrypt';
import { pool, closePool } from './pool.js';
import { runMigrations } from './migrate.js';
import { addDays, getReportRanges, getTodayDateString } from '../utils/dates.js';

const DEMO_USERS = [
  {
    name: 'Aarav Mehta',
    email: 'demo@sweety.health',
    password: 'Password123!',
  },
  {
    name: 'Priya Nair',
    email: 'priya@sweety.health',
    password: 'Password123!',
  },
];

// Deterministic pseudo-random helper so seeded data is reproducible and realistic
function pseudoRandom(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

function generateSampleValue(slot, dayIndex, offset = 0) {
  const r = pseudoRandom(dayIndex * 17 + slot.length * 13 + offset);
  const ranges = {
    morning_fasting: [84, 118],
    after_breakfast: [122, 168],
    after_lunch: [128, 188],
    after_dinner: [115, 162],
  };
  const [min, max] = ranges[slot];
  let value = Math.round(min + r * (max - min));

  // Add occasional realistic high/low dips so reports & charts show meaningful spread
  if (slot === 'after_lunch' && dayIndex % 9 === 0) value = Math.min(238, value + 42);
  if (slot === 'morning_fasting' && dayIndex % 13 === 0) value = 66;
  return value;
}

const SAMPLE_NOTES = {
  morning_fasting: ['Fasted 10 hrs', 'After morning walk', null, null],
  after_breakfast: ['Idli & sambar', 'Oats with berries', 'Whole wheat toast', null],
  after_lunch: ['Dal, rice & sabzi', 'Office lunch', 'Skipped evening snack', null],
  after_dinner: ['Light soup & roti', 'Late dinner', null, null],
};

async function upsertUser(client, { name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const { rows } = await client.query(
    `
      INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      ON CONFLICT (LOWER(email))
      DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name, email
    `,
    [name, email.toLowerCase(), passwordHash]
  );
  return rows[0];
}

async function seedReadingsForDemoUser(client, userId, today) {
  const { monthly, monthToDate } = getReportRanges(today);
  const slots = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];

  // Full previous month + month-to-date up to yesterday
  let cursor = monthly.startDate;
  let dayIdx = 0;
  let inserted = 0;

  while (cursor < today) {
    // Skip a couple of realistic slots so daily averages vary naturally
    const daySlots =
      dayIdx % 7 === 0 ? slots.slice(0, 3) : dayIdx % 11 === 0 ? [slots[0], slots[2]] : slots;

    for (const slot of daySlots) {
      const value = generateSampleValue(slot, dayIdx, Number(userId));
      const notesList = SAMPLE_NOTES[slot];
      const note = notesList[dayIdx % notesList.length];

      const result = await client.query(
        `
          INSERT INTO readings (user_id, reading_date, slot, value, notes)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (user_id, reading_date, slot) DO NOTHING
        `,
        [userId, cursor, slot, value, note]
      );
      inserted += result.rowCount;
    }

    cursor = addDays(cursor, 1);
    dayIdx += 1;
  }

  // Leave 2 slots open for today so evaluators can immediately test adding readings
  const todayReadings = [
    { slot: 'morning_fasting', value: 96, notes: 'Fasted 9 hours, slept well' },
    { slot: 'after_breakfast', value: 142, notes: 'Poha and green tea' },
  ];

  for (const r of todayReadings) {
    const result = await client.query(
      `
        INSERT INTO readings (user_id, reading_date, slot, value, notes)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (user_id, reading_date, slot) DO NOTHING
      `,
      [userId, today, r.slot, r.value, r.notes]
    );
    inserted += result.rowCount;
  }

  return { inserted, mtdStart: monthToDate.startDate, prevStart: monthly.startDate };
}

async function seedReadingsForSecondUser(client, userId, today) {
  let inserted = 0;
  const rows = [
    { date: addDays(today, -2), slot: 'morning_fasting', value: 112, notes: 'Priya private log' },
    { date: addDays(today, -1), slot: 'after_lunch', value: 155, notes: 'Priya private log' },
    { date: today, slot: 'morning_fasting', value: 108, notes: 'Morning check' },
  ];

  for (const r of rows) {
    const result = await client.query(
      `
        INSERT INTO readings (user_id, reading_date, slot, value, notes)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (user_id, reading_date, slot) DO NOTHING
      `,
      [userId, r.date, r.slot, r.value, r.notes]
    );
    inserted += result.rowCount;
  }
  return inserted;
}

async function seed() {
  await runMigrations();
  const today = getTodayDateString();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const demoUser = await upsertUser(client, DEMO_USERS[0]);
    const secondUser = await upsertUser(client, DEMO_USERS[1]);

    const demoStats = await seedReadingsForDemoUser(client, demoUser.id, today);
    const secondInserted = await seedReadingsForSecondUser(client, secondUser.id, today);

    await client.query('COMMIT');

    console.log('Seed completed successfully.');
    console.log(`  Primary demo user : ${demoUser.email} / ${DEMO_USERS[0].password}`);
    console.log(`  Readings inserted : ${demoStats.inserted} (spanning ${demoStats.prevStart} to ${today})`);
    console.log(`  Second user       : ${secondUser.email} / ${DEMO_USERS[1].password} (${secondInserted} readings inserted)`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await closePool();
  }
}

seed();
