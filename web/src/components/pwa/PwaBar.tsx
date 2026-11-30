'use client';

import { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useI18n } from '@/i18n';
import { Button } from '@/components/ui';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

export function PwaBar() {
  const { t } = useI18n();
  const [online, setOnline] = useState(true);
  const [evt, setEvt] = useState<InstallEvent | null>(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const bip = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    window.addEventListener('beforeinstallprompt', bip);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      window.removeEventListener('beforeinstallprompt', bip);
    };
  }, []);

  return (
    <div className="flex flex-col gap-2">
      {!online && (
        <p role="status" className="flex items-center gap-2 rounded-lg bg-surface p-2 text-sm border border-border">
          <WifiOff size={16} aria-hidden /> {t('common.offline')}
        </p>
      )}
      {evt && (
        <Button
          onClick={async () => {
            await evt.prompt();
            setEvt(null);
          }}
        >
          <Download size={16} aria-hidden /> {t('common.install')}
        </Button>
      )}
    </div>
  );
}
