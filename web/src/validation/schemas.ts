import { z } from 'zod';
import { LIMITS } from '@/constants/limits';

const amount = z.number().finite().min(0, 'err.negative').max(LIMITS.maxAmount, 'err.too_large');
const rate = z.number().finite().min(LIMITS.minRate, 'err.rate_range').max(LIMITS.maxRate, 'err.rate_range');
const label = z.string().max(LIMITS.maxLabel);
const id = z.string().min(1).max(64);

export const settingsSchema = z.object({
  locale: z.enum(['ar', 'en']),
  theme: z.enum(['light', 'dark', 'system']),
  currency: z.enum(['EGP', 'SAR', 'AED', 'KWD', 'USD', 'EUR']),
  inflationRate: rate,
});

export const budgetSchema = z.object({
  monthlyIncome: amount,
  expenses: z
    .array(z.object({ id, label, amount, essential: z.boolean() }))
    .max(LIMITS.maxItems),
});

export const opportunitySchema = z.object({
  monthlySpend: amount,
  years: z.number().int().min(LIMITS.minYears, 'err.years_range').max(LIMITS.maxYears, 'err.years_range'),
  expectedReturn: rate,
});

export const compareSchema = z.object({
  years: z.number().int().min(LIMITS.minYears).max(LIMITS.maxYears),
  options: z
    .array(
      z.object({
        id,
        label,
        initial: amount,
        monthlyContribution: amount,
        expectedReturn: rate,
        feeRate: z.number().min(0).max(0.2),
      }),
    )
    .max(6),
});

export const portfolioSchema = z.array(
  z.object({
    id,
    label,
    assetClass: z.enum(['cash', 'gold', 'realEstate', 'stocks', 'bonds', 'funds', 'crypto', 'custom']),
    currentValue: amount,
    targetWeight: z.number().min(0).max(100),
    expectedReturn: rate,
  }),
).max(LIMITS.maxItems);

/** Validates an imported/hydrated payload; returns only valid slices. */
export const dataSchema = z.object({
  settings: settingsSchema,
  budget: budgetSchema,
  opportunity: opportunitySchema,
  compare: compareSchema,
  holdings: portfolioSchema,
});
export type PersistedData = z.infer<typeof dataSchema>;
