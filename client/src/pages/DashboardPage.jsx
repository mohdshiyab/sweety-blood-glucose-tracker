import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDisplayDate, getLocalToday } from '../utils/dates.js';
import { SLOTS } from '../utils/slots.js';
import { ReportCard } from '../components/ReportCard.jsx';
import { GlucoseChart } from '../components/GlucoseChart.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ReadingFormModal } from '../components/ReadingFormModal.jsx';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal.jsx';

export function DashboardPage() {
  const { user } = useAuth();
  const today = getLocalToday();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [modalInitialValues, setModalInitialValues] = useState(null);
  const [modalError, setModalError] = useState('');
  const [modalFieldErrors, setModalFieldErrors] = useState(null);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadReports = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.reports.get(date);
      setReports(data);
    } catch (err) {
      setError(err.message || 'Could not load your glucose summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  const dailyReadings = reports?.daily?.readings || [];
  const readingsBySlot = Object.fromEntries(dailyReadings.map((r) => [r.slot, r]));
  const firstName = (user?.name || '').split(' ')[0] || 'there';

  function openAddModal(slot = 'morning_fasting') {
    setEditingReading(null);
    setModalInitialValues({ date: selectedDate, slot, value: '', notes: '' });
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
      await loadReports(selectedDate);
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
      await loadReports(selectedDate);
    } catch (err) {
      setError(err.message || 'Could not delete reading.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const nextOpenSlot =
    SLOTS.find((s) => !readingsBySlot[s.key])?.key || 'morning_fasting';

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14211E] sm:text-3xl">
            Good to see you, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#556560]">
            Showing summary for{' '}
            <span className="font-medium text-[#14211E]">
              {formatDisplayDate(selectedDate, { includeWeekday: true })}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="sr-only" htmlFor="dashboard-date">
            Selected date
          </label>
          <input
            id="dashboard-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="rounded-lg border border-[#D5DBD4] bg-white px-3 py-2 text-sm font-medium text-[#14211E] shadow-xs"
          />
          <button
            type="button"
            onClick={() => openAddModal(nextOpenSlot)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0D625C] cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Log reading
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

      {/* 4-slot daily strip */}
      <section className="rounded-2xl border border-[#E5E8E4] bg-white p-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-[#14211E]">Daily slot checklist</h2>
          <p className="text-xs font-medium text-[#556560] tabular-nums">
            {dailyReadings.length} of 4 readings logged
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SLOTS.map((slot) => {
            const entry = readingsBySlot[slot.key];
            if (entry) {
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => openEditModal(entry)}
                  className="group flex flex-col justify-between rounded-xl border border-[#D5E6E3] bg-[#F7FBFA] p-4 text-left transition-colors hover:border-[#0F766E]/50 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#556560]">{slot.label}</span>
                    <StatusBadge value={entry.value} slot={entry.slot} />
                  </div>
                  <div className="mt-3 flex items-baseline justify-between">
                    <p className="font-display text-2xl font-bold text-[#14211E] tabular-nums">
                      {entry.value}{' '}
                      <span className="font-sans text-xs font-medium text-[#556560]">mg/dl</span>
                    </p>
                    <Pencil
                      className="h-3.5 w-3.5 text-[#556560] opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            }

            return (
              <button
                key={slot.key}
                type="button"
                onClick={() => openAddModal(slot.key)}
                className="flex flex-col justify-between rounded-xl border border-dashed border-[#CBD3CA] bg-[#FAFBFA] p-4 text-left transition-colors hover:border-[#0F766E] hover:bg-[#F2F8F6] cursor-pointer"
              >
                <span className="text-xs font-medium text-[#556560]">{slot.label}</span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F766E]">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add reading
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Report summary cards */}
      {loading && !reports ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3" role="status" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl border border-[#E5E8E4] bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <ReportCard title="Daily" report={reports?.daily} accent />
          <ReportCard title="Month-to-date" report={reports?.monthToDate} />
          <ReportCard title="Previous month" report={reports?.monthly} />
        </div>
      )}

      {/* Interactive Recharts trend chart */}
      {reports && <GlucoseChart monthToDate={reports.monthToDate} monthly={reports.monthly} />}

      {/* Readings list for selected date */}
      <section className="rounded-2xl border border-[#E5E8E4] bg-white">
        <div className="flex items-center justify-between border-b border-[#ECEFEC] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[#14211E]">
              Readings on {formatDisplayDate(selectedDate)}
            </h2>
            <p className="mt-0.5 text-xs text-[#556560]">Edit or remove entries for this day.</p>
          </div>
          <Link
            to="/readings"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F766E] hover:text-[#0D625C]"
          >
            View all
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {dailyReadings.length === 0 ? (
          <div className="px-5 py-10 text-center" role="status">
            <p className="text-sm font-medium text-[#14211E]">
              No readings recorded for {formatDisplayDate(selectedDate)}.
            </p>
            <p className="mt-1 text-xs text-[#556560]">
              Click &ldquo;Log reading&rdquo; or pick an empty slot above to add your first entry.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#ECEFEC]">
            {dailyReadings.map((reading) => (
              <li
                key={reading.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-semibold text-[#14211E]">{reading.slotLabel}</span>
                    <StatusBadge value={reading.value} slot={reading.slot} />
                  </div>
                  {reading.notes && (
                    <p className="mt-1 truncate text-xs text-[#556560]">{reading.notes}</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <span className="font-display text-xl font-bold text-[#14211E] tabular-nums">
                    {reading.value}{' '}
                    <span className="font-sans text-xs font-normal text-[#556560]">mg/dl</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(reading)}
                      aria-label={`Edit ${reading.slotLabel} reading`}
                      className="rounded-lg p-2 text-[#556560] transition-colors hover:bg-[#F1F3F0] hover:text-[#14211E] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(reading)}
                      aria-label={`Delete ${reading.slotLabel} reading`}
                      className="rounded-lg p-2 text-[#556560] transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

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
