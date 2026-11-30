export const LIMITS = {
  maxYears: 60,
  minYears: 1,
  minRate: -0.5,
  maxRate: 1,
  maxAmount: 1_000_000_000_000,
  maxLabel: 60,
  maxItems: 30,
} as const;

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'afb-store';
