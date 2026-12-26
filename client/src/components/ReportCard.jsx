import { CalendarDays } from 'lucide-react';
import { formatDateRange } from '../utils/dates.js';

export function ReportCard({ title, report, accent = false }) {
  const dateRangeText = report ? formatDateRange(report.startDate, report.endDate) : '';
  const hasReadings = report && report.count > 0;

  return (
    <section
      className={`flex h-full flex-col rounded-2xl border bg-white p-5 ${
        accent ? 'border-[#0F766E]/35 ring-1 ring-[#0F766E]/10' : 'border-[#E5E8E4]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-[#14211E]">{title}</h3>
          <p className="mt-1 inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-[#556560]">
            <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dateRangeText}</span>
          </p>
        </div>
        {hasReadings && (
          <span className="shrink-0 whitespace-nowrap rounded-full bg-[#EAF5F3] px-2.5 py-0.5 text-xs font-semibold text-[#0F766E] tabular-nums">
            {report.count} {report.count === 1 ? 'reading' : 'readings'}
          </span>
        )}
      </div>

      {!hasReadings ? (
        <div
          role="status"
          className="mt-5 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#D5DBD4] bg-[#F9FAF8] px-4 py-6 text-center"
        >
          <p className="text-sm font-medium text-[#14211E]">No readings yet</p>
          <p className="mt-1 text-xs text-[#556560]">
            Log a reading in this period to see your summary stats.
          </p>
        </div>
      ) : (
        <div className="mt-auto flex flex-col gap-4 pt-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[#556560]">Average</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-bold tracking-tight text-[#14211E] tabular-nums">
                {report.average.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-[#556560]">mg/dl</span>
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 border-t border-[#ECEFEC] pt-3.5">
            <div>
              <dt className="text-xs text-[#556560]">Highest</dt>
              <dd className="mt-0.5 text-base font-semibold text-[#14211E] tabular-nums">
                {report.highest}{' '}
                <span className="text-xs font-normal text-[#556560]">mg/dl</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#556560]">Lowest</dt>
              <dd className="mt-0.5 text-base font-semibold text-[#14211E] tabular-nums">
                {report.lowest}{' '}
                <span className="text-xs font-normal text-[#556560]">mg/dl</span>
              </dd>
            </div>
          </dl>
        </div>
      )}
    </section>
  );
}
