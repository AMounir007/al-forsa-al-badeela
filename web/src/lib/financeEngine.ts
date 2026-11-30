/**
 * Deterministic finance engine. Pure functions, no I/O, no rounding (round at presentation).
 * Rates are decimals (0.07 = 7%).
 */
import { getAssetById } from '@/data/egyptMarketData';
import type {
  Asset,
  BenchmarkLine,
  BenchmarkStatus,
  BudgetBenchmark,
  BudgetHealth,
  BudgetInput,
  BudgetOptions,
  BudgetResult,
  CompoundingFrequency,
  ContributionTiming,
  CorrelationFn,
  FinanceResult,
  GrowthInput,
  GrowthPoint,
  GrowthResult,
  PortfolioMetrics,
  PortfolioPosition,
  PurchasingPowerLoss,
  WeightedAsset,
} from '@/types/finance';

/* -------------------------------- Constants -------------------------------- */

export const RECOMMENDED_BENCHMARK: BudgetBenchmark = { essentials: 0.55, lifestyle: 0.2, savings: 0.25 };

export const DEFAULT_BUDGET_OPTIONS: BudgetOptions = {
  emergencyTargetMonths: 6,
  emergencyFillMonths: 12,
  benchmark: RECOMMENDED_BENCHMARK,
};

export const FINANCE_LIMITS = {
  maxYears: 60,
  minRate: -0.5,
  maxRate: 1,
  maxAmount: 1_000_000_000_000,
} as const;

const EPS = 1e-9;

/* --------------------------------- Utilities ------------------------------- */

const fail = (code: string, field?: string): { ok: false; error: { code: string; field?: string; messageKey: string } } => ({
  ok: false,
  error: { code, field, messageKey: `err.${code}` },
});

export const isFiniteNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const safeDivide = (a: number, b: number, fallback = 0) => (Math.abs(b) < EPS ? fallback : a / b);
export const percentToDecimal = (p: number) => p / 100;
export const decimalToPercent = (d: number) => d * 100;
export const roundTo = (n: number, digits = 2) => {
  const f = Math.pow(10, digits);
  return Math.round((n + Number.EPSILON) * f) / f;
};

/** Effective annual rate from a nominal rate compounded `m` times per year. */
export function effectiveAnnualRate(nominalRate: number, m: CompoundingFrequency = 12): number {
  return Math.pow(1 + nominalRate / m, m) - 1;
}

/** Nominal annual rate (compounded m times) equivalent to an effective annual rate. */
export function nominalFromEffective(effectiveRate: number, m: CompoundingFrequency = 12): number {
  return m * (Math.pow(1 + effectiveRate, 1 / m) - 1);
}

/** Monthly periodic rate equivalent to an effective annual rate. */
export function monthlyRateFromAnnual(annualRate: number): number {
  return Math.pow(1 + annualRate, 1 / 12) - 1;
}

/** Fisher equation: real = (1 + nominal) / (1 + inflation) - 1. */
export function inflationAdjustedReturn(nominalReturn: number, inflationRate: number): number {
  return (1 + nominalReturn) / (1 + inflationRate) - 1;
}

/** Net return after a fee drag (simple subtraction). */
export const netOfFees = (annualReturn: number, annualFee = 0) => annualReturn - annualFee;

/* --------------------------------- Budget ---------------------------------- */

export function validateBudgetInput(i: BudgetInput): FinanceResult<BudgetInput> {
  const fields: (keyof BudgetInput)[] = [
    'monthlyIncome',
    'fixedExpenses',
    'lifestyleExpenses',
    'debtPayments',
    'emergencyFund',
  ];
  for (const f of fields) {
    if (!isFiniteNumber(i[f])) return fail('invalid_number', f);
    if (i[f] < 0) return fail('negative', f);
    if (i[f] > FINANCE_LIMITS.maxAmount) return fail('too_large', f);
  }
  return { ok: true, value: i };
}

function benchmarkLine(actualAmount: number, income: number, targetShare: number): BenchmarkLine {
  const actualShare = safeDivide(actualAmount, income);
  return {
    actualAmount,
    actualShare,
    targetShare,
    variance: actualShare - targetShare,
    targetAmount: income * targetShare,
  };
}

function classifyHealth(surplus: number, savingsRate: number, dti: number, coverage: number, targetMonths: number): BudgetHealth {
  if (surplus < 0) return 'deficit';
  if (dti > 0.4 || savingsRate < 0.05) return 'critical';
  if (savingsRate >= 0.2 && dti <= 0.3 && coverage >= targetMonths) return 'good';
  return 'fair';
}

