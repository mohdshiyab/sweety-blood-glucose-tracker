import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { formatDisplayDate, getLocalToday } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ReadingFormModal } from '../components/ReadingFormModal.jsx';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal.jsx';

export function ReadingsPage() {
  const today = getLocalToday();
  const [readings, setReadings] = useState([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [page, setPage] = useState(1);
  const [slotFilter, setSlotFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [modalInitialValues, setModalInitialValues] = useState(null);
  const [modalError, setModalError] = useState('');
  const [modalFieldErrors, setModalFieldErrors] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.readings.list({
        page,
        limit: 20,
        slot: slotFilter,
        startDate,
        endDate,
      });
      setReadings(data.readings);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message || 'Could not load readings.');
    } finally {
      setLoading(false);
    }
  }, [page, slotFilter, startDate, endDate]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  function openAddModal() {
    setEditingReading(null);
    setModalInitialValues({ date: today, slot: 'morning_fasting', value: '', notes: '' });
    setModalError('');
    setModalFieldErrors(null);
    setModalOpen(true);
  }

  function openEditModal(reading) {
    setEditingReading(reading);
    setModalInitialValues({
      date: reading.date,
      slot: reading.slot,
      value: reading.value,
      notes: reading.notes || '',
    });
    setModalError('');
    setModalFieldErrors(null);
    setModalOpen(true);
  }

  async function handleSaveReading(payload) {
    setModalError('');
    setModalFieldErrors(null);
    try {
      if (editingReading) {
        await api.readings.update(editingReading.id, payload);
      } else {
        await api.readings.create(payload);
      }
      setModalOpen(false);
      await loadReadings();
    } catch (err) {
      setModalError(err.message || 'Could not save reading.');
      setModalFieldErrors(err.errors || null);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.readings.remove(deleteTarget.id);
      setDeleteTarget(null);
      if (readings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadReadings();
      }
    } catch (err) {
      setError(err.message || 'Could not delete reading.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function clearFilters() {
    setSlotFilter('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  }

  const hasFilters = Boolean(slotFilter || startDate || endDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14211E] sm:text-3xl">Readings</h1>
          <p className="mt-1 text-sm text-[#556560]">
            Browse, filter, edit, or delete your full glucose history.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D625C] sm:self-auto cursor-pointer"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Log reading
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E8E4] bg-white p-4 sm:grid-cols-4 sm:items-end">
        <div>
          <label htmlFor="filter-slot" className="block text-xs font-medium text-[#556560]">
            Time slot
          </label>
          <div className="relative mt-1">
            <select
              id="filter-slot"
              value={slotFilter}
              onChange={(e) => {
                setSlotFilter(e.target.value);
                setPage(1);
              }}
              className="block h-[38px] w-full appearance-none rounded-lg border border-[#D5DBD4] bg-white px-3 pr-9 text-sm text-[#14211E]"
            >
              <option value="">All slots</option>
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
        </div>

        <div>
          <label htmlFor="filter-start" className="block text-xs font-medium text-[#556560]">
            From date
          </label>
          <input
            id="filter-start"
            type="date"
            max={endDate || today}
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 block w-full rounded-lg border border-[#D5DBD4] bg-white px-3 py-2 text-sm text-[#14211E]"
          />
        </div>

        <div>
          <label htmlFor="filter-end" className="block text-xs font-medium text-[#556560]">
            To date
          </label>
          <input
            id="filter-end"
            type="date"
            min={startDate || undefined}
            max={today}
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="mt-1 block w-full rounded-lg border border-[#D5DBD4] bg-white px-3 py-2 text-sm text-[#14211E]"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasFilters}
            onClick={clearFilters}
            className="w-full rounded-lg border border-[#E5E8E4] bg-white px-3 py-2 text-sm font-medium text-[#556560] transition-colors hover:bg-[#F1F3F0] disabled:opacity-45 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Readings table */}
      <div className="overflow-hidden rounded-2xl border border-[#E5E8E4] bg-white">
        {loading ? (
          <div className="space-y-3 p-5" role="status" aria-busy="true">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-lg bg-[#F1F3F0]" />
            ))}
          </div>
        ) : readings.length === 0 ? (
          <div className="px-5 py-14 text-center" role="status">
            <p className="text-sm font-semibold text-[#14211E]">No readings found</p>
            <p className="mt-1 text-xs text-[#556560]">
              {hasFilters
                ? 'Try clearing your filters to view more readings.'
                : 'Log your first blood glucose reading to start building your history.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#ECEFEC] bg-[#F9FAF8] text-xs font-semibold uppercase tracking-wide text-[#556560]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Time slot</th>
                  <th className="px-5 py-3">Value</th>
                  <th className="px-5 py-3">Range</th>
                  <th className="px-5 py-3">Notes</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {readings.map((reading) => (
                  <tr key={reading.id} className="transition-colors hover:bg-[#FAFBF9]">
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-[#14211E] tabular-nums">
                      {formatDisplayDate(reading.date)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[#14211E]">
                      {reading.slotLabel}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-[#14211E] tabular-nums">
                      {reading.value}{' '}
                      <span className="font-normal text-[#556560]">mg/dl</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge value={reading.value} slot={reading.slot} />
                    </td>
                    <td className="max-w-[220px] truncate px-5 py-3.5 text-[#556560]">
                      {reading.notes || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(reading)}
                          aria-label={`Edit reading on ${reading.date}`}
                          className="rounded-lg p-1.5 text-[#556560] hover:bg-[#F1F3F0] hover:text-[#14211E] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(reading)}
                          aria-label={`Delete reading on ${reading.date}`}
                          className="rounded-lg p-1.5 text-[#556560] hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination bar */}
        {meta.total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-[#ECEFEC] px-5 py-3.5 text-xs text-[#556560] sm:flex-row">
            <p className="tabular-nums">
              Showing{' '}
              <span className="font-semibold text-[#14211E]">
                {(meta.page - 1) * meta.limit + 1}
              </span>
              –
              <span className="font-semibold text-[#14211E]">
                {Math.min(meta.page * meta.limit, meta.total)}
              </span>{' '}
              of <span className="font-semibold text-[#14211E]">{meta.total}</span> readings
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!meta.hasPrevPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E8E4] bg-white px-3 py-1.5 text-xs font-medium text-[#14211E] hover:bg-[#F1F3F0] disabled:opacity-45 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <span className="px-1 font-medium tabular-nums">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={!meta.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E5E8E4] bg-white px-3 py-1.5 text-xs font-medium text-[#14211E] hover:bg-[#F1F3F0] disabled:opacity-45 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ReadingFormModal
        isOpen={modalOpen}
        initialValues={modalInitialValues}
        isEditing={Boolean(editingReading)}
        onSubmit={handleSaveReading}
        onClose={() => setModalOpen(false)}
        serverError={modalError}
        serverFieldErrors={modalFieldErrors}
      />

      <ConfirmDeleteModal
        reading={deleteTarget}
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
        deleting={deleting}
      />
    </div>
  );
}
