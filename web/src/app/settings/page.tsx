'use client';

import { useRef, useState } from 'react';
import { useStore } from '@/store';
import { useI18n } from '@/i18n';
import { Button, Card } from '@/components/ui';
import { NumberField } from '@/components/forms/Fields';
import type { CurrencyCode, ThemeMode } from '@/types';
import type { DictKey } from '@/i18n/ar';

const CURRENCIES: CurrencyCode[] = ['EGP', 'SAR', 'AED', 'KWD', 'USD', 'EUR'];
const THEMES: { v: ThemeMode; k: DictKey }[] = [
  { v: 'light', k: 'set.light' },
  { v: 'dark', k: 'set.dark' },
  { v: 'system', k: 'set.system' },
];

export default function SettingsPage() {
  const { t } = useI18n();
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const importData = useStore((s) => s.importData);
  const reset = useStore((s) => s.reset);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');

  const doExport = () => {
    const { settings, budget, opportunity, compare, holdings } = useStore.getState();
    const blob = new Blob([JSON.stringify({ settings, budget, opportunity, compare, holdings }, null, 2)], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'al-forsa-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const doImport = async (f: File) => {
    try {
      setMsg(importData(JSON.parse(await f.text())) ? t('set.importOk') : t('set.importFail'));
    } catch {
      setMsg(t('set.importFail'));
    }
  };

  const select = 'min-h-11 rounded-lg border border-border bg-surface px-3';

  return (
    <>
      <h1 className="text-2xl font-bold">{t('set.title')}</h1>
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="lang" className="text-sm font-medium">{t('set.language')}</label>
            <select id="lang" className={select} value={settings.locale} onChange={(e) => setSettings({ locale: e.target.value as 'ar' | 'en' })}>
              <option value="ar">العربية</option>
              <option value="en">English</option>
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="theme" className="text-sm font-medium">{t('set.theme')}</label>
            <select id="theme" className={select} value={settings.theme} onChange={(e) => setSettings({ theme: e.target.value as ThemeMode })}>
              {THEMES.map((x) => (
                <option key={x.v} value={x.v}>{t(x.k)}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="cur" className="text-sm font-medium">{t('common.currency')}</label>
            <select id="cur" className={select} value={settings.currency} onChange={(e) => setSettings({ currency: e.target.value as CurrencyCode })}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <NumberField
            label={t('set.inflation')}
            value={settings.inflationRate}
            scale={100}
            min={-50}
            max={100}
            onChange={(v) => setSettings({ inflationRate: v })}
          />
        </div>
      </Card>

      <Card title={t('set.data')}>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={doExport}>{t('set.export')}</Button>
          <Button variant="ghost" onClick={() => file.current?.click()}>{t('set.import')}</Button>
          <Button variant="danger" onClick={reset}>{t('set.reset')}</Button>
          <input
            ref={file}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])}
          />
        </div>
        <p role="status" className="mt-2 text-sm">{msg}</p>
      </Card>
    </>
  );
}
