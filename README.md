# Sweety — Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking app built for patients to log up to **4 readings per day** (Morning fasting, After breakfast, After lunch, After dinner) and inspect **Daily**, **Month-to-date**, and **Monthly (previous month)** reports.

Built with **Node.js, Express, PostgreSQL, and React (Vite + Tailwind CSS)**.

---

## Features Implemented

### Required
- **Authentication & Privacy**
  - Register with name, email, and password; log in with email and password.
  - Passwords hashed with `bcrypt` (cost factor 10); never stored in plain text.
  - JWT-protected endpoints (`Authorization: Bearer <token>`).
  - Every readings and reports query is scoped to the authenticated `user_id`. Users can only view, edit, and delete their own readings.
- **Readings CRUD**
  - Add, view, edit, and delete glucose readings (`date`, `slot`, `value` in mg/dl, optional `notes`).
  - Slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
  - Clear inline validation messages on both client and server:
    - Missing value: `"Please enter a glucose value."`
    - Not a whole number between 40 and 600: `"Value must be between 40 and 600 mg/dl."`
    - Duplicate slot on same day: `"You already have an After lunch reading for this date."`
    - Maximum 4 readings per day: `"You can add only 4 readings per day."`
    - Future date: `"Date cannot be in the future."`
  - Enforced at the database level (`CHECK` constraints + `UNIQUE (user_id, reading_date, slot)`) and serialized with a PostgreSQL advisory transaction lock to prevent race conditions.
- **Reports**
  - Highest, lowest, average (rounded to 1 decimal place), and reading count for:
    - **Daily** — selected date (also lists each reading with its time slot)
    - **Month-to-date** — 1st of selected month through the selected date
    - **Monthly** — full previous calendar month (handles leap years and Jan → Dec wrap)
  - Friendly empty states when a period has no readings.

### Bonus Tasks Implemented
- **Pagination** on `GET /api/readings?page=1&limit=20` (with optional `slot`, `startDate`, `endDate`, and `date` filters plus pagination metadata).
- **Interactive Charts** with **Recharts** showing glucose readings over Month-to-date or Previous month, with reference lines and slot-aware tooltips.
- **Frontend Tests** using **Vitest + React Testing Library** (`client/src/tests/ReadingForm.test.jsx`).
- **Docker Configuration** (`docker-compose.yml`, `server/Dockerfile`, `client/Dockerfile`, `client/nginx.conf`).

---

## Project Structure

```text
sweety/
├── .env.example              # Template for all environment variables
├── docker-compose.yml        # PostgreSQL + API + Nginx client stack
├── package.json              # Convenience workspace scripts
├── server/
│   ├── Dockerfile
│   ├── src/
│   │   ├── app.js            # Express app setup
│   │   ├── server.js         # Entry point & graceful shutdown
│   │   ├── config.js         # Environment variable loader
│   │   ├── db/
│   │   │   ├── pool.js       # pg Pool (preserves DATE as YYYY-MM-DD)
│   │   │   ├── migrate.js    # Idempotent SQL migration runner
│   │   │   ├── seed.js       # Demo users & sample readings
│   │   │   └── migrations/001_init.sql
│   │   ├── controllers/      # auth, readings, reports
│   │   ├── middleware/       # JWT auth guard & error handler
│   │   ├── routes/           # Express route modules
│   │   └── utils/            # date range, slot labels, validation
│   └── tests/api.test.js     # Supertest + Vitest integration tests
└── client/
    ├── Dockerfile
    ├── nginx.conf
    └── src/
        ├── api/client.js     # Fetch wrapper with Bearer token
        ├── context/AuthContext.jsx
        ├── components/       # AppShell, ReadingFormModal, ReportCard, GlucoseChart, etc.
        ├── pages/            # Login, Register, Dashboard, Readings, Reports
        ├── utils/            # Date formatting & slot helpers
        └── tests/ReadingForm.test.jsx
```

---

## Prerequisites

- **Node.js** 20+ (tested on Node 26)
- **npm** 10+
- **PostgreSQL** 15+ (tested on PostgreSQL 18.6)
- *(Optional)* Docker & Docker Compose

---

## Local Setup

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd sweety

cd server && npm install
cd ../client && npm install
cd ..
```

### 2. Configure environment variables

Copy `.env.example` to `server/.env` and update values for your machine:

```bash
cp .env.example server/.env
```

Required variables in `server/.env`:
- `PORT` (default `5000`)
- `DATABASE_URL` (e.g. `postgresql://postgres:postgres@localhost:5432/sweety`)
- `TEST_DATABASE_URL` (e.g. `postgresql://postgres:postgres@localhost:5432/sweety_test`)
- `JWT_SECRET` (any long random string in production)
- `CLIENT_URL` (default `http://localhost:5173`)
- `APP_TIMEZONE` (default `Asia/Kolkata`)

For the frontend, Vite proxies `/api` to `http://localhost:5000` during local development, so no extra `client/.env` is needed unless your API runs on a different host (`VITE_API_URL`).

### 3. Create the PostgreSQL databases

```bash
psql -U postgres -c "CREATE DATABASE sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test;"
```

