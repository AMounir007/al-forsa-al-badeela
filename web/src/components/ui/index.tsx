import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Card({
  title,
  children,
  className,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-2xl border border-border bg-surface p-4 shadow-sm', className)}>
      {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, tone }: { label: string; value: string; tone?: 'pos' | 'neg' }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="text-xs text-muted">{label}</p>
      <p
        className={cn(
          'mt-1 text-lg font-bold',
          tone === 'pos' && 'text-positive',
          tone === 'neg' && 'text-negative',
        )}
      >
        <bdi>{value}</bdi>
      </p>
    </div>
  );
}

export function Button({
  variant = 'primary',
  className,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium',
        variant === 'primary' && 'bg-primary text-primary-fg',
        variant === 'ghost' && 'border border-border',
        variant === 'danger' && 'border border-negative text-negative',
        className,
      )}
    />
  );
}
