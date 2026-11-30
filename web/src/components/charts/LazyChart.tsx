'use client';

import dynamic from 'next/dynamic';
import { useI18n } from '@/i18n';

const Chart = dynamic(() => import('./ProjectionChart'), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-xl bg-border/40" aria-hidden />,
});

export function LazyChart(props: React.ComponentProps<typeof Chart>) {
  const { t } = useI18n();
  if (props.data.length === 0) return <p className="text-muted">{t('common.empty')}</p>;
  return <Chart {...props} />;
}
