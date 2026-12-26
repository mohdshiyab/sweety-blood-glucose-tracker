import { VALID_SLOT_KEYS } from './slots.js';
import { getTodayDateString, isValidDateString } from './dates.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput({ name, email, password } = {}) {
  const errors = {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!cleanName) {
    errors.name = 'Please enter your name.';
  } else if (cleanName.length > 120) {
    errors.name = 'Name must be 120 characters or fewer.';
  }

  if (!cleanEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!EMAIL_REGEX.test(cleanEmail)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!rawPassword) {
    errors.password = 'Please enter a password.';
  } else if (rawPassword.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { name: cleanName, email: cleanEmail, password: rawPassword },
  };
}

export function validateLoginInput({ email, password } = {}) {
  const errors = {};
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!cleanEmail) {
    errors.email = 'Please enter your email address.';
  }
  if (!rawPassword) {
    errors.password = 'Please enter your password.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { email: cleanEmail, password: rawPassword },
  };
}

export function validateReadingInput({ date, slot, value, notes } = {}) {
  const errors = {};

  // Date validation
  if (!date || typeof date !== 'string' || !date.trim()) {
    errors.date = 'Please select a date.';
  } else if (!isValidDateString(date.trim())) {
    errors.date = 'Please enter a valid date (YYYY-MM-DD).';
  } else if (date.trim() > getTodayDateString()) {
    errors.date = 'Date cannot be in the future.';
  }

  // Slot validation
  if (!slot || typeof slot !== 'string') {
    errors.slot = 'Please select a time slot.';
  } else if (!VALID_SLOT_KEYS.includes(slot)) {
    errors.slot = 'Please select a valid time slot.';
  }

  // Glucose value validation
  const isMissingValue =
    value === undefined ||
    value === null ||
    (typeof value === 'string' && value.trim() === '');

  let parsedValue = null;
  if (isMissingValue) {
    errors.value = 'Please enter a glucose value.';
  } else {
    const strVal = String(value).trim();
    const isWholeNumber = /^-?\d+$/.test(strVal);
    const numVal = Number(strVal);

    if (!isWholeNumber || !Number.isInteger(numVal) || numVal < 40 || numVal > 600) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    } else {
      parsedValue = numVal;
    }
  }

  // Optional notes
  let cleanNotes = null;
  if (notes !== undefined && notes !== null && String(notes).trim() !== '') {
    cleanNotes = String(notes).trim();
    if (cleanNotes.length > 250) {
      errors.notes = 'Notes must be 250 characters or fewer.';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      date: typeof date === 'string' ? date.trim() : '',
      slot,
      value: parsedValue,
      notes: cleanNotes,
    },
  };
}
