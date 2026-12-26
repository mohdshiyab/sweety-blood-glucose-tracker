import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDateRange, formatDisplayDate } from '../utils/dates.js';
import { getSlotShortLabel } from '../utils/slots.js';

function ChartTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-[#E5E8E4] bg-white px-3.5 py-2.5 shadow-lg">
      <p className="text-xs font-medium text-[#556560]">
        {formatDisplayDate(point.date)} · {point.slotLabel}
      </p>
      <p className="mt-0.5 text-base font-bold text-[#14211E] tabular-nums">
        {point.value} <span className="text-xs font-normal text-[#556560]">mg/dl</span>
      </p>
      {point.notes && <p className="mt-1 max-w-[200px] truncate text-xs text-[#556560]">{point.notes}</p>}
    </div>
  );
}

export function GlucoseChart({ monthToDate, monthly }) {
  const [range, setRange] = useState('mtd');
  const activeReport = range === 'mtd' ? monthToDate : monthly;

  const data = useMemo(() => {
    const readings = activeReport?.readings || [];
    return readings.map((r, index) => ({
      ...r,
      index,
      axisLabel: `${formatDisplayDate(r.date, { includeYear: false })} (${getSlotShortLabel(r.slot).slice(0, 1)})`,
    }));
  }, [activeReport]);

  return (
    <section className="rounded-2xl border border-[#E5E8E4] bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#14211E]">Glucose trend</h2>
          <p className="mt-0.5 text-xs text-[#556560]">
            {activeReport ? formatDateRange(activeReport.startDate, activeReport.endDate) : ''}
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-[#E5E8E4] bg-[#F7F8F6] p-1"
          role="group"
          aria-label="Chart date range"
        >
          <button
            type="button"
            onClick={() => setRange('mtd')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              range === 'mtd'
                ? 'bg-white text-[#14211E] shadow-xs'
                : 'text-[#556560] hover:text-[#14211E]'
            }`}
          >
            Month-to-date
          </button>
          <button
            type="button"
            onClick={() => setRange('monthly')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              range === 'monthly'
                ? 'bg-white text-[#14211E] shadow-xs'
                : 'text-[#556560] hover:text-[#14211E]'
            }`}
          >
            Previous month
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <div
          role="status"
          className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-[#D5DBD4] bg-[#F9FAF8] px-4 text-center"
        >
          <p className="text-sm font-medium text-[#14211E]">No readings to chart yet</p>
          <p className="mt-1 text-xs text-[#556560]">
            Once you log readings in this date range, your trend line will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-5 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ECEFEC" vertical={false} />
              <XAxis
                dataKey="date"
                tickFormatter={(val) => formatDisplayDate(val, { includeYear: false })}
                tick={{ fontSize: 11, fill: '#556560' }}
                tickLine={false}
                axisLine={{ stroke: '#E5E8E4' }}
                minTickGap={28}
              />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 11, fill: '#556560' }}
                tickLine={false}
                axisLine={false}
                unit=""
              />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine
                y={70}
                stroke="#D97706"
                strokeDasharray="4 4"
                strokeOpacity={0.65}
              />
              <ReferenceLine
                y={180}
                stroke="#DC2626"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#0F766E"
                strokeWidth={2.2}
                dot={{ r: 3, fill: '#0F766E', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#556560]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-[#0F766E]" />
          Glucose (mg/dl)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0 w-4 border-t border-dashed border-amber-600" />
          70 mg/dl low line
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0 w-4 border-t border-dashed border-rose-600" />
          180 mg/dl post-meal line
        </span>
      </div>
    </section>
  );
}
