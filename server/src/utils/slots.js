export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', article: 'a', order: 1 },
  { key: 'after_breakfast', label: 'After breakfast', article: 'an', order: 2 },
  { key: 'after_lunch', label: 'After lunch', article: 'an', order: 3 },
  { key: 'after_dinner', label: 'After dinner', article: 'an', order: 4 },
];

export const SLOT_MAP = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot]));

export const VALID_SLOT_KEYS = SLOTS.map((slot) => slot.key);

export const MAX_READINGS_PER_DAY = 4;

export function getSlotLabel(slotKey) {
  return SLOT_MAP[slotKey]?.label ?? slotKey;
}

export function getSlotDuplicateMessage(slotKey) {
  const meta = SLOT_MAP[slotKey];
  if (!meta) return 'You already have a reading for this slot on this date.';
  return `You already have ${meta.article} ${meta.label} reading for this date.`;
}

export function getSlotOrder(slotKey) {
  return SLOT_MAP[slotKey]?.order ?? 99;
}
