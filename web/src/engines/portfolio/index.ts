import type { AllocationRow, Holding, RebalanceAction } from '@/types';

export function totalValue(h: readonly Holding[]) {
  return h.reduce((s, x) => s + x.currentValue, 0);
}

export function allocation(h: readonly Holding[]): AllocationRow[] {
  const total = totalValue(h);
  return h.map((x) => {
    const weight = total > 0 ? (x.currentValue / total) * 100 : 0;
    return {
      id: x.id,
      label: x.label,
      value: x.currentValue,
      weight,
      target: x.targetWeight,
      drift: weight - x.targetWeight,
    };
  });
}

/** Herfindahl-Hirschman index, 0..1 (1 = fully concentrated). */
export function concentration(h: readonly Holding[]) {
  return allocation(h).reduce((s, r) => s + Math.pow(r.weight / 100, 2), 0);
}

export function weightedReturn(h: readonly Holding[]) {
  const total = totalValue(h);
  return total > 0 ? h.reduce((s, x) => s + x.currentValue * x.expectedReturn, 0) / total : 0;
}

export function targetSum(h: readonly Holding[]) {
  return h.reduce((s, x) => s + x.targetWeight, 0);
}

/** Buy/sell amounts to restore target weights; ignores drift under thresholdPct. */
export function rebalance(h: readonly Holding[], thresholdPct = 5): RebalanceAction[] {
  const total = totalValue(h);
  return h.map((x) => {
    const diff = (x.targetWeight / 100) * total - x.currentValue;
    const drift = total > 0 ? Math.abs((x.currentValue / total) * 100 - x.targetWeight) : 0;
    const action = drift < thresholdPct || Math.abs(diff) < 0.005 ? 'hold' : diff > 0 ? 'buy' : 'sell';
    return { id: x.id, label: x.label, action, amount: action === 'hold' ? 0 : Math.abs(diff) };
  });
}

/** Deterministic bear/base/bull return scenarios applied to current value. */
export function scenarios(h: readonly Holding[], years: number, spread = 0.04) {
  const base = weightedReturn(h);
  const total = totalValue(h);
  const f = (r: number) => total * Math.pow(1 + r, years);
  return { bear: f(base - spread), base: f(base), bull: f(base + spread) };
}
