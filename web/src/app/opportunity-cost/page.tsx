'use client';

import { useDeferredValue, useMemo } from 'react';
import { useStore } from '@/store';
import { useI18n } from '@/i18n';
import { opportunityCost } from '@/engines/finance';
import { Card, Stat } from '@/components/ui';
import { NumberField } from '@/components/forms/Fields';
import { LazyChart } from '@/components/charts/LazyChart';

export default function OpportunityPage() {
  const { t, tk, money } = useI18n();
  const o = useStore((s) => s.opportunity);
  const setO = useStore((s) => s.setOpportunity);
  const inflation = useStore((s) => s.settings.inflationRate);
  const dv = useDeferredValue(o);

  const res = useMemo(
    () => opportunityCost(dv.monthlySpend, dv.years, dv.expectedReturn, inflation),
    [dv, inflation],
  );

  const data = res.ok
    ? res.value.series.map((p) => ({
        year: p.year,
        nominal: p.nominal,
        real: p.real,
        contributions: p.contributions,
      }))
    : [];

  return (
    <>
      <h1 className="text-2xl font-bold">{t('opp.title')}</h1>
      <Card>
        <div className="grid gap-3 sm:grid-cols-3">
          <NumberField label={t('opp.spend')} value={o.monthlySpend} onChange={(v) => setO({ ...o, monthlySpend: v })} />
          <NumberField
            label={`${t('common.years')} (1–60)`}
            value={o.years}
            min={1}
            max={60}
            onChange={(v) => setO({ ...o, years: Math.round(v) })}
          />
          <NumberField
            label={t('opp.return')}
            value={o.expectedReturn}
            scale={100}
            min={-50}
            max={100}
            onChange={(v) => setO({ ...o, expectedReturn: v })}
          />
        </div>
      </Card>

      {!res.ok ? (
        <p role="alert" className="text-negative">
          {tk(res.error.messageKey)}
        </p>
      ) : (
        <>
          <Card>
            <div className="grid grid-cols-2 gap-3" aria-live="polite">
              <Stat label={t('opp.totalSpent')} value={money(res.value.totalSpent)} />
              <Stat label={t('opp.final')} value={money(res.value.finalNominal)} tone="pos" />
              <Stat label={t('opp.finalReal')} value={money(res.value.finalReal)} />
              <Stat label={t('opp.gain')} value={money(res.value.gain)} tone="pos" />
            </div>
          </Card>
          <Card>
            <LazyChart
              data={data}
              series={[
                { key: 'nominal', name: t('common.nominal') },
                { key: 'real', name: t('common.real') },
                { key: 'contributions', name: t('common.contributions') },
              ]}
              summary={`${t('opp.final')}: ${money(res.value.finalNominal)}`}
            />
          </Card>
        </>
      )}
    </>
  );
}
