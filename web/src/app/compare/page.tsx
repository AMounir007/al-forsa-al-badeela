'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useDeferredValue, useMemo } from 'react';
import { useStore, uid } from '@/store';
import { useI18n } from '@/i18n';
import { project } from '@/engines/finance';
import { Button, Card, Stat } from '@/components/ui';
import { NumberField, TextField } from '@/components/forms/Fields';
import { LazyChart } from '@/components/charts/LazyChart';

export default function ComparePage() {
  const { t, money } = useI18n();
  const cmp = useStore((s) => s.compare);
  const setCmp = useStore((s) => s.setCompare);
  const inflation = useStore((s) => s.settings.inflationRate);
  const dv = useDeferredValue(cmp);

  const results = useMemo(
    () =>
      dv.options.map((o) => ({
        o,
        r: project({
          initial: o.initialAmount ?? o.initial,
          monthlyContribution: o.monthlyContribution,
          annualReturn: o.expectedReturn,
          annualFee: o.feeRate,
          annualInflation: inflation,
          years: dv.years,
        }),
      })),
    [dv, inflation],
  );

  const series = results.map((x, i) => ({ key: `s${i}`, name: x.o.label || `#${i + 1}` }));
  const data: Record<string, number>[] = [];
  for (let y = 0; y <= dv.years; y++) {
    const row: Record<string, number> = { year: y };
    results.forEach((x, i) => {
      if (x.r.ok) row[`s${i}`] = x.r.value[y]?.real ?? 0;
    });
    data.push(row);
  }
  const finals = results.map((x) => (x.r.ok ? x.r.value[x.r.value.length - 1].real : -Infinity));
  const best = finals.length ? finals.indexOf(Math.max(...finals)) : -1;
  void valid;

  const update = (id: string, patch: Partial<(typeof cmp.options)[number]>) =>
    setCmp({ ...cmp, options: cmp.options.map((o) => (o.id === id ? { ...o, ...patch } : o)) });

  return (
    <>
      <h1 className="text-2xl font-bold">{t('cmp.title')}</h1>
      <Card>
        <NumberField
          label={`${t('common.years')} (1–60)`}
          value={cmp.years}
          min={1}
          max={60}
          onChange={(v) => setCmp({ ...cmp, years: Math.round(v) })}
        />
      </Card>

      {cmp.options.map((o, i) => (
        <Card key={o.id} title={o.label || `#${i + 1}`}>
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('common.label')} value={o.label} onChange={(label) => update(o.id, { label })} className="col-span-2" />
            <NumberField label={t('cmp.initial')} value={o.initial} onChange={(initial) => update(o.id, { initial })} />
            <NumberField label={t('cmp.monthly')} value={o.monthlyContribution} onChange={(monthlyContribution) => update(o.id, { monthlyContribution })} />
            <NumberField label={t('cmp.return')} value={o.expectedReturn} scale={100} min={-50} max={100} onChange={(expectedReturn) => update(o.id, { expectedReturn })} />
            <NumberField label={t('cmp.fee')} value={o.feeRate} scale={100} max={20} onChange={(feeRate) => update(o.id, { feeRate })} />
          </div>
          <Button
            variant="danger"
            className="mt-3"
            onClick={() => setCmp({ ...cmp, options: cmp.options.filter((x) => x.id !== o.id) })}
          >
            <Trash2 size={16} aria-hidden /> {t('common.remove')}
          </Button>
        </Card>
      ))}
      <Button
        variant="ghost"
        disabled={cmp.options.length >= 4}
        onClick={() =>
          setCmp({
            ...cmp,
            options: [
              ...cmp.options,
              { id: uid(), label: '', initial: 0, monthlyContribution: 0, expectedReturn: 0.08, feeRate: 0 },
            ],
          })
        }
      >
        <Plus size={16} aria-hidden /> {t('common.add')}
      </Button>

      {results.length > 0 && (
        <>
          <Card>
            <div className="grid grid-cols-2 gap-3" aria-live="polite">
              {results.map((x, i) => (
                <Stat
                  key={x.o.id}
                  label={`${x.o.label || `#${i + 1}`}${i === best ? ` ★ ${t('cmp.best')}` : ''}`}
                  value={Number.isFinite(finals[i]) ? money(finals[i]) : '—'}
                  tone={i === best ? 'pos' : undefined}
                />
              ))}
            </div>
          </Card>
          <Card>
            <LazyChart data={data} series={series} summary={t('common.real')} />
          </Card>
        </>
      )}
    </>
  );
}