### 4. Run migrations and seed demo data

```bash
npm run db:migrate
npm run db:seed
```

The seed script is idempotent and creates two accounts:

| User | Email | Password | Notes |
|---|---|---|---|
| Aarav Mehta (primary demo) | `demo@sweety.health` | `Password123!` | Full previous month + month-to-date readings; 2 slots left open today for testing |
| Priya Nair (isolation test) | `priya@sweety.health` | `Password123!` | 3 private readings to confirm account isolation |

---

## Running the App

Start the API and React client in two separate terminals:

```bash
# Terminal 1 – Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 – Frontend Client (http://localhost:5173)
npm run dev:client
```

Open **http://localhost:5173** and click **"Fill credentials"** on the login page to try the demo account immediately.

### Running with Docker

```bash
docker compose up --build
```

Then optionally seed the containerized database:

```bash
docker compose exec server node src/db/seed.js
```

> Note: Docker is not installed on the development machine used to build this repo, so `docker-compose.yml` and the Dockerfiles were written following standard multi-stage Node/Nginx practices and should be verified on a Docker-enabled host before production use.

---

## Running Tests

```bash
# Backend integration tests (runs against TEST_DATABASE_URL / PostgreSQL)
npm run test:server

# Frontend React Testing Library tests
npm run test:client

# Run both suites
npm test
```

### What is tested
- **Backend (`server/tests/api.test.js`)**
  - Registration, bcrypt password hashing verification (not plain text), case-insensitive login, duplicate email rejection (`409`), `/api/auth/me`, unauthenticated `401` guards.
  - All 5 validation rules and exact error messages (missing value, out-of-range/decimal values, future date, duplicate slot, max 4 readings/day).
  - Update/delete lifecycle and strict cross-user data isolation (`404` on another user's reading ID).
  - Pagination via `?page=&limit=`.
  - Report range accuracy (`2026-10-15` example + January → December year wrap), 1-decimal rounding, slot ordering, and empty states.
- **Frontend (`client/src/tests/ReadingForm.test.jsx`)**
  - Empty value error, out-of-range & decimal rejection, future date rejection, valid submission payload, edit mode prefill, and inline server error display.

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Server & database health check |
| `POST` | `/api/auth/register` | No | Create account, returns `{ token, user }` |
| `POST` | `/api/auth/login` | No | Authenticate, returns `{ token, user }` |
| `GET` | `/api/auth/me` | Yes | Return authenticated user |
| `GET` | `/api/readings?page=1&limit=20&slot=&startDate=&endDate=` | Yes | Paginated list of the user's readings |
| `POST` | `/api/readings` | Yes | Create a reading (validated) |
| `GET` | `/api/readings/:id` | Yes | Fetch one reading owned by the user |
| `PUT` | `/api/readings/:id` | Yes | Update a reading (validated) |
| `DELETE` | `/api/readings/:id` | Yes | Delete a reading |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Yes | Returns `daily`, `monthToDate`, and `monthly` summaries |

---

## Notes

### Assumptions & Design Decisions
1. **Timezone handling for "future date" checks**: `DATE` columns are returned directly as `'YYYY-MM-DD'` strings (overriding `pg` OID `1082` parser) so timezone offsets never shift readings by ±1 day. Server-side validation compares submitted dates against today in `APP_TIMEZONE` (defaults to `Asia/Kolkata`).
2. **Precedence between "max 4 readings" and "duplicate slot"**: Because there are exactly 4 unique slots, if a day already has all 4 readings filled, attempting to add another returns `"You can add only 4 readings per day."` If 1–3 readings exist and the chosen slot is already taken, the API returns `"You already have <a/an> <slot> reading for this date."`
3. **Editing an existing reading**: Validation excludes the reading's own `id` when checking the daily cap and duplicate slot constraint so users can freely edit a reading's value or notes.
4. **Informational reference ranges**: Status badges (`Low` < 70, `In range` 70–130 fasting / 70–180 post-meal, `High` above) are displayed strictly for visual orientation alongside a footer disclaimer reminding patients to follow their doctor's guidance.
5. **JWT storage**: Tokens are stored in `localStorage` for simplicity in a standalone SPA assignment. For a production healthcare app, I would migrate to `HttpOnly`, `SameSite=Lax`, `Secure` cookies with refresh tokens.
6. **Whole numbers only**: Decimals (like `120.5`) are rejected with `"Value must be between 40 and 600 mg/dl."` using an explicit integer regex before numeric conversion.

### What I Would Improve With More Time
- Move auth tokens to `HttpOnly` cookies with refresh-token rotation and rate limiting (`express-rate-limit`) on auth routes.
- Add **CSV / PDF report export** so patients can easily share monthly summaries with their doctor.
- Add a **Doctor role** with explicit patient consent/assignment links and read-only report views.
- Add **Redis caching** for `/api/reports` invalidated on reading create/update/delete.
- Add a **BullMQ daily reminder job** that notifies patients who have logged fewer than 4 readings before evening.
- Add end-to-end Playwright tests covering full auth → log → edit → delete → report flows across viewports.
