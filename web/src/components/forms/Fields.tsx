'use client';

import { useEffect, useId, useState } from 'react';
import { parseNumber } from '@/validation/parse';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/cn';

interface Props {
  label: string;
  value: number;
  onChange: (v: number) => void;
  /** Display multiplier, e.g. 100 for decimal rates shown as percent. */
  scale?: number;
  min?: number;
  max?: number;
  hint?: string;
  className?: string;
}

export function NumberField({ label, value, onChange, scale = 1, min = 0, max, hint, className }: Props) {
  const id = useId();
  const { tk } = useI18n();
  const shown = Math.round(value * scale * 1e6) / 1e6;
  const [text, setText] = useState(String(shown));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const parsed = parseNumber(text);
    if (parsed === null || parsed !== shown) setText(String(shown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  const handle = (raw: string) => {
    setText(raw);
    const n = parseNumber(raw);
    if (n === null) return setError('err.invalid_number');
    if (n < min) return setError(min >= 0 ? 'err.negative' : 'err.rate_range');
    if (max !== undefined && n > max) return setError('err.too_large');
    setError(null);
    onChange(n / scale);
  };

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        inputMode="decimal"
        dir="ltr"
        value={text}
        onChange={(e) => handle(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
        className="min-h-11 rounded-lg border border-border bg-surface px-3 text-start"
      />
      {hint && !error && (
        <p id={`${id}-h`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} role="alert" className="text-xs text-negative">
          {tk(error)}
        </p>
      )}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        value={value}
        maxLength={60}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 rounded-lg border border-border bg-surface px-3"
      />
    </div>
  );
}
