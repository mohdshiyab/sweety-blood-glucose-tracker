process.env.NODE_ENV = 'test';

import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { closePool, pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrate.js';
import { addDays, getTodayDateString } from '../src/utils/dates.js';

async function registerUser(overrides = {}) {
  const payload = {
    name: 'Test Patient',
    email: `patient-${Math.random().toString(36).slice(2, 8)}@example.com`,
    password: 'Password123!',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  return { res, payload };
}

describe('Sweety API integration tests', () => {
  beforeAll(async () => {
    await runMigrations();
  });

  beforeEach(async () => {
    await pool.query('TRUNCATE TABLE readings, users RESTART IDENTITY CASCADE');
  });

  afterAll(async () => {
    await closePool();
  });

  describe('Auth & password security', () => {
    it('registers a user, hashes password with bcrypt, and logs in', async () => {
      const { res, payload } = await registerUser({
        name: 'Mohammad',
        email: 'mohammad@example.com',
        password: 'StrongPassword99!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeTruthy();
      expect(res.body.user.email).toBe('mohammad@example.com');
      expect(res.body.user).not.toHaveProperty('password_hash');

      // Verify stored hash is bcrypt and not plain text
      const { rows } = await pool.query('SELECT password_hash FROM users WHERE email = $1', [
        'mohammad@example.com',
      ]);
      expect(rows[0].password_hash).not.toBe(payload.password);
      expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);

      // Login succeeds
      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'MOHAMMAD@example.com',
        password: 'StrongPassword99!',
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTruthy();

      // Wrong password rejected
      const badLogin = await request(app).post('/api/auth/login').send({
        email: 'mohammad@example.com',
        password: 'wrong-password',
      });
      expect(badLogin.status).toBe(401);

      // /me returns current user
      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.name).toBe('Mohammad');
    });

    it('rejects duplicate email registration (case-insensitive)', async () => {
      await registerUser({ email: 'dup@example.com' });
      const { res } = await registerUser({ email: 'DUP@example.com' });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('An account with this email already exists.');
    });

    it('rejects unauthenticated access to protected endpoints', async () => {
      const r1 = await request(app).get('/api/readings');
      const r2 = await request(app).get('/api/reports');
      expect(r1.status).toBe(401);
      expect(r2.status).toBe(401);
    });
  });

  describe('Readings CRUD, validation, isolation & pagination', () => {
    it('enforces all required validation rules with clear error messages', async () => {
      const { res: authRes } = await registerUser();
      const token = authRes.body.token;
      const today = getTodayDateString();
      const tomorrow = addDays(today, 1);

      // Missing value
      const missing = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'morning_fasting', value: '' });
      expect(missing.status).toBe(400);
      expect(missing.body.error).toBe('Please enter a glucose value.');

      // Out-of-range & decimal values
      for (const badValue of [39, 601, 120.5, 'abc']) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot: 'morning_fasting', value: badValue });
        expect(res.status).toBe(400);
        expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
      }

      // Future date
      const future = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: tomorrow, slot: 'morning_fasting', value: 110 });
      expect(future.status).toBe(400);
      expect(future.body.error).toBe('Date cannot be in the future.');

      // Valid After lunch reading
      const ok = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'after_lunch', value: 145 });
      expect(ok.status).toBe(201);

      // Duplicate slot on same day
      const dup = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'after_lunch', value: 150 });
      expect(dup.status).toBe(409);
      expect(dup.body.error).toBe('You already have an After lunch reading for this date.');

      // Fill remaining 3 slots
      for (const [slot, value] of [
        ['morning_fasting', 98],
        ['after_breakfast', 132],
        ['after_dinner', 128],
      ]) {
        const r = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: today, slot, value });
        expect(r.status).toBe(201);
      }

      // 5th reading on the same day blocked
      const fifth = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'morning_fasting', value: 100 });
      expect(fifth.status).toBe(400);
      expect(fifth.body.error).toBe('You can add only 4 readings per day.');
    });

    it('supports updating and deleting readings while keeping users isolated', async () => {
      const { res: userA } = await registerUser({ email: 'a@example.com' });
      const { res: userB } = await registerUser({ email: 'b@example.com' });
      const today = getTodayDateString();

      const createRes = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ date: today, slot: 'morning_fasting', value: 102, notes: 'Before tea' });
      const readingId = createRes.body.reading.id;

      // User B cannot list, view, edit, or delete User A's reading
      const listB = await request(app)
        .get('/api/readings')
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(listB.body.readings).toHaveLength(0);

      const getB = await request(app)
        .get(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(getB.status).toBe(404);

      const editB = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.body.token}`)
        .send({ date: today, slot: 'morning_fasting', value: 120 });
      expect(editB.status).toBe(404);

      const delB = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userB.body.token}`);
      expect(delB.status).toBe(404);

      // User A updates own reading (same date & slot allowed)
      const editA = await request(app)
        .put(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userA.body.token}`)
        .send({ date: today, slot: 'morning_fasting', value: 108, notes: 'Updated' });
      expect(editA.status).toBe(200);
      expect(editA.body.reading.value).toBe(108);

      // User A deletes own reading
      const delA = await request(app)
        .delete(`/api/readings/${readingId}`)
        .set('Authorization', `Bearer ${userA.body.token}`);
      expect(delA.status).toBe(204);
    });

    it('paginates readings cleanly via ?page & ?limit', async () => {
      const { res: authRes } = await registerUser();
      const token = authRes.body.token;
      const base = '2026-10-10';

      for (let i = 0; i < 5; i += 1) {
        await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send({ date: addDays(base, i), slot: 'morning_fasting', value: 95 + i });
      }

      const page1 = await request(app)
        .get('/api/readings?page=1&limit=2')
        .set('Authorization', `Bearer ${token}`);
      expect(page1.status).toBe(200);
      expect(page1.body.readings).toHaveLength(2);
      expect(page1.body.meta).toEqual({
        page: 1,
        limit: 2,
        total: 5,
        totalPages: 3,
        hasNextPage: true,
        hasPrevPage: false,
      });

      const page3 = await request(app)
        .get('/api/readings?page=3&limit=2')
        .set('Authorization', `Bearer ${token}`);
      expect(page3.body.readings).toHaveLength(1);
      expect(page3.body.meta.hasNextPage).toBe(false);
      expect(page3.body.meta.hasPrevPage).toBe(true);
    });
  });

  describe('Reports calculation', () => {
    it('computes Daily, Month-to-date, and previous-month Monthly stats accurately', async () => {
      const { res: authRes } = await registerUser();
      const token = authRes.body.token;

      // Seed readings around assignment example date: 15 Oct 2026
      const entries = [
        // Previous month (Sep 2026)
        { date: '2026-09-01', slot: 'morning_fasting', value: 90 },
        { date: '2026-09-30', slot: 'after_dinner', value: 150 },
        // Outside previous month (Aug 2026) — must be excluded
        { date: '2026-08-31', slot: 'morning_fasting', value: 300 },
        // Month-to-date (1 Oct – 15 Oct 2026)
        { date: '2026-10-01', slot: 'morning_fasting', value: 100 },
        { date: '2026-10-15', slot: 'after_lunch', value: 170 },
        { date: '2026-10-15', slot: 'morning_fasting', value: 101 },
        // After selected date (16 Oct 2026) — must be excluded
        { date: '2026-10-16', slot: 'morning_fasting', value: 400 },
      ];

      for (const entry of entries) {
        const res = await request(app)
          .post('/api/readings')
          .set('Authorization', `Bearer ${token}`)
          .send(entry);
        expect(res.status).toBe(201);
      }

      const reportRes = await request(app)
        .get('/api/reports?date=2026-10-15')
        .set('Authorization', `Bearer ${token}`);
      expect(reportRes.status).toBe(200);

      const { daily, monthToDate, monthly } = reportRes.body;

      expect(daily.startDate).toBe('2026-10-15');
      expect(daily.endDate).toBe('2026-10-15');
      expect(daily.count).toBe(2);
      expect(daily.lowest).toBe(101);
      expect(daily.highest).toBe(170);
      expect(daily.average).toBe(135.5);
      // Ordered by canonical slot order
      expect(daily.readings.map((r) => r.slot)).toEqual(['morning_fasting', 'after_lunch']);

      expect(monthToDate.startDate).toBe('2026-10-01');
      expect(monthToDate.endDate).toBe('2026-10-15');
      expect(monthToDate.count).toBe(3);
      expect(monthToDate.lowest).toBe(100);
      expect(monthToDate.highest).toBe(170);
      expect(monthToDate.average).toBe(123.7); // (100 + 101 + 170) / 3 = 123.666...

      expect(monthly.startDate).toBe('2026-09-01');
      expect(monthly.endDate).toBe('2026-09-30');
      expect(monthly.count).toBe(2);
      expect(monthly.lowest).toBe(90);
      expect(monthly.highest).toBe(150);
      expect(monthly.average).toBe(120);
    });

    it('returns empty stats when no readings exist and handles January year wrap', async () => {
      const { res: authRes } = await registerUser();
      const token = authRes.body.token;

      const reportRes = await request(app)
        .get('/api/reports?date=2026-01-10')
        .set('Authorization', `Bearer ${token}`);
      expect(reportRes.status).toBe(200);
      expect(reportRes.body.daily).toMatchObject({
        startDate: '2026-01-10',
        endDate: '2026-01-10',
        count: 0,
        highest: null,
        lowest: null,
        average: null,
        readings: [],
      });
      expect(reportRes.body.monthToDate).toMatchObject({
        startDate: '2026-01-01',
        endDate: '2026-01-10',
        count: 0,
      });
      expect(reportRes.body.monthly).toMatchObject({
        startDate: '2025-12-01',
        endDate: '2025-12-31',
        count: 0,
      });
    });
  });
});
