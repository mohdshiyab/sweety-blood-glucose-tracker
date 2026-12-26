export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)', shortLabel: 'Fasting', article: 'a' },
  { key: 'after_breakfast', label: 'After breakfast', shortLabel: 'Breakfast', article: 'an' },
  { key: 'after_lunch', label: 'After lunch', shortLabel: 'Lunch', article: 'an' },
  { key: 'after_dinner', label: 'After dinner', shortLabel: 'Dinner', article: 'an' },
];

export const SLOT_MAP = Object.fromEntries(SLOTS.map((slot) => [slot.key, slot]));

export function getSlotLabel(slotKey) {
  return SLOT_MAP[slotKey]?.label ?? slotKey;
}

export function getSlotShortLabel(slotKey) {
  return SLOT_MAP[slotKey]?.shortLabel ?? slotKey;
}

export function getSlotDuplicateMessage(slotKey) {
  const meta = SLOT_MAP[slotKey];
  if (!meta) return 'You already have a reading for this slot on this date.';
  return `You already have ${meta.article} ${meta.label} reading for this date.`;
}

/**
 * Informational glucose classification based on typical general reference targets:
 *  - Below 70 mg/dl: Low
 *  - Fasting (Morning): 70–130 mg/dl in range, >130 elevated/high
 *  - Post-meal (After breakfast/lunch/dinner): 70–180 mg/dl in range, >180 high
 * Always clearly labeled as informational only in the UI.
 */
export function classifyGlucose(value, slot) {
  const num = Number(value);
  if (num < 70) {
    return { status: 'low', label: 'Low' };
  }
  const upperBound = slot === 'morning_fasting' ? 130 : 180;
  if (num > upperBound) {
    return { status: 'high', label: 'High' };
  }
  return { status: 'in_range', label: 'In range' };
}
