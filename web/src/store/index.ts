'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { SCHEMA_VERSION, STORAGE_KEY } from '@/constants/limits';
import { dataSchema, type PersistedData } from '@/validation/schemas';
import type { AppSettings, BudgetPlan, CompareState, Holding, OpportunityScenario } from '@/types';

export const uid = () => Math.random().toString(36).slice(2, 10);

export const defaultSettings: AppSettings = {
  locale: 'ar',
  theme: 'system',
  currency: 'EGP',
  inflationRate: 0.1,
};

const defaults = (): PersistedData => ({
  settings: defaultSettings,
  budget: {
    monthlyIncome: 20000,
    expenses: [
      { id: 'e1', label: 'rent', amount: 6000, essential: true },
      { id: 'e2', label: 'food', amount: 4000, essential: true },
      { id: 'e3', label: 'entertainment', amount: 2000, essential: false },
    ],
  },
  opportunity: { monthlySpend: 1000, years: 10, expectedReturn: 0.12 },
  compare: {
    years: 10,
    options: [
      { id: 'o1', label: 'A', initial: 10000, monthlyContribution: 1000, expectedReturn: 0.08, feeRate: 0.005 },
      { id: 'o2', label: 'B', initial: 10000, monthlyContribution: 1000, expectedReturn: 0.14, feeRate: 0.02 },
    ],
  },
  holdings: [
    { id: 'h1', label: 'Stocks', assetClass: 'stocks', currentValue: 50000, targetWeight: 50, expectedReturn: 0.14 },
    { id: 'h2', label: 'Gold', assetClass: 'gold', currentValue: 30000, targetWeight: 20, expectedReturn: 0.08 },
    { id: 'h3', label: 'Cash', assetClass: 'cash', currentValue: 20000, targetWeight: 30, expectedReturn: 0.05 },
  ],
});

interface Store extends PersistedData {
  hydrated: boolean;
  setSettings: (p: Partial<AppSettings>) => void;
  setBudget: (b: BudgetPlan) => void;
  setOpportunity: (o: OpportunityScenario) => void;
  setCompare: (c: CompareState) => void;
  setHoldings: (h: Holding[]) => void;
  importData: (raw: unknown) => boolean;
  reset: () => void;
}

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...defaults(),
      hydrated: false,
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      setBudget: (budget) => set({ budget }),
      setOpportunity: (opportunity) => set({ opportunity }),
      setCompare: (compare) => set({ compare }),
      setHoldings: (holdings) => set({ holdings }),
      importData: (raw) => {
        const r = dataSchema.safeParse(raw);
        if (r.success) set(r.data);
        return r.success;
      },
      reset: () => set(defaults()),
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        settings: s.settings,
        budget: s.budget,
        opportunity: s.opportunity,
        compare: s.compare,
        holdings: s.holdings,
      }),
      migrate: (persisted) => persisted as Store,
      merge: (persisted, current) => {
        const r = dataSchema.safeParse(persisted);
        return r.success ? { ...current, ...r.data } : current;
      },
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);
