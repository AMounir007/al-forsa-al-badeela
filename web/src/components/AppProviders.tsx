'use client';

import { useEffect, type ReactNode } from 'react';
import { useStore } from '@/store';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ThemeToggle } from '@/components/ThemeToggle';
import { FinancialDisclaimer } from '@/components/FinancialDisclaimer';
import { PwaBar } from '@/components/pwa/PwaBar';

const TEXT = {
  ar: { name: 'الفرصة البديلة', skip: 'تخطَّ إلى المحتوى' },
  en: { name: 'Al-Forsa Al-Badeela', skip: 'Skip to content' },
} as const;

/** Hydrates the persisted store, syncs <html lang/dir/class>, and renders header + permanent footer. */
export function AppProviders({ children }: { children: ReactNode }) {
  const hydrated = useStore((s) => s.hydrated);
  const settings = useStore((s) => s.settings);
  const { locale, theme } = settings;

  useEffect(() => {
    void useStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches);
      const el = document.documentElement;
      el.lang = locale;
      el.dir = locale === 'ar' ? 'rtl' : 'ltr';
      el.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#0f766e');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [locale, theme]);

  const t = TEXT[locale];

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:p-2 focus:text-primary-fg"
      >
        {t.skip}
      </a>
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 p-3">
          <p className="text-lg font-bold">{t.name}</p>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-4">
        <PwaBar />
        {hydrated ? children : <div className="h-64 animate-pulse rounded-2xl bg-border/40" aria-hidden />}
      </main>

      <footer className="mx-auto w-full max-w-5xl p-4">
        <FinancialDisclaimer />
      </footer>
    </div>
  );
}
