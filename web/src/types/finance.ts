/**
 * Finance domain types (budget + investment + market data).
 * All rates are decimals (0.07 = 7%). All money values are in a single currency (EGP by default).
 */

/* ---------------------------------- Budget --------------------------------- */

export interface BudgetInput {
  monthlyIncome: number;
  /** Rent, utilities, groceries, transport, insurance, tuition... */
  fixedExpenses: number;
  /** Dining out, entertainment, travel, shopping... */
  lifestyleExpenses: number;
  /** Total monthly debt installments (loans, cards, mortgage). */
  debtPayments: number;
  /** Current liquid emergency savings. */
  emergencyFund: number;
}

export interface BudgetOptions {
  /** Months of mandatory outflow the emergency fund should cover. Default 6. */
  emergencyTargetMonths: number;
  /** Months over which a shortfall is topped up from surplus. Default 12. */
  emergencyFillMonths: number;
  benchmark: BudgetBenchmark;
}

export interface BudgetBenchmark {
  essentials: number; // 0.55
  lifestyle: number; // 0.2
  savings: number; // 0.25
}

export type BenchmarkStatus = 'onTrack' | 'overBudget' | 'underSaving';

export interface BenchmarkLine {
  actualShare: number;
  targetShare: number;
  /** actual - target, in share points (decimal). */
  variance: number;
  /** Amount per month that the target share represents. */
  targetAmount: number;
  actualAmount: number;
}

export interface BudgetResult {
  totalExpenses: number; // fixed + lifestyle + debt
  /** (fixed + lifestyle) / income. Debt excluded, see debtToIncomeRatio. */
  expenseRatio: number;
  /** debt / income. */
  debtToIncomeRatio: number;
  /** Monthly outflow that cannot be skipped: fixed + debt. */
  mandatoryMonthlyOutflow: number;
  emergencyFundTarget: number;
  /** Months of mandatory outflow covered by the fund. */
  emergencyFundCoverageMonths: number;
  emergencyFundShortfall: number;
  /** income - fixed - lifestyle - debt (can be negative). */
  monthlySurplus: number;
  /** Monthly amount reserved to close the emergency shortfall. */
  emergencyTopUp: number;
  /** Surplus left for investing after the emergency top-up (>= 0). */
  monthlyInvestableSurplus: number;
  savingsRate: number;
  benchmark: {
    essentials: BenchmarkLine;
    lifestyle: BenchmarkLine;
    savings: BenchmarkLine;
    status: BenchmarkStatus;
  };
  health: BudgetHealth;
}

export type BudgetHealth = 'deficit' | 'critical' | 'fair' | 'good';

/* -------------------------------- Investment ------------------------------- */

export type CompoundingFrequency = 1 | 2 | 4 | 12 | 52 | 365;
export type ContributionTiming = 'end' | 'start';

export interface GrowthInput {
  initialAmount: number;
  monthlyContribution: number;
  /** Nominal annual rate. */
  annualReturn: number;
  years: number;
  /** Annual inflation used for real values. Default 0. */
  inflationRate?: number;
  /** Annual fee drag subtracted from return. Default 0. */
  annualFee?: number;
  contributionTiming?: ContributionTiming;
}

export interface GrowthPoint {
  year: number;
  nominalValue: number;
  realValue: number;
  totalContributed: number;
  growth: number;
}

export interface GrowthResult {
  series: GrowthPoint[];
  finalNominal: number;
  finalReal: number;
  totalContributed: number;
  totalGrowth: number;
  purchasingPowerLoss: PurchasingPowerLoss;
  cagr: number | null;
}

export interface PurchasingPowerLoss {
  /** What `amount` is worth in today's money after the period. */
  realValue: number;
  lossAmount: number;
  /** 0..1 */
  lossPercent: number;
  /** Nominal amount needed in the future to equal today's purchasing power. */
  requiredNominal: number;
}

export interface PortfolioPosition {
  assetId: string;
  /** Any positive number; normalised to weights. */
  amount: number;
}

export interface WeightedAsset {
  asset: Asset;
  weight: number; // 0..1
}

export interface PortfolioMetrics {
  totalAmount: number;
  expectedReturn: number;
  volatility: number;
  /** (return - riskFree) / volatility, null when volatility is 0. */
  sharpe: number | null;
  realExpectedReturn: number;
  weights: { assetId: string; weight: number }[];
  /** Weighted shariah / interest exposure, 0..1. */
  shariahShare: number;
  interestBasedShare: number;
}

/** Pairwise correlation lookup; falls back to defaults when missing. */
export type CorrelationFn = (a: Asset, b: Asset) => number;

/* -------------------------------- Market data ------------------------------ */

export type AssetCategory = 'egx' | 'metals' | 'fixedIncome' | 'islamic' | 'highRisk';
export type RiskLevel = 'veryLow' | 'low' | 'medium' | 'high' | 'veryHigh';
export type LiquidityLevel = 'high' | 'medium' | 'low';
export type InflationSensitivity = 'low' | 'medium' | 'high';

export interface HistoricalReturn {
  year: number;
  /** Illustrative nominal EGP annual return (decimal). Educational only. */
  returnRate: number;
}

export interface Asset {
  id: string;
  category: AssetCategory;
  arabicName: string;
  englishName: string;
  /** Annual nominal expected return (decimal), illustrative. */
  expectedReturn: number;
  /** Annual standard deviation (decimal), illustrative. */
  volatility: number;
  riskLevel: RiskLevel;
  shariahCompliant: boolean;
  interestBased: boolean;
  liquidity: LiquidityLevel;
  inflationSensitivity: InflationSensitivity;
  descriptionArabic: string;
  descriptionEnglish: string;
  history: readonly HistoricalReturn[];
}

export interface AssetFilter {
  category?: AssetCategory;
  shariahOnly?: boolean;
  excludeInterestBased?: boolean;
  maxRisk?: RiskLevel;
}

export interface FinanceError {
  code: string;
  field?: string;
  messageKey: string;
}

export type FinanceResult<T> = { ok: true; value: T } | { ok: false; error: FinanceError };