/**
 * Budget analysis.
 * - Mandatory outflow = fixed expenses + debt payments.
 * - Emergency target = mandatory outflow x target months.
 * - Investable surplus = surplus - emergency top-up (top-up = shortfall / fill months, capped by surplus).
 * - Benchmark: essentials (fixed + debt), lifestyle, savings (surplus) against 55/20/25.
 */
export function calculateBudget(
  input: BudgetInput,
  options: Partial<BudgetOptions> = {},
): FinanceResult<BudgetResult> {
  const v = validateBudgetInput(input);
  if (!v.ok) return v;
  const o: BudgetOptions = { ...DEFAULT_BUDGET_OPTIONS, ...options };
  if (o.emergencyTargetMonths < 0 || o.emergencyFillMonths <= 0) return fail('invalid_number', 'options');

  const { monthlyIncome: income, fixedExpenses: fixed, lifestyleExpenses: lifestyle, debtPayments: debt, emergencyFund } = input;

  const totalExpenses = fixed + lifestyle + debt;
  const monthlySurplus = income - totalExpenses;
  const mandatory = fixed + debt;

  const emergencyFundTarget = mandatory * o.emergencyTargetMonths;
  const coverage = safeDivide(emergencyFund, mandatory, emergencyFund > 0 ? Infinity : 0);
  const shortfall = Math.max(0, emergencyFundTarget - emergencyFund);
  const emergencyTopUp = Math.min(Math.max(monthlySurplus, 0), shortfall / o.emergencyFillMonths);
  const investable = Math.max(0, monthlySurplus - emergencyTopUp);

  const savingsRate = safeDivide(monthlySurplus, income);
  const dti = safeDivide(debt, income);

  const essentials = benchmarkLine(mandatory, income, o.benchmark.essentials);
  const life = benchmarkLine(lifestyle, income, o.benchmark.lifestyle);
  const savings = benchmarkLine(Math.max(monthlySurplus, 0), income, o.benchmark.savings);

  let status: BenchmarkStatus = 'onTrack';
  if (essentials.variance > EPS || life.variance > EPS) status = 'overBudget';
  else if (savings.variance < -EPS) status = 'underSaving';

  return {
    ok: true,
    value: {
      totalExpenses,
      expenseRatio: safeDivide(fixed + lifestyle, income),
      debtToIncomeRatio: dti,
      mandatoryMonthlyOutflow: mandatory,
      emergencyFundTarget,
      emergencyFundCoverageMonths: coverage,
      emergencyFundShortfall: shortfall,
      monthlySurplus,
      emergencyTopUp,
      monthlyInvestableSurplus: investable,
      savingsRate,
      benchmark: { essentials, lifestyle: life, savings, status },
      health: classifyHealth(monthlySurplus, savingsRate, dti, coverage, o.emergencyTargetMonths),
    },
  };
}

/** Split a monthly income by a benchmark (default 55/20/25). */
export function benchmarkAllocation(income: number, b: BudgetBenchmark = RECOMMENDED_BENCHMARK) {
  return { essentials: income * b.essentials, lifestyle: income * b.lifestyle, savings: income * b.savings };
}

/* -------------------------- Investment: core formulas ------------------------ */

/** CAGR = (end / start)^(1 / years) - 1. Null when undefined. */
export function cagr(startValue: number, endValue: number, years: number): number | null {
  if (!(startValue > 0) || !(endValue > 0) || !(years > 0)) return null;
  return Math.pow(endValue / startValue, 1 / years) - 1;
}

/** CAGR projection: value after `years` at a constant compound annual growth rate. */
export function cagrProjection(startValue: number, rate: number, years: number): number {
  return startValue * Math.pow(1 + rate, years);
}

/** Lump sum growth with m compounding periods per year: PV (1 + r/m)^(m t). */
export function lumpSumGrowth(
  principal: number,
  nominalAnnualRate: number,
  years: number,
  m: CompoundingFrequency = 12,
): number {
  return principal * Math.pow(1 + nominalAnnualRate / m, m * years);
}

/** Monthly compounding shortcut. */
export const monthlyCompounding = (principal: number, nominalAnnualRate: number, years: number) =>
  lumpSumGrowth(principal, nominalAnnualRate, years, 12);

/**
 * Future value of equal monthly contributions (annuity).
 * `annualRate` is an effective annual rate converted to a monthly rate.
 */
