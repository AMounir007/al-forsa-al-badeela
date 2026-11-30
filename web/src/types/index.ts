export type Locale = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';
export type CurrencyCode = 'EGP' | 'SAR' | 'AED' | 'KWD' | 'USD' | 'EUR';
export type AssetClass =
  | 'cash'
  | 'gold'
  | 'realEstate'
  | 'stocks'
  | 'bonds'
  | 'funds'
  | 'crypto'
  | 'custom';

export type EngineError = { code: string; field?: string; messageKey: string };
export type Result<T, E = EngineError> = { ok: true; value: T } | { ok: false; error: E };

/** Rates are decimals: 0.07 = 7%. */
export interface AppSettings {
  locale: Locale;
  theme: ThemeMode;
  currency: CurrencyCode;
  inflationRate: number;
}

export interface ExpenseItem {
  id: string;
  label: string;
  amount: number; // monthly
  essential: boolean;
}

export interface BudgetPlan {
  monthlyIncome: number;
  expenses: ExpenseItem[];
}

export interface OpportunityScenario {
  monthlySpend: number;
  years: number;
  expectedReturn: number;
}

export interface InvestmentOption {
  id: string;
  label: string;
  initial: number;
  monthlyContribution: number;
  expectedReturn: number;
  feeRate: number;
}

export interface CompareState {
  years: number;
  options: InvestmentOption[];
}

export interface Holding {
  id: string;
  label: string;
  assetClass: AssetClass;
  currentValue: number;
  targetWeight: number; // percent 0-100
  expectedReturn: number; // decimal
}

export interface ProjectionPoint {
  year: number;
  nominal: number;
  real: number;
  contributions: number;
  growth: number;
}

export interface ProjectionInput {
  initial: number;
  monthlyContribution: number;
  annualReturn: number;
  annualFee: number;
  annualInflation: number;
  years: number;
}

export interface BudgetSummary {
  totalExpenses: number;
  essential: number;
  discretionary: number;
  net: number;
  savingsRate: number;
  needsShare: number;
  wantsShare: number;
}

export interface AllocationRow {
  id: string;
  label: string;
  value: number;
  weight: number; // percent
  target: number; // percent
  drift: number; // percentage points
}

export interface RebalanceAction {
  id: string;
  label: string;
  action: 'buy' | 'sell' | 'hold';
  amount: number;
}

export interface PersistedEnvelope<T> {
  schemaVersion: number;
  updatedAt: string;
  data: T;
}
