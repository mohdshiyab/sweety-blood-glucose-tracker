import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, X } from 'lucide-react';
import { SLOTS } from '../utils/slots.js';
import { getLocalToday } from '../utils/dates.js';

export function validateReadingForm({ date, slot, value }) {
  const errors = {};
  const today = getLocalToday();

  if (!date || !date.trim()) {
    errors.date = 'Please select a date.';
  } else if (date > today) {
    errors.date = 'Date cannot be in the future.';
  }

  if (!slot) {
    errors.slot = 'Please select a time slot.';
  }

  const trimmedValue = String(value ?? '').trim();
  if (trimmedValue === '') {
    errors.value = 'Please enter a glucose value.';
  } else {
    const isWholeNumber = /^-?\d+$/.test(trimmedValue);
    const numValue = Number(trimmedValue);
    if (!isWholeNumber || !Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
      errors.value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}

export function ReadingForm({
  initialValues,
  isEditing = false,
  onSubmit,
  onCancel,
  serverError = '',
  serverFieldErrors = null,
}) {
  const today = getLocalToday();
  const [date, setDate] = useState(initialValues?.date || today);
  const [slot, setSlot] = useState(initialValues?.slot || 'morning_fasting');
  const [value, setValue] = useState(
    initialValues?.value !== undefined && initialValues?.value !== null
      ? String(initialValues.value)
      : ''
  );
  const [notes, setNotes] = useState(initialValues?.notes || '');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setDate(initialValues?.date || getLocalToday());
    setSlot(initialValues?.slot || 'morning_fasting');
    setValue(
      initialValues?.value !== undefined && initialValues?.value !== null
        ? String(initialValues.value)
        : ''
    );
    setNotes(initialValues?.notes || '');
    setErrors({});
  }, [initialValues]);

  const combinedErrors = { ...(serverFieldErrors || {}), ...errors };
  const generalError =
    serverError && !Object.values(combinedErrors).includes(serverError) ? serverError : '';

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validateReadingForm({ date, slot, value });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit({
        date,
        slot,
        value: Number(String(value).trim()),
        notes: notes.trim(),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {generalError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{generalError}</span>
        </div>
      )}

      <div>
        <label htmlFor="reading-date" className="block text-sm font-medium text-[#14211E]">
          Date
        </label>
        <input
          id="reading-date"
          name="date"
          type="date"
          max={today}
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            clearFieldError('date');
          }}
          aria-invalid={Boolean(combinedErrors.date)}
          aria-describedby={combinedErrors.date ? 'reading-date-error' : undefined}
          className={`mt-1.5 block w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#14211E] shadow-xs transition-colors ${
            combinedErrors.date
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-[#D5DBD4] focus:border-[#0F766E]'
          }`}
        />
        {combinedErrors.date && (
          <p id="reading-date-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
            {combinedErrors.date}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reading-slot" className="block text-sm font-medium text-[#14211E]">
          Time slot
        </label>
        <div className="relative mt-1.5">
          <select
            id="reading-slot"
            name="slot"
            value={slot}
            onChange={(e) => {
              setSlot(e.target.value);
              clearFieldError('slot');
            }}
            aria-invalid={Boolean(combinedErrors.slot)}
            aria-describedby={combinedErrors.slot ? 'reading-slot-error' : undefined}
            className={`block h-[38px] w-full appearance-none rounded-lg border bg-white px-3 pr-9 text-sm text-[#14211E] shadow-xs transition-colors ${
              combinedErrors.slot
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-[#D5DBD4] focus:border-[#0F766E]'
            }`}
          >
            {SLOTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute inset-y-0 right-3 my-auto h-4 w-4 text-[#556560]"
            aria-hidden="true"
          />
        </div>
        {combinedErrors.slot && (
          <p id="reading-slot-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
            {combinedErrors.slot}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reading-value" className="block text-sm font-medium text-[#14211E]">
          Glucose value (mg/dl)
        </label>
        <div className="relative mt-1.5">
          <input
            id="reading-value"
            name="value"
            type="text"
            inputMode="numeric"
            placeholder="e.g. 112"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              clearFieldError('value');
            }}
            aria-invalid={Boolean(combinedErrors.value)}
            aria-describedby={
              combinedErrors.value ? 'reading-value-error' : 'reading-value-hint'
            }
            className={`block w-full rounded-lg border bg-white px-3 py-2 pr-16 text-sm text-[#14211E] tabular-nums shadow-xs transition-colors ${
              combinedErrors.value
                ? 'border-rose-400 focus:border-rose-500'
                : 'border-[#D5DBD4] focus:border-[#0F766E]'
            }`}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-[#556560]">
            mg/dl
          </span>
        </div>
        {combinedErrors.value ? (
          <p id="reading-value-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
            {combinedErrors.value}
          </p>
        ) : (
          <p id="reading-value-hint" className="mt-1.5 text-xs text-[#556560]">
            Whole number between 40 and 600 mg/dl.
          </p>
        )}
      </div>

      <div>
        <label htmlFor="reading-notes" className="block text-sm font-medium text-[#14211E]">
          Notes <span className="font-normal text-[#556560]">(optional)</span>
        </label>
        <input
          id="reading-notes"
          name="notes"
          type="text"
          maxLength={250}
          placeholder="Meal, walk, medication note..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="mt-1.5 block w-full rounded-lg border border-[#D5DBD4] bg-white px-3 py-2 text-sm text-[#14211E] shadow-xs transition-colors focus:border-[#0F766E]"
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#E5E8E4] bg-white px-4 py-2 text-sm font-medium text-[#556560] transition-colors hover:bg-[#F1F3F0] hover:text-[#14211E] cursor-pointer"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D625C] disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Saving...' : isEditing ? 'Save changes' : 'Save reading'}
        </button>
      </div>
    </form>
  );
}

export function ReadingFormModal({
  isOpen,
  initialValues,
  isEditing = false,
  onSubmit,
  onClose,
  serverError = '',
  serverFieldErrors = null,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14211E]/35 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E5E8E4] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="reading-modal-title" className="text-lg font-bold text-[#14211E]">
              {isEditing ? 'Edit reading' : 'Log glucose reading'}
            </h2>
            <p className="mt-0.5 text-xs text-[#556560]">
              {isEditing
                ? 'Update the date, slot, or value for this entry.'
                : 'Up to 4 readings per day, one per time slot.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-[#556560] transition-colors hover:bg-[#F1F3F0] hover:text-[#14211E] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ReadingForm
          initialValues={initialValues}
          isEditing={isEditing}
          onSubmit={onSubmit}
          onCancel={onClose}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
        />
      </div>
    </div>
  );
}
