import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { config } from '../config.js';
import { validateLoginInput, validateRegisterInput } from '../utils/validation.js';

const SALT_ROUNDS = 10;

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function serializeUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export async function register(req, res, next) {
  try {
    const { valid, errors, data } = validateRegisterInput(req.body);
    if (!valid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ error: firstError, errors });
    }

    const existing = await pool.query(
      'SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)',
      [data.email]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      });
    }

    const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

    const { rows } = await pool.query(
      `
        INSERT INTO users (name, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, name, email, created_at
      `,
      [data.name, data.email, passwordHash]
    );

    const user = serializeUser(rows[0]);
    const token = signToken(user.id);

    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'An account with this email already exists.',
        errors: { email: 'An account with this email already exists.' },
      });
    }
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { valid, errors, data } = validateLoginInput(req.body);
    if (!valid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ error: firstError, errors });
    }

    const { rows } = await pool.query(
      'SELECT id, name, email, password_hash, created_at FROM users WHERE LOWER(email) = LOWER($1)',
      [data.email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(data.password, rows[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = serializeUser(rows[0]);
    const token = signToken(user.id);

    return res.json({ token, user });
  } catch (err) {
    return next(err);
  }
}

export async function me(req, res) {
  return res.json({ user: req.user });
}
