import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { api } from '../api/client.js';
import { formatDisplayDate, getLocalToday } from '../utils/dates.js';
import { ReportCard } from '../components/ReportCard.jsx';
import { GlucoseChart } from '../components/GlucoseChart.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function ReportsPage() {
  const today = getLocalToday();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async (date) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.reports.get(date);
      setReports(data);
    } catch (err) {
      setError(err.message || 'Could not load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports(selectedDate);
  }, [selectedDate, loadReports]);

  const dailyReadings = reports?.daily?.readings || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14211E] sm:text-3xl">Reports</h1>
          <p className="mt-1 text-sm text-[#556560]">
            Pick any date to inspect Daily, Month-to-date, and full previous-month summaries.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="report-date" className="text-sm font-medium text-[#556560]">
            Selected date
          </label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(e.target.value);
            }}
            className="rounded-lg border border-[#D5DBD4] bg-white px-3 py-2 text-sm font-medium text-[#14211E] shadow-xs"
          />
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

      {/* Daily breakdown list */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E8E4] bg-white">
        <div className="border-b border-[#ECEFEC] px-5 py-4">
          <h2 className="text-base font-bold text-[#14211E]">
            Daily readings — {formatDisplayDate(selectedDate)}
          </h2>
          <p className="mt-0.5 text-xs text-[#556560]">
            Each reading logged on the selected date, ordered by meal slot.
          </p>
        </div>

        {dailyReadings.length === 0 ? (
          <div className="px-5 py-12 text-center" role="status">
            <p className="text-sm font-semibold text-[#14211E]">
              No readings recorded on {formatDisplayDate(selectedDate)}
            </p>
            <p className="mt-1 text-xs text-[#556560]">
              Choose another date or add a reading from the Overview page.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#ECEFEC] bg-[#F9FAF8] text-xs font-semibold uppercase tracking-wide text-[#556560]">
                <tr>
                  <th className="px-5 py-3">Time slot</th>
                  <th className="px-5 py-3">Glucose value</th>
                  <th className="px-5 py-3">Range</th>
                  <th className="px-5 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFEC]">
                {dailyReadings.map((reading) => (
                  <tr key={reading.id}>
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-[#14211E]">
                      {reading.slotLabel}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-[#14211E] tabular-nums">
                      {reading.value}{' '}
                      <span className="font-normal text-[#556560]">mg/dl</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <StatusBadge value={reading.value} slot={reading.slot} />
                    </td>
                    <td className="px-5 py-3.5 text-[#556560]">{reading.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {reports && <GlucoseChart monthToDate={reports.monthToDate} monthly={reports.monthly} />}
    </div>
  );
}
