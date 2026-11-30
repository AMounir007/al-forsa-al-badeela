'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { useStore, uid } from '@/store';
import { useI18n } from '@/i18n';
import { allocation, concentration, rebalance, scenarios, targetSum, totalValue, weightedReturn } from '@/engines/portfolio';
import { Button, Card, Stat } from '@/components/ui';
import { NumberField, TextField } from '@/components/forms/Fields';
import type { DictKey } from '@/i18n/ar';

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];

export default function PortfolioPage() {
  const { t, money, num, pct } = useI18n();
  const holdings = useStore((s) => s.holdings);
  const setHoldings = useStore((s) => s.setHoldings);

  const a = useMemo(() => {
    return {
      rows: allocation(holdings),
      total: totalValue(holdings),
      ret: weightedReturn(holdings),
      hhi: concentration(holdings),
      tSum: targetSum(holdings),
      plan: rebalance(holdings),
      sc: scenarios(holdings, 10),
    };
  }, [holdings]);

  const update = (id: string, patch: Partial<(typeof holdings)[number]>) =>
    setHoldings(holdings.map((h) => (h.id === id ? { ...h, ...patch } : h)));

  return (
    <>
      <h1 className="text-2xl font-bold">{t('pf.title')}</h1>

      {holdings.map((h) => (
        <Card key={h.id} title={h.label || '—'}>
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('common.label')} value={h.label} onChange={(label) => update(h.id, { label })} className="col-span-2" />
            <NumberField label={t('pf.value')} value={h.currentValue} onChange={(currentValue) => update(h.id, { currentValue })} />
            <NumberField label={t('pf.target')} value={h.targetWeight} max={100} onChange={(targetWeight) => update(h.id, { targetWeight })} />
            <NumberField label={t('pf.return1')} value={h.expectedReturn} scale={100} min={-50} max={100} onChange={(expectedReturn) => update(h.id, { expectedReturn })} />
          </div>
          <Button variant="danger" className="mt-3" onClick={() => setHoldings(holdings.filter((x) => x.id !== h.id))}>
            <Trash2 size={16} aria-hidden /> {t('common.remove')}
          </Button>
        </Card>
      ))}
      <Button
        variant="ghost"
        disabled={holdings.length >= 30}
        onClick={() =>
          setHoldings([
            ...holdings,
            { id: uid(), label: '', assetClass: 'custom', currentValue: 0, targetWeight: 0, expectedReturn: 0.08 },
          ])
        }
      >
        <Plus size={16} aria-hidden /> {t('common.add')}
      </Button>

      <Card>
        <div className="grid grid-cols-2 gap-3" aria-live="polite">
          <Stat label={t('pf.total')} value={money(a.total)} />
          <Stat label={t('pf.return')} value={pct(a.ret)} />
          <Stat label={t('pf.hhi')} value={num(a.hhi, 2)} />
          <Stat label={t('pf.targetSum')} value={`${num(a.tSum, 1)}%`} tone={Math.abs(a.tSum - 100) < 0.01 ? 'pos' : 'neg'} />
        </div>
        {Math.abs(a.tSum - 100) >= 0.01 && (
          <p role="alert" className="mt-3 text-sm text-negative">
            {t('pf.targetWarn')}
          </p>
        )}
      </Card>

      {a.total > 0 && (
        <Card>
          <div
            role="img"
            aria-label={a.rows.map((r) => `${r.label}: ${num(r.weight)}%`).join('، ')}
            className="h-56"
            dir="ltr"
          >
            <ResponsiveContainer>
              <PieChart>
                <Pie data={a.rows} dataKey="value" nameKey="label" innerRadius={50} outerRadius={85} isAnimationActive={false}>
                  {a.rows.map((r, i) => (
                    <Cell key={r.id} fill={COLORS[i % 4]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr>
                <th scope="col" className="p-1 text-start">{t('common.label')}</th>
                <th scope="col" className="p-1 text-start">{t('pf.weight')}</th>
                <th scope="col" className="p-1 text-start">{t('pf.drift')}</th>
              </tr>
            </thead>
            <tbody>
              {a.rows.map((r, i) => (
                <tr key={r.id} className="border-t border-border">
                  <th scope="row" className="p-1 text-start font-normal">
                    <span aria-hidden style={{ color: COLORS[i % 4] }}>● </span>
                    {r.label}
                  </th>
                  <td className="p-1"><bdi>{num(r.weight)}%</bdi></td>
                  <td className={`p-1 ${r.drift >= 0 ? 'text-positive' : 'text-negative'}`}>
                    <bdi>{r.drift >= 0 ? '▲ +' : '▼ '}{num(r.drift)}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card title={t('pf.rebalance')}>
        <ul className="space-y-1 text-sm">
          {a.plan.map((p) => (
            <li key={p.id} className="flex justify-between border-b border-border py-1">
              <span>{p.label}</span>
              <span>
                {t(`pf.${p.action}` as DictKey)} {p.action !== 'hold' && <bdi>{money(p.amount)}</bdi>}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t('pf.scenarios')}>
        <div className="grid grid-cols-3 gap-3">
          <Stat label={t('pf.bear')} value={money(a.sc.bear)} tone="neg" />
          <Stat label={t('pf.base')} value={money(a.sc.base)} />
          <Stat label={t('pf.bull')} value={money(a.sc.bull)} tone="pos" />
        </div>
      </Card>
    </>
  );
}
