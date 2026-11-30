'use client';

import { useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '@/i18n';

export interface ChartSeries {
  key: string;
  name: string;
}

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
const DASH = ['0', '6 3', '2 3', '10 3 2 3'];

/** Line chart + accessible table fallback. Series differ by color AND dash. */
export default function ProjectionChart({
  data,
  series,
  summary,
}: {
  data: Record<string, number>[];
  series: ChartSeries[];
  summary: string;
}) {
  const { t, money, num } = useI18n();
  const [table, setTable] = useState(false);
  const compact = (n: number) =>
    new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n);

  return (
    <div>
      <div role="img" aria-label={summary} className="h-64 w-full" dir="ltr">
        <ResponsiveContainer>
          <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
            <CartesianGrid strokeOpacity={0.2} />
            <XAxis dataKey="year" />
            <YAxis tickFormatter={compact} width={48} />
            <Tooltip formatter={(v: number) => money(v)} labelFormatter={(l) => `${t('common.year')} ${l}`} />
            <Legend />
            {series.map((s, i) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.name}
                stroke={COLORS[i % 4]}
                strokeDasharray={DASH[i % 4]}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only" aria-live="polite">
        {summary}
      </p>
      <button
        type="button"
        onClick={() => setTable((v) => !v)}
        aria-expanded={table}
        className="mt-2 min-h-11 text-sm text-primary underline"
      >
        {t('common.showTable')}
      </button>
      {table && (
        <div className="mt-2 max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th scope="col" className="p-1 text-start">
                  {t('common.year')}
                </th>
                {series.map((s) => (
                  <th key={s.key} scope="col" className="p-1 text-start">
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.year} className="border-t border-border">
                  <th scope="row" className="p-1 text-start font-normal">
                    <bdi>{num(row.year, 0)}</bdi>
                  </th>
                  {series.map((s) => (
                    <td key={s.key} className="p-1">
                      <bdi>{money(row[s.key])}</bdi>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
