import { LIMITS } from '@/constants/limits';
import type {
  BudgetPlan,
  BudgetSummary,
  EngineError,
  ProjectionInput,
  ProjectionPoint,
  Result,
} from '@/types';

const err = (code: string, field: string): Result<never> => ({
  ok: false,
  error: { code, field, messageKey: `err.${code}` } satisfies EngineError,
});

const finite = (n: number) => Number.isFinite(n);

/**
 * Month-by-month projection, aggregated yearly (year 0..years).
 * Net monthly rate = (1 + return - fee)^(1/12) - 1. Contributions at month end.
 * Real values deflated by inflation. Pure, no rounding.
 */
export function project(input: ProjectionInput): Result<ProjectionPoint[]> {
  const { initial, monthlyContribution, annualReturn, annualFee, annualInflation, years } = input;
  if (![initial, monthlyContribution, annualReturn, annualFee, annualInflation, years].every(finite))
    return err('invalid_number', 'input');
  if (initial < 0 || monthlyContribution < 0) return err('negative', 'amount');
  if (years < LIMITS.minYears || years > LIMITS.maxYears) return err('years_range', 'years');
  const net = annualReturn - annualFee;
  if (net < LIMITS.minRate || net > LIMITS.maxRate) return err('rate_range', 'rate');

  const rm = Math.pow(1 + net, 1 / 12) - 1;
  const im = Math.pow(1 + annualInflation, 1 / 12) - 1;
  let balance = initial;
  let contributed = initial;
  const out: ProjectionPoint[] = [
    { year: 0, nominal: initial, real: initial, contributions: initial, growth: 0 },
  ];
  for (let m = 1; m <= Math.round(years) * 12; m++) {
    balance = balance * (1 + rm) + monthlyContribution;
    contributed += monthlyContribution;
    if (m % 12 === 0) {
      const defl = Math.pow(1 + im, m);
      out.push({
        year: m / 12,
        nominal: balance,
        real: balance / defl,
        contributions: contributed,
        growth: balance - contributed,
      });
    }
  }
  return { ok: true, value: out };
}

/** "What if this monthly spending were invested instead?" */
export function opportunityCost(
  monthlySpend: number,
  years: number,
  expectedReturn: number,
  inflation: number,
) {
  const r = project({
    initial: 0,
    monthlyContribution: monthlySpend,
    annualReturn: expectedReturn,
    annualFee: 0,
    annualInflation: inflation,
    years,
  });
  if (!r.ok) return r;
  const last = r.value[r.value.length - 1];
  return {
    ok: true as const,
    value: {
      series: r.value,
      totalSpent: last.contributions,
      finalNominal: last.nominal,
      finalReal: last.real,
      gain: last.growth,
    },
  };
}

export function budgetSummary(plan: BudgetPlan): BudgetSummary {
  const essential = plan.expenses.filter((e) => e.essential).reduce((s, e) => s + e.amount, 0);
  const discretionary = plan.expenses.filter((e) => !e.essential).reduce((s, e) => s + e.amount, 0);
  const totalExpenses = essential + discretionary;
  const net = plan.monthlyIncome - totalExpenses;
  const inc = plan.monthlyIncome;
  return {
    totalExpenses,
    essential,
    discretionary,
    net,
    savingsRate: inc > 0 ? net / inc : 0,
    needsShare: inc > 0 ? essential / inc : 0,
    wantsShare: inc > 0 ? discretionary / inc : 0,
  };
}

/** CAGR between two values over years. */
export function cagr(start: number, end: number, years: number): number | null {
  if (start <= 0 || end <= 0 || years <= 0) return null;
  return Math.pow(end / start, 1 / years) - 1;
}

/** Monthly payment needed to reach a goal. */
export function requiredMonthly(target: number, saved: number, years: number, annualReturn: number) {
  const n = years * 12;
  if (n <= 0) return null;
  const r = Math.pow(1 + annualReturn, 1 / 12) - 1;
  const fvSaved = saved * Math.pow(1 + r, n);
  const need = Math.max(0, target - fvSaved);
  return r === 0 ? need / n : (need * r) / (Math.pow(1 + r, n) - 1);
}