export function monthlyContributionsFV(
  monthlyContribution: number,
  annualRate: number,
  years: number,
  timing: ContributionTiming = 'end',
): number {
  const n = Math.round(years * 12);
  const r = monthlyRateFromAnnual(annualRate);
  if (n <= 0) return 0;
  if (Math.abs(r) < EPS) return monthlyContribution * n;
  const fv = monthlyContribution * ((Math.pow(1 + r, n) - 1) / r);
  return timing === 'start' ? fv * (1 + r) : fv;
}

/** Future value of a lump sum plus monthly contributions (effective annual rate). */
export function futureValue(
  initialAmount: number,
  monthlyContribution: number,
  annualRate: number,
  years: number,
  timing: ContributionTiming = 'end',
): number {
  const n = Math.round(years * 12);
  const r = monthlyRateFromAnnual(annualRate);
  return initialAmount * Math.pow(1 + r, n) + monthlyContributionsFV(monthlyContribution, annualRate, years, timing);
}

/** Present value of a future amount at a discount rate. */
export const presentValue = (futureAmount: number, annualRate: number, years: number) =>
  futureAmount / Math.pow(1 + annualRate, years);

/** Monthly contribution required to reach `target` (inverse of the annuity formula). */
export function requiredMonthlyContribution(
  target: number,
  initialAmount: number,
  annualRate: number,
  years: number,
  timing: ContributionTiming = 'end',
): number | null {
  const n = Math.round(years * 12);
  if (n <= 0) return null;
  const r = monthlyRateFromAnnual(annualRate);
  const remaining = Math.max(0, target - initialAmount * Math.pow(1 + r, n));
  if (Math.abs(r) < EPS) return remaining / n;
  let factor = (Math.pow(1 + r, n) - 1) / r;
  if (timing === 'start') factor *= 1 + r;
  return remaining / factor;
}

/**
 * Purchasing power loss of `amount` held in cash for `years` at `inflationRate`.
 * realValue = amount / (1 + inflation)^years.
 */
export function purchasingPowerLoss(amount: number, inflationRate: number, years: number): PurchasingPowerLoss {
  const factor = Math.pow(1 + inflationRate, years);
  const realValue = amount / factor;
  return {
    realValue,
    lossAmount: amount - realValue,
    lossPercent: amount > 0 ? 1 - realValue / amount : 0,
    requiredNominal: amount * factor,
  };
}

/* ---------------------------- Investment: projection ------------------------- */

export function validateGrowthInput(i: GrowthInput): FinanceResult<GrowthInput> {
  const nums: [string, number | undefined][] = [
    ['initialAmount', i.initialAmount],
    ['monthlyContribution', i.monthlyContribution],
    ['annualReturn', i.annualReturn],
    ['years', i.years],
    ['inflationRate', i.inflationRate ?? 0],
    ['annualFee', i.annualFee ?? 0],
  ];
  for (const [f, n] of nums) if (!isFiniteNumber(n)) return fail('invalid_number', f);
  if (i.initialAmount < 0 || i.monthlyContribution < 0) return fail('negative', 'amount');
  if (i.initialAmount > FINANCE_LIMITS.maxAmount || i.monthlyContribution > FINANCE_LIMITS.maxAmount)
    return fail('too_large', 'amount');
  if (i.years < 1 || i.years > FINANCE_LIMITS.maxYears) return fail('years_range', 'years');
  const net = netOfFees(i.annualReturn, i.annualFee ?? 0);
  if (net < FINANCE_LIMITS.minRate || net > FINANCE_LIMITS.maxRate) return fail('rate_range', 'annualReturn');
  if ((i.inflationRate ?? 0) <= -1) return fail('rate_range', 'inflationRate');
  return { ok: true, value: i };
}

/** Month-by-month simulation aggregated yearly (year 0..N). */
export function projectGrowth(input: GrowthInput): FinanceResult<GrowthResult> {
  const v = validateGrowthInput(input);
  if (!v.ok) return v;

  const inflation = input.inflationRate ?? 0;
  const timing = input.contributionTiming ?? 'end';
  const net = netOfFees(input.annualReturn, input.annualFee ?? 0);
  const rm = monthlyRateFromAnnual(net);
  const im = monthlyRateFromAnnual(inflation);
  const months = Math.round(input.years) * 12;

  let balance = input.initialAmount;
  let contributed = input.initialAmount;
  const series: GrowthPoint[] = [
    { year: 0, nominalValue: balance, realValue: balance, totalContributed: contributed, growth: 0 },
  ];

  for (let m = 1; m <= months; m++) {
    if (timing === 'start') balance += input.monthlyContribution;
    balance *= 1 + rm;
    if (timing === 'end') balance += input.monthlyContribution;
    contributed += input.monthlyContribution;

    if (m % 12 === 0) {
      series.push({
        year: m / 12,
        nominalValue: balance,
        realValue: balance / Math.pow(1 + im, m),
        totalContributed: contributed,
        growth: balance - contributed,
      });
    }
  }

  const last = series[series.length - 1];
  return {
    ok: true,
    value: {
      series,
      finalNominal: last.nominalValue,
      finalReal: last.realValue,
      totalContributed: last.totalContributed,
      totalGrowth: last.growth,
      purchasingPowerLoss: purchasingPowerLoss(last.nominalValue, inflation, input.years),
      cagr: cagr(input.initialAmount > 0 ? input.initialAmount : input.monthlyContribution, last.nominalValue, input.years),
    },
  };
}

