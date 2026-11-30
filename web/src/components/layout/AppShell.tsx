'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Calculator, GitCompare, Home, PieChart, Settings, Wallet } from 'lucide-react';
import { useStore } from '@/store';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';
import { PwaBar } from '@/components/pwa/PwaBar';
import type { DictKey } from '@/i18n/ar';

const NAV: { href: string; key: DictKey; Icon: typeof Home }[] = [
  { href: '/', key: 'nav.home', Icon: Home },
  { href: '/budget/', key: 'nav.budget', Icon: Wallet },
  { href: '/opportunity-cost/', key: 'nav.opportunity', Icon: Calculator },
  { href: '/compare/', key: 'nav.compare', Icon: GitCompare },
  { href: '/portfolio/', key: 'nav.portfolio', Icon: PieChart },
  { href: '/settings/', key: 'nav.settings', Icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useStore((s) => s.hydrated);
  const { locale, theme } = useStore((s) => s.settings);
  const { t } = useI18n();
  const path = usePathname();

  useEffect(() => {
    useStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    const apply = () => {
      const dark =
        theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
      const el = document.documentElement;
      el.lang = locale;
      el.dir = locale === 'ar' ? 'rtl' : 'ltr';
      el.classList.toggle('dark', dark);
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', dark ? '#020617' : '#0f766e');
    };
    apply();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [locale, theme]);

  const isActive = (href: string) =>
    href === '/' ? path === '/' : path.startsWith(href.replace(/\/$/, ''));

  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:p-2 focus:text-primary-fg"
      >
        {t('app.skip')}
      </a>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface md:static md:inset-auto md:w-56 md:shrink-0 md:border-e md:border-t-0"
      >
        <p className="hidden p-4 text-lg font-bold md:block">{t('app.name')}</p>
        <ul className="flex justify-around md:flex-col md:gap-1 md:p-2">
          {NAV.map(({ href, key, Icon }) => (
            <li key={href} className="flex-1 md:flex-none">
              <Link
                href={href}
                aria-current={isActive(href) ? 'page' : undefined}
                className={cn(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-sm',
                  isActive(href) ? 'text-primary font-semibold' : 'text-muted',
                )}
              >
                <Icon size={20} aria-hidden />
                {t(key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex-1 pb-20 md:pb-0">
        <header className="border-b border-border p-4 md:hidden">
          <p className="font-bold">{t('app.name')}</p>
        </header>
        <main id="main" className="mx-auto max-w-3xl space-y-4 p-4">
          <PwaBar />
          {hydrated ? children : <div className="h-40 animate-pulse rounded-2xl bg-border/40" aria-hidden />}
          <p className="pt-4 text-center text-xs text-muted">{t('app.disclaimer')}</p>
        </main>
      </div>
    </div>
  );
}
