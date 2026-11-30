'use client';

import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useStore, uid } from '@/store';
import { useI18n } from '@/i18n';
import { budgetSummary } from '@/engines/finance';
import { Button, Card, Stat } from '@/components/ui';
import { NumberField, TextField } from '@/components/forms/Fields';

export default function BudgetPage() {
  const { t, money, pct } = useI18n();
  const budget = useStore((s) => s.budget);
  const setBudget = useStore((s) => s.setBudget);
  const sum = useMemo(() => budgetSummary(budget), [budget]);

  const update = (id: string, patch: Partial<(typeof budget.expenses)[number]>) =>
    setBudget({ ...budget, expenses: budget.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) });

  return (
    <>
      <h1 className="text-2xl font-bold">{t('budget.title')}</h1>
      <Card>
        <NumberField
          label={t('budget.income')}
          value={budget.monthlyIncome}
          onChange={(v) => setBudget({ ...budget, monthlyIncome: v })}
        />
      </Card>

      <Card title={t('budget.expenses')}>
        <ul className="space-y-3">
          {budget.expenses.map((e) => (
            <li key={e.id} className="grid grid-cols-2 items-end gap-2 rounded-xl border border-border p-3">
              <TextField label={t('common.label')} value={e.label} onChange={(label) => update(e.id, { label })} />
              <NumberField label={t('common.perMonth')} value={e.amount} onChange={(amount) => update(e.id, { amount })} />
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={e.essential}
                  onChange={(ev) => update(e.id, { essential: ev.target.checked })}
                />
                {t('budget.essential')}
              </label>
              <Button
                variant="danger"
                aria-label={t('common.remove')}
                onClick={() => setBudget({ ...budget, expenses: budget.expenses.filter((x) => x.id !== e.id) })}
              >
                <Trash2 size={16} aria-hidden /> {t('common.remove')}
              </Button>
            </li>
          ))}
        </ul>
        <Button
          variant="ghost"
          className="mt-3"
          disabled={budget.expenses.length >= 30}
          onClick={() =>
            setBudget({ ...budget, expenses: [...budget.expenses, { id: uid(), label: '', amount: 0, essential: true }] })
          }
        >
          <Plus size={16} aria-hidden /> {t('common.add')}
        </Button>
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-3" aria-live="polite">
          <Stat label={t('budget.total')} value={money(sum.totalExpenses)} />
          <Stat label={t('budget.net')} value={money(sum.net)} tone={sum.net >= 0 ? 'pos' : 'neg'} />
          <Stat label={t('budget.savingsRate')} value={pct(sum.savingsRate)} tone={sum.savingsRate >= 0 ? 'pos' : 'neg'} />
          <Stat label={t('budget.needs')} value={pct(sum.needsShare)} tone={sum.needsShare <= 0.5 ? 'pos' : 'neg'} />
          <Stat label={t('budget.wants')} value={pct(sum.wantsShare)} tone={sum.wantsShare <= 0.3 ? 'pos' : 'neg'} />
        </div>
        {sum.net < 0 && (
          <p role="alert" className="mt-3 text-sm text-negative">
            {t('budget.deficit')}
          </p>
        )}
      </Card>
    </>
  );
}
