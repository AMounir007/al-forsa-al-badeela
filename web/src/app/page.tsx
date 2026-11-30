'use client';

import dynamic from 'next/dynamic';
import { useCallback, useState } from 'react';
import { ArrowDownToLine } from 'lucide-react';
import { formatMoney } from '@/i18n';
import { useStore } from '@/store';
import type { BudgetResult } from '@/types/finance';

const Skeleton = () => <div className="h-96 animate-pulse rounded-2xl bg-border/40" aria-hidden />;

const BudgetOptimizer = dynamic(() => import('@/components/BudgetOptimizer'), { ssr: false, loading: Skeleton });
const OpportunitySimulator = dynamic(() => import('@/components/OpportunitySimulator'), {
  ssr: false,
  loading: Skeleton,
});

const TEXT = {
  ar: {
    h1: 'الفرصة البديلة',
    tagline: 'اكتشف فرصتك البديلة.. خطط ميزانيتك وقارن استثماراتك بذكاء',
    transferred: 'تم نقل الفائض القابل للاستثمار تلقائياً إلى المحاكي:',
    perMonth: 'شهرياً',
  },
  en: {
    h1: 'Al-Forsa Al-Badeela',
    tagline: 'Discover your alternative opportunity. Plan your budget and compare investments smartly.',
    transferred: 'Investable surplus was transferred automatically to the simulator:',
    perMonth: 'per month',
  },
} as const;

/** Guards against NaN / Infinity / negatives before the value reaches another module. */
const sanitize = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);

export default function HomePage() {
  const locale = useStore((s) => s.settings.locale);
  const t = TEXT[locale];

  // Shared state: the budget's investable surplus feeds the simulator's monthly contribution.
  const [surplus, setSurplus] = useState<number | undefined>(undefined);

  const handleBudgetChange = useCallback((result: BudgetResult) => {
    setSurplus(sanitize(result.monthlyInvestableSurplus));
  }, []);

  const handleSend = useCallback((amount: number) => {
    setSurplus(sanitize(amount));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('simulator')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <>
      <section aria-labelledby="home-title" className="space-y-1">
        <h1 id="home-title" className="text-3xl font-bold">
          {t.h1}
        </h1>
        <p className="text-muted">{t.tagline}</p>
      </section>

      <div id="budget" className="scroll-mt-20">
        <BudgetOptimizer onChange={handleBudgetChange} onSendToSimulator={handleSend} />
      </div>

      {surplus !== undefined && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl border border-primary/50 bg-primary/10 p-3 text-sm"
        >
          <ArrowDownToLine size={18} aria-hidden />
          <span>
            {t.transferred} <bdi className="font-bold">{formatMoney(surplus, locale, 'EGP')}</bdi> {t.perMonth}
          </span>
        </p>
      )}

      <div id="simulator" className="scroll-mt-20">
        <OpportunitySimulator monthlyContribution={surplus} />
      </div>
    </>
  );
}
