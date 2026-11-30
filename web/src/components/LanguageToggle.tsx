'use client';

import { Languages } from 'lucide-react';
import { useStore } from '@/store';

/** Arabic (default, RTL) <-> English (LTR). The document dir/lang update is handled by AppProviders. */
export function LanguageToggle() {
  const locale = useStore((s) => s.settings.locale);
  const setSettings = useStore((s) => s.setSettings);
  const next = locale === 'ar' ? 'en' : 'ar';

  return (
    <button
      type="button"
      onClick={() => setSettings({ locale: next })}
      lang={next}
      aria-label={next === 'en' ? 'Switch language to English' : 'التبديل إلى اللغة العربية'}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm font-medium"
    >
      <Languages size={18} aria-hidden />
      {next === 'en' ? 'English' : 'العربية'}
    </button>
  );
}
