import { describe, expect, it } from 'vitest';
import { budgetSummary, cagr, project } from './index';

describe('finance engine', () => {
  it('projects zero-return as pure contributions', () => {
    const r = project({
      initial: 1000, monthlyContribution: 100, annualReturn: 0,
      annualFee: 0, annualInflation: 0, years: 2,
    });
    expect(r.ok && r.value[2].nominal).toBeCloseTo(3400);
  });
  it('rejects out-of-range years', () => {
    const r = project({
      initial: 0, monthlyContribution: 1, annualReturn: 0.05,
      annualFee: 0, annualInflation: 0, years: 100,
    });
    expect(r.ok).toBe(false);
  });
  it('computes budget summary', () => {
    const s = budgetSummary({
      monthlyIncome: 1000,
      expenses: [{ id: '1', label: 'a', amount: 400, essential: true }],
    });
    expect(s.net).toBe(600);
    expect(s.savingsRate).toBeCloseTo(0.6);
  });
  it('computes cagr', () => {
    expect(cagr(100, 121, 2)).toBeCloseTo(0.1);
  });
});
