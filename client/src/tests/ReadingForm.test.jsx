import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReadingForm } from '../components/ReadingFormModal.jsx';
import { getLocalToday } from '../utils/dates.js';

function getTomorrow() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

describe('ReadingForm', () => {
  it('shows a clear error when glucose value is empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects values outside 40–600 mg/dl and non-integer decimals', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    const input = screen.getByLabelText(/glucose value/i);
    const submitBtn = screen.getByRole('button', { name: /save reading/i });

    for (const invalid of ['39', '601', '120.5', 'abc']) {
      await user.clear(input);
      await user.type(input, invalid);
      await user.click(submitBtn);

      expect(screen.getByRole('alert')).toHaveTextContent('Value must be between 40 and 600 mg/dl.');
      expect(onSubmit).not.toHaveBeenCalled();
    }
  });

  it('rejects future dates', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<ReadingForm onSubmit={onSubmit} />);
    const dateInput = screen.getByLabelText(/^date$/i);
    const valueInput = screen.getByLabelText(/glucose value/i);

    await user.clear(dateInput);
    await user.type(dateInput, getTomorrow());
    await user.type(valueInput, '118');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    expect(screen.getByRole('alert')).toHaveTextContent('Date cannot be in the future.');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits valid reading data as a whole number', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const today = getLocalToday();

    render(<ReadingForm onSubmit={onSubmit} />);
    await user.selectOptions(screen.getByLabelText(/time slot/i), 'after_lunch');
    await user.type(screen.getByLabelText(/glucose value/i), '148');
    await user.type(screen.getByLabelText(/notes/i), 'Dal and rice');
    await user.click(screen.getByRole('button', { name: /save reading/i }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        date: today,
        slot: 'after_lunch',
        value: 148,
        notes: 'Dal and rice',
      });
    });
  });

  it('displays server-side duplicate slot error inline and supports editing mode', () => {
    render(
      <ReadingForm
        isEditing
        initialValues={{ date: '2026-10-15', slot: 'after_lunch', value: 155, notes: 'Lunch' }}
        onSubmit={vi.fn()}
        serverError="You already have an After lunch reading for this date."
        serverFieldErrors={{ slot: 'You already have an After lunch reading for this date.' }}
      />
    );

    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'You already have an After lunch reading for this date.'
    );
    expect(screen.getByLabelText(/glucose value/i)).toHaveValue('155');
  });
});
