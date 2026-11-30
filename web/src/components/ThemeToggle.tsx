'use client';

import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '@/store';

const LABEL = {
  ar: { toDark: 'التبديل إلى الوضع الداكن', toLight: 'التبديل إلى الوضع الفاتح' },
  en: { toDark: 'Switch to dark mode', toLight: 'Switch to light mode' },
} as const;

/** Light/dark toggle. The choice is persisted in localStorage through the store. */
export function ThemeToggle() {
  const theme = useStore((s) => s.settings.theme);
  const locale = useStore((s) => s.settings.locale);
  const setSettings = useStore((s) => s.setSettings);
  const [systemDark, setSystemDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const isDark = theme === 'dark' || (theme === 'system' && systemDark);
  const l = LABEL[locale];

  return (
    <button
      type="button"
      onClick={() => setSettings({ theme: isDark ? 'light' : 'dark' })}
      aria-pressed={isDark}
      aria-label={isDark ? l.toLight : l.toDark}
      title={isDark ? l.toLight : l.toDark}
      className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-surface"
    >
      {isDark ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
    </button>
  );
}
