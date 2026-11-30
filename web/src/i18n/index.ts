'use client';

import { ar, type DictKey } from './ar';
import { en } from './en';
import { useStore } from '@/store';
import type { CurrencyCode, Locale } from '@/types';

const dicts: Record<Locale, Record<DictKey, string>> = { ar, en };

export function useI18n() {
  const locale = useStore((s) => s.settings.locale);
  const currency = useStore((s) => s.settings.currency);
  const t = (k: DictKey) => dicts[locale][k] ?? k;
  return {
    locale,
    t,
    /** Dictionary lookup tolerant of dynamic keys (e.g. engine message keys). */
    tk: (k: string) => dicts[locale][k as DictKey] ?? k,
    money: (n: number, c: CurrencyCode = currency) => formatMoney(n, locale, c),
    num: (n: number, digits = 1) => formatNumber(n, locale, digits),
    pct: (n: number, digits = 1) => formatPercent(n, locale, digits),
  };
}

const tag = (l: Locale) => (l === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US');

export function formatMoney(n: number, l: Locale, c: CurrencyCode) {
  return new Intl.NumberFormat(tag(l), {
    style: 'currency',
    currency: c,
    maximumFractionDigits: 0,
  }).format(n);
}
export function formatNumber(n: number, l: Locale, digits = 1) {
  return new Intl.NumberFormat(tag(l), { maximumFractionDigits: digits }).format(n);
}
/** n is a decimal (0.07 = 7%). */
export function formatPercent(n: number, l: Locale, digits = 1) {
  return new Intl.NumberFormat(tag(l), { style: 'percent', maximumFractionDigits: digits }).format(n);
}