/* --------------------------------- Portfolio ------------------------------- */

/** Resolve positions to weighted assets; ignores unknown ids and non-positive amounts. */
export function resolvePortfolio(
  positions: readonly PortfolioPosition[],
  lookup: (id: string) => Asset | undefined = getAssetById,
): WeightedAsset[] {
  const valid = positions
    .map((p) => ({ asset: lookup(p.assetId), amount: p.amount }))
    .filter((x): x is { asset: Asset; amount: number } => !!x.asset && isFiniteNumber(x.amount) && x.amount > 0);
  const total = valid.reduce((s, x) => s + x.amount, 0);
  return valid.map((x) => ({ asset: x.asset, weight: safeDivide(x.amount, total) }));
}

/** Weighted expected return = sum(w_i * r_i). */
export function portfolioExpectedReturn(items: readonly WeightedAsset[]): number {
  return items.reduce((s, x) => s + x.weight * x.asset.expectedReturn, 0);
}

/**
 * Default pairwise correlation: 1 with itself, 0.75 within the same category,
 * 0.35 across categories, 0.1 between fixed income / islamic income and others.
 * Illustrative assumptions only.
 */
export const defaultCorrelation: CorrelationFn = (a, b) => {
  if (a.id === b.id) return 1;
  if (a.category === b.category) return 0.75;
  const lowVol = (x: Asset) => x.category === 'fixedIncome' || x.category === 'islamic';
  return lowVol(a) || lowVol(b) ? 0.1 : 0.35;
};

/** Portfolio volatility = sqrt(sum_i sum_j w_i w_j s_i s_j rho_ij). */
export function portfolioRisk(
  items: readonly WeightedAsset[],
  correlation: CorrelationFn = defaultCorrelation,
): number {
  let variance = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = 0; j < items.length; j++) {
      const rho = i === j ? 1 : clamp(correlation(items[i].asset, items[j].asset), -1, 1);
      variance += items[i].weight * items[j].weight * items[i].asset.volatility * items[j].asset.volatility * rho;
    }
  }
  return Math.sqrt(Math.max(0, variance));
}

export function analyzePortfolio(
  positions: readonly PortfolioPosition[],
  opts: { inflationRate?: number; riskFreeRate?: number; correlation?: CorrelationFn } = {},
): FinanceResult<PortfolioMetrics> {
  if (positions.length === 0) return fail('empty', 'positions');
  const items = resolvePortfolio(positions);
  if (items.length === 0) return fail('empty', 'positions');

  const inflation = opts.inflationRate ?? 0;
  const rf = opts.riskFreeRate ?? 0;
  const expectedReturn = portfolioExpectedReturn(items);
  const volatility = portfolioRisk(items, opts.correlation);

  return {
    ok: true,
    value: {
      totalAmount: positions.reduce((s, p) => s + (isFiniteNumber(p.amount) && p.amount > 0 ? p.amount : 0), 0),
      expectedReturn,
      volatility,
      sharpe: volatility > EPS ? (expectedReturn - rf) / volatility : null,
      realExpectedReturn: inflationAdjustedReturn(expectedReturn, inflation),
      weights: items.map((x) => ({ assetId: x.asset.id, weight: x.weight })),
      shariahShare: items.reduce((s, x) => s + (x.asset.shariahCompliant ? x.weight : 0), 0),
      interestBasedShare: items.reduce((s, x) => s + (x.asset.interestBased ? x.weight : 0), 0),
    },
  };
}

/**
 * Approximate loss at a given confidence using a normal assumption:
 * expected return - z * volatility (z = 1.645 for 95%). Illustrative only.
 */
export function worstCaseReturn(expectedReturn: number, volatility: number, z = 1.645): number {
  return expectedReturn - z * volatility;
}
