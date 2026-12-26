import pg from 'pg';
import { config } from '../config.js';

const { Pool, types } = pg;

// Return PostgreSQL DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
// so JS Date timezone conversion never shifts a reading by +/- 1 day.
types.setTypeParser(1082, (val) => val);

export const pool = new Pool({
  connectionString: config.databaseUrl,
});

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

export async function closePool() {
  await pool.end();
}
