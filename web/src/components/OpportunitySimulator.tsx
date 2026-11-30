'use client';

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Info, ShieldCheck } from 'lucide-react';
import {
  analyzePortfolio,
  inflationAdjustedReturn,
  projectGrowth,
  worstCaseReturn,
} from '@/lib/financeEngine';
import {
  DATA_DISCLAIMER,
  DEFAULT_INFLATION_RATE,
  EGYPT_ASSETS,
  INFLATION_SENSITIVITY_LABELS,
  RISK_LABELS,
  getAssetById,
  historicalCAGR,
} from '@/data/egyptMarketData';
import { useI18n } from '@/i18n';
import { parseNumber } from '@/validation/parse';
import { cn } from '@/lib/cn';
import type { Asset, PortfolioPosition } from '@/types/finance';

/* --------------------------------- Public API ------------------------------- */

export type RiskProfile = 'conservative' | 'balanced' | 'growth';

export interface OpportunitySimulatorProps {
  /** Monthly contribution (EGP) pushed from the page, e.g. from BudgetOptimizer. */
  monthlyContribution?: number;
  initialLumpSum?: number;
  initialYears?: number;
  initialInflation?: number;
  initialRiskProfile?: RiskProfile;
  className?: string;
}

/* ----------------------------- Illustrative profiles ------------------------ */

/** Illustration weights only. They are assumptions for the educational simulation, not advice. */
const PROFILE_WEIGHTS: Record<RiskProfile, Record<string, number>> = {
  conservative: { 't-bills': 0.35, 'bank-certificates': 0.25, sukuk: 0.15, 'gold-21k': 0.15, 'egx-consumer': 0.1 },
  balanced: {
    't-bills': 0.15, sukuk: 0.15, mudarabah: 0.1, 'gold-21k': 0.2,
    'egx-consumer': 0.1, 'egx-healthcare': 0.1, 'egx-banking': 0.1, 'egx-real-estate': 0.1,
  },
  growth: {
    'egx-banking': 0.15, 'egx-real-estate': 0.2, 'egx-chemicals': 0.15, 'egx-consumer': 0.1,
    'egx-healthcare': 0.1, 'gold-21k': 0.15, silver: 0.05, 'islamic-funds': 0.1,
  },
};

const HALAL_FALLBACK = ['sukuk', 'mudarabah', 'gold-21k', 'egx33-shariah'];

const isEligible = (a: Asset, halalOnly: boolean) => !halalOnly || (a.shariahCompliant && !a.interestBased);

/** Removes ineligible assets and renormalises remaining weights to 100%. */
function buildAllocation(profile: RiskProfile, halalOnly: boolean): { id: string; weight: number }[] {
  const base = Object.entries(PROFILE_WEIGHTS[profile])
    .map(([id, w]) => ({ id, w, asset: getAssetById(id) }))
    .filter((x): x is { id: string; w: number; asset: Asset } => !!x.asset && isEligible(x.asset, halalOnly));
  let total = base.reduce((s, x) => s + x.w, 0);
  if (total <= 0) {
    const fb = HALAL_FALLBACK.filter((id) => getAssetById(id));
    return fb.map((id) => ({ id, weight: 1 / fb.length }));
  }
  total = base.reduce((s, x) => s + x.w, 0);
  return base.map((x) => ({ id: x.id, weight: x.w / total }));
}

/* ---------------------------------- Strings --------------------------------- */

type Loc = 'ar' | 'en';
const S = {
  title: { ar: 'محرك الفرصة البديلة', en: 'Alternative Opportunity Engine' },
  badge: { ar: 'محاكاة تعليمية', en: 'Educational Simulation' },
  subtitle: {
    ar: 'توضيح لما قد يحدث لأموالك تحت افتراضات محددة. هذه محاكاة تعليمية وليست توصية استثمارية.',
    en: 'An illustration of what could happen to your money under stated assumptions. This is an educational simulation, not an investment recommendation.',
  },
  inputs: { ar: 'الافتراضات', en: 'Assumptions' },
  lumpSum: { ar: 'رأس المال الحالي (دفعة واحدة)', en: 'Lump sum capital' },
  monthly: { ar: 'المساهمة الشهرية', en: 'Monthly contribution' },
  horizon: { ar: 'مدة المحاكاة (1–10 سنوات)', en: 'Simulation horizon (1–10 years)' },
  inflation: { ar: 'افتراض التضخم السنوي (%)', en: 'Inflation assumption (%)' },
  years: { ar: 'سنوات', en: 'years' },
  year: { ar: 'السنة', en: 'Year' },
  profile: { ar: 'ملف المخاطر (افتراض)', en: 'Risk profile (assumption)' },
  conservative: { ar: 'متحفظ', en: 'Conservative' },
  balanced: { ar: 'متوازن', en: 'Balanced' },
  growth: { ar: 'نمو', en: 'Growth' },
  halal: { ar: 'وضع الاستثمار الحلال فقط', en: 'Halal-only investment mode' },
  halalHint: {
    ar: 'يستبعد الأصول القائمة على الفائدة وغير المتوافقة مع الشريعة ويعيد حساب التوزيع والعائد والمخاطر.',
    en: 'Removes interest-based and non-compliant assets, then recalculates allocation, return and risk.',
  },
  slider: { ar: 'شريط التمرير', en: 'slider' },
  invalidNumber: { ar: 'أدخل رقماً صحيحاً.', en: 'Enter a valid number.' },
  negativeNumber: { ar: 'يجب ألا تكون القيمة سالبة.', en: 'Value must not be negative.' },
  cannotCalc: { ar: 'تعذر الحساب: راجع الافتراضات.', en: 'Cannot calculate: review the assumptions.' },
  projected: { ar: 'القيمة المتوقعة (توضيح)', en: 'Projected value (illustration)' },
  realValue: { ar: 'القيمة بعد التضخم', en: 'Inflation-adjusted value' },
  contributions: { ar: 'إجمالي المساهمات', en: 'Total contributions' },
  expReturn: { ar: 'العائد المتوقع للمحفظة (افتراض)', en: 'Portfolio expected return (assumption)' },
  volatility: { ar: 'تذبذب المحفظة (افتراض)', en: 'Portfolio volatility (assumption)' },
  passive: { ar: 'ما يعادل دخلاً شهرياً (توضيح)', en: 'Passive income equivalent (illustration)' },
  passiveSub: {
    ar: 'القيمة الحقيقية × العائد الحقيقي المفترض ÷ 12، بقوة شرائية اليوم.',
    en: 'Real value × assumed real return ÷ 12, in today’s purchasing power.',
  },
  perMonth: { ar: 'شهرياً', en: 'per month' },
  chartIdle: { ar: 'سيناريو النقد المعطل', en: 'Idle cash scenario' },
  chartReal: { ar: 'النقد المعطل بعد التضخم', en: 'Idle cash after inflation' },
  chartAssets: { ar: 'مقارنة أصل واحد (توضيح)', en: 'Single asset comparison (illustration)' },
  chartPortfolio: { ar: 'توضيح المحفظة المتنوعة', en: 'Diversified portfolio illustration' },
  idleCash: { ar: 'نقد معطل (اسمي)', en: 'Idle cash (nominal)' },
  idleReal: { ar: 'نقد معطل (حقيقي)', en: 'Idle cash (real)' },
  portfolioNominal: { ar: 'المحفظة (اسمي)', en: 'Portfolio (nominal)' },
  portfolioReal: { ar: 'المحفظة (حقيقي)', en: 'Portfolio (real)' },
  contributed: { ar: 'المساهمات', en: 'Contributions' },
  nominalShort: { ar: 'اسمي', en: 'Nominal' },
  realShort: { ar: 'حقيقي', en: 'Real' },
  showTable: { ar: 'عرض البيانات كجدول', en: 'Show data as table' },
  allocation: { ar: 'جدول توزيع الأصول (توضيح)', en: 'Asset allocation table (illustration)' },
  asset: { ar: 'الأصل', en: 'Asset' },
  weight: { ar: 'الوزن', en: 'Weight' },
  amount: { ar: 'المبلغ الأولي', en: 'Initial amount' },
  assumedReturn: { ar: 'العائد المفترض', en: 'Assumed return' },
  historical: { ar: 'سيناريو تاريخي (CAGR)', en: 'Historical scenario (CAGR)' },
  vol: { ar: 'التذبذب', en: 'Volatility' },
  risk: { ar: 'المخاطر', en: 'Risk' },
  shariah: { ar: 'شرعي', en: 'Shariah' },
  interest: { ar: 'فائدة', en: 'Interest' },
  yes: { ar: 'نعم', en: 'Yes' },
  no: { ar: 'لا', en: 'No' },
  shariahNotes: { ar: 'ملاحظات شرعية', en: 'Shariah notes' },
  riskNotes: { ar: 'ملاحظات المخاطر', en: 'Risk notes' },
  volWarn: { ar: 'تحذير التذبذب', en: 'Volatility warning' },
  noteHalalOn: {
    ar: 'وضع الحلال مفعّل: استُبعدت الأصول القائمة على الفائدة وغير المتوافقة. هذا فرز مبدئي للأصول، ويلزم الرجوع لجهة شرعية معتمدة، ويجب فحص كل شركة وصندوق على حدة.',
    en: 'Halal mode is on: interest-based and non-compliant assets were removed. This is a preliminary asset screen; consult a qualified Shariah authority and screen each company and fund individually.',
  },
  noteHalalOff: {
    ar: 'وضع الحلال متوقف: قد يتضمن التوزيع أصولاً قائمة على الفائدة أو غير متوافقة مع الشريعة. فعّل الوضع الحلال لاستبعادها.',
    en: 'Halal mode is off: the allocation may include interest-based or non-compliant assets. Turn halal mode on to remove them.',
  },
  noteInterestShare: { ar: 'نسبة الأصول القائمة على الفائدة في التوزيع', en: 'Interest-based share of the allocation' },
  noteShariahShare: { ar: 'نسبة الأصول المتوافقة', en: 'Share flagged as compliant' },
  noteRisk1: {
    ar: 'العوائد والتذبذب افتراضات تقريبية مبنية على بيانات تعليمية، وليست أرقاماً رسمية ولا تنبؤات.',
    en: 'Returns and volatility are rough assumptions based on educational data, not official figures or forecasts.',
  },
  noteRisk2: {
    ar: 'الأداء التاريخي لا يضمن النتائج المستقبلية، وقد تختلف النتائج الفعلية كثيراً، وقد تخسر جزءاً من رأس المال.',
    en: 'Historical performance does not guarantee future results; actual outcomes can differ widely and capital can be lost.',
  },
  noteRisk3: {
    ar: 'تفترض المحاكاة عائداً ثابتاً سنوياً بلا ضرائب ولا رسوم ولا فروق أسعار، وهذا تبسيط.',
    en: 'The simulation assumes a constant annual return with no taxes, fees or spreads; this is a simplification.',
  },
  noteLiquidity: { ar: 'أصول منخفضة السيولة قد يصعب بيعها بسرعة', en: 'Low-liquidity assets may be hard to sell quickly' },
  noteInflation: { ar: 'أصول حساسة للتضخم قد يتآكل عائدها الحقيقي', en: 'Inflation-sensitive assets may see real returns erode' },
  volLow: {
    ar: 'التذبذب المفترض منخفض نسبياً، لكن لا يعني غياب المخاطر.',
    en: 'Assumed volatility is relatively low, which does not mean the absence of risk.',
  },
  volMid: {
    ar: 'تذبذب متوسط: قد تتغير قيمة المحفظة بشكل ملحوظ من سنة لأخرى.',
    en: 'Moderate volatility: portfolio value may swing noticeably from year to year.',
  },
  volHigh: {
    ar: 'تذبذب مرتفع: قد تشهد المحفظة هبوطاً حاداً في بعض السنوات.',
    en: 'High volatility: the portfolio may see sharp declines in some years.',
  },
  volWorst: {
    ar: 'سيناريو سلبي افتراضي (تقريباً 95%): عائد سنوي قدره',
    en: 'Illustrative adverse scenario (approx. 95%): annual return of',
  },
  inflationDrag: {
    ar: 'النقد المعطل يفقد من قوته الشرائية بسبب افتراض التضخم:',
    en: 'Idle cash loses purchasing power under the inflation assumption:',
  },
  disclaimer: {
    ar: 'محاكاة تعليمية وليست نصيحة أو توصية استثمارية. لا يوجد أي ضمان للنتائج.',
    en: 'Educational simulation, not financial advice or an investment recommendation. No outcome is guaranteed.',
  },
} as const;

/* ----------------------------- Slider + number input ------------------------ */

function NumberSlider({
  label, value, onChange, min = 0, max, step, format, loc, suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max: number;
  step: number;
  format: (n: number) => string;
  loc: Loc;
  suffix?: string;
}) {
  const id = useId();
  const focused = useRef(false);
  const [text, setText] = useState(String(value));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!focused.current) {
      setText(String(value));
      setError(null);
    }
  }, [value]);

  const onText = (raw: string) => {
    setText(raw);
    const n = parseNumber(raw);
    if (n === null) return setError(S.invalidNumber[loc]);
    if (n < min) return setError(S.negativeNumber[loc]);
    setError(null);
    onChange(n);
  };

  const sliderMax = Math.max(max, value);

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${id}-n`} className="text-sm font-medium">{label}</label>
        <span className="text-xs text-muted" aria-hidden><bdi>{format(value)}{suffix ?? ''}</bdi></span>
      </div>
      <input
        id={`${id}-n`}
        type="text"
        inputMode="decimal"
        dir="ltr"
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          setText(String(value));
          setError(null);
        }}
        onChange={(e) => onText(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined}
        className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-start"
      />
      {error && <p id={`${id}-e`} role="alert" className="mt-1 text-xs text-negative">{error}</p>}
      <input
        type="range"
        min={min}
        max={sliderMax}
        step={step}
        value={Math.min(Math.max(value, min), sliderMax)}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${label} — ${S.slider[loc]}`}
        aria-valuetext={`${format(value)}${suffix ?? ''}`}
        className="mt-3 h-6 w-full cursor-pointer accent-[rgb(var(--primary))]"
      />
    </div>
  );
}

/* --------------------------------- Subviews -------------------------------- */

function Card({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'pos' | 'neg' | 'warn' }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <p
        className={cn(
          'mt-1 text-xl font-bold',
          tone === 'pos' && 'text-positive',
          tone === 'neg' && 'text-negative',
          tone === 'warn' && 'text-amber-600 dark:text-amber-400',
        )}
      >
        <bdi>{value}</bdi>
      </p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
const DASH = ['0', '6 3', '2 3', '10 3 2 3'];

type Row = Record<string, number | string>;

function ChartShell({
  title, summary, children, table, loc,
}: {
  title: string;
  summary: string;
  children: React.ReactNode;
  table: { headers: string[]; rows: (string | number)[][] };
  loc: Loc;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="mb-2 font-semibold">{title}</h3>
      <div role="img" aria-label={summary} className="h-64 w-full" dir="ltr">{children}</div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="mt-2 min-h-11 text-sm text-primary underline"
      >
        {S.showTable[loc]}
      </button>
      {open && (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>{table.headers.map((h) => <th key={h} scope="col" className="p-1 text-start">{h}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  {r.map((c, j) =>
                    j === 0 ? (
                      <th key={j} scope="row" className="p-1 text-start font-normal"><bdi>{c}</bdi></th>
                    ) : (
                      <td key={j} className="p-1"><bdi>{c}</bdi></td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LineCard({
  title, data, series, money, compact, loc,
}: {
  title: string;
  data: Row[];
  series: { key: string; name: string }[];
  money: (n: number) => string;
  compact: (n: number) => string;
  loc: Loc;
}) {
  const last = data[data.length - 1];
  const summary = `${title}: ${series.map((s) => `${s.name} ${money(Number(last?.[s.key] ?? 0))}`).join('، ')}`;
  return (
    <ChartShell
      title={title}
      summary={summary}
      loc={loc}
      table={{
        headers: [S.year[loc], ...series.map((s) => s.name)],
        rows: data.map((r) => [r.year as number, ...series.map((s) => money(Number(r[s.key])))]),
      }}
    >
      <ResponsiveContainer>
        <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid strokeOpacity={0.2} />
          <XAxis dataKey="year" />
          <YAxis tickFormatter={compact} width={52} />
          <Tooltip formatter={(v: number) => money(v)} labelFormatter={(l) => `${S.year[loc]} ${l}`} />
          <Legend />
          {series.map((s, i) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.name}
              stroke={COLORS[i % 4]}
              strokeDasharray={DASH[i % 4]}
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

/* ---------------------------------- Component ------------------------------- */

export default function OpportunitySimulator({
  monthlyContribution,
  initialLumpSum = 50000,
  initialYears = 10,
  initialInflation = DEFAULT_INFLATION_RATE,
  initialRiskProfile = 'balanced',
  className,
}: OpportunitySimulatorProps) {
  const { locale } = useI18n();
  const loc: Loc = locale === 'en' ? 'en' : 'ar';
  const tag = loc === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';

  const [lumpSum, setLumpSum] = useState(initialLumpSum);
  const [monthly, setMonthly] = useState(monthlyContribution ?? 2000);
  const [years, setYears] = useState(Math.min(10, Math.max(1, Math.round(initialYears))));
  const [inflation, setInflation] = useState(initialInflation);
  const [profile, setProfile] = useState<RiskProfile>(initialRiskProfile);
  const [halalOnly, setHalalOnly] = useState(false);
  const halalId = useId();

  useEffect(() => {
    if (typeof monthlyContribution === 'number' && Number.isFinite(monthlyContribution)) {
      setMonthly(Math.max(0, monthlyContribution));
    }
  }, [monthlyContribution]);

  const dv = useDeferredValue({ lumpSum, monthly, years, inflation, profile, halalOnly });

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(tag, { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
    return (n: number) => f.format(Number.isFinite(n) ? n : 0);
  }, [tag]);
  const pct = useMemo(() => {
    const f = new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 1 });
    return (n: number) => f.format(Number.isFinite(n) ? n : 0);
  }, [tag]);
  const plain = useMemo(() => {
    const f = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
    return (n: number) => f.format(n);
  }, [tag]);
  const compact = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n);

  const model = useMemo(() => {
    const alloc = buildAllocation(dv.profile, dv.halalOnly);
    const positions: PortfolioPosition[] = alloc.map((a) => ({ assetId: a.id, amount: a.weight * 100 }));
    const metrics = analyzePortfolio(positions, { inflationRate: dv.inflation });
    if (!metrics.ok) return null;
    const m = metrics.value;

    const base = { initialAmount: dv.lumpSum, monthlyContribution: dv.monthly, years: dv.years, inflationRate: dv.inflation };
    const portfolio = projectGrowth({ ...base, annualReturn: m.expectedReturn });
    const idle = projectGrowth({ ...base, annualReturn: 0 });
    if (!portfolio.ok || !idle.ok) return null;

    const eligible = EGYPT_ASSETS.filter((a) => isEligible(a, dv.halalOnly));
    const singles = eligible
      .map((a) => {
        const r = projectGrowth({ ...base, annualReturn: a.expectedReturn });
        return r.ok ? { asset: a, nominal: r.value.finalNominal, real: r.value.finalReal } : null;
      })
      .filter((x): x is { asset: Asset; nominal: number; real: number } => !!x);

    const rows = alloc.map((a) => {
      const asset = getAssetById(a.id) as Asset;
      return { asset, weight: a.weight, amount: dv.lumpSum * a.weight, hist: historicalCAGR(asset) };
    });

    const realReturn = inflationAdjustedReturn(m.expectedReturn, dv.inflation);
    const passive = (portfolio.value.finalReal * Math.max(0, realReturn)) / 12;

    return { m, portfolio: portfolio.value, idle: idle.value, singles, rows, realReturn, passive };
  }, [dv]);

  const profiles: { id: RiskProfile; label: string }[] = [
    { id: 'conservative', label: S.conservative[loc] },
    { id: 'balanced', label: S.balanced[loc] },
    { id: 'growth', label: S.growth[loc] },
  ];

  const lvl = (a: Asset) => RISK_LABELS[a.riskLevel][loc];

  return (
    <section aria-labelledby="os-title" className={cn('space-y-4', className)} dir={loc === 'ar' ? 'rtl' : 'ltr'}>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="os-title" className="text-2xl font-bold">{S.title[loc]}</h2>
          <span className="rounded-full border border-primary px-2 py-0.5 text-xs text-primary">{S.badge[loc]}</span>
        </div>
        <p className="text-muted">{S.subtitle[loc]}</p>
      </header>

      <form onSubmit={(e) => e.preventDefault()} aria-labelledby="os-inputs" className="rounded-2xl border border-border bg-surface p-4">
        <h3 id="os-inputs" className="mb-3 text-lg font-semibold">{S.inputs[loc]}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberSlider label={S.lumpSum[loc]} value={lumpSum} onChange={setLumpSum} max={2_000_000} step={1000} format={money} loc={loc} />
          <NumberSlider label={S.monthly[loc]} value={monthly} onChange={setMonthly} max={100_000} step={100} format={money} loc={loc} />
          <NumberSlider
            label={S.horizon[loc]}
            value={years}
            onChange={(v) => setYears(Math.min(10, Math.max(1, Math.round(v))))}
            min={1}
            max={10}
            step={1}
            format={plain}
            suffix={` ${S.years[loc]}`}
            loc={loc}
          />
          <NumberSlider
            label={S.inflation[loc]}
            value={Math.round(inflation * 1000) / 10}
            onChange={(v) => setInflation(Math.min(100, Math.max(0, v)) / 100)}
            max={60}
            step={0.5}
            format={(n) => String(n)}
            suffix="%"
            loc={loc}
          />
        </div>

        <fieldset className="mt-4">
          <legend className="mb-2 text-sm font-medium">{S.profile[loc]}</legend>
          <div className="grid grid-cols-3 gap-2">
            {profiles.map((p) => (
              <label
                key={p.id}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-2 text-center text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary',
                  profile === p.id ? 'border-primary bg-primary text-primary-fg' : 'border-border',
                )}
              >
                <input
                  type="radio"
                  name="risk-profile"
                  value={p.id}
                  checked={profile === p.id}
                  onChange={() => setProfile(p.id)}
                  className="sr-only"
                />
                {p.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-border p-3">
          <button
            type="button"
            role="switch"
            id={halalId}
            aria-checked={halalOnly}
            aria-describedby={`${halalId}-h`}
            onClick={() => setHalalOnly((h) => !h)}
            className={cn(
              'relative mt-0.5 h-7 w-12 shrink-0 rounded-full border border-border transition-colors',
              halalOnly ? 'bg-primary' : 'bg-border',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute top-0.5 size-6 rounded-full bg-white shadow transition-all',
                halalOnly ? 'end-0.5' : 'start-0.5',
              )}
            />
            <span className="sr-only">{S.halal[loc]}</span>
          </button>
          <div>
            <label htmlFor={halalId} className="flex items-center gap-1 text-sm font-medium">
              <ShieldCheck size={16} aria-hidden /> {S.halal[loc]}
            </label>
            <p id={`${halalId}-h`} className="text-xs text-muted">{S.halalHint[loc]}</p>
          </div>
        </div>
      </form>

      {!model ? (
        <p role="alert" className="text-negative">{S.cannotCalc[loc]}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-live="polite">
            <Card label={S.projected[loc]} value={money(model.portfolio.finalNominal)} tone="pos" />
            <Card label={S.realValue[loc]} value={money(model.portfolio.finalReal)} />
            <Card label={S.contributions[loc]} value={money(model.portfolio.totalContributed)} />
            <Card label={S.expReturn[loc]} value={pct(model.m.expectedReturn)} sub={`${S.realShort[loc]}: ${pct(model.realReturn)}`} />
            <Card
              label={S.volatility[loc]}
              value={pct(model.m.volatility)}
              tone={model.m.volatility > 0.2 ? 'neg' : model.m.volatility > 0.1 ? 'warn' : undefined}
            />
            <Card label={S.passive[loc]} value={`${money(model.passive)}`} sub={`${S.perMonth[loc]} — ${S.passiveSub[loc]}`} />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <LineCard
              title={S.chartIdle[loc]}
              loc={loc}
              money={money}
              compact={compact}
              data={model.idle.series.map((p, i) => ({
                year: p.year,
                idle: p.nominalValue,
                portfolio: model.portfolio.series[i].nominalValue,
              }))}
              series={[
                { key: 'idle', name: S.idleCash[loc] },
                { key: 'portfolio', name: S.portfolioNominal[loc] },
              ]}
            />
            <LineCard
              title={S.chartReal[loc]}
              loc={loc}
              money={money}
              compact={compact}
              data={model.idle.series.map((p) => ({ year: p.year, nominal: p.nominalValue, real: p.realValue }))}
              series={[
                { key: 'nominal', name: S.idleCash[loc] },
                { key: 'real', name: S.idleReal[loc] },
              ]}
            />
          </div>

          <ChartShell
            title={S.chartAssets[loc]}
            loc={loc}
            summary={`${S.chartAssets[loc]}: ${model.singles
              .map((s) => `${loc === 'ar' ? s.asset.arabicName : s.asset.englishName} ${money(s.nominal)}`)
              .join('، ')}`}
            table={{
              headers: [S.asset[loc], S.nominalShort[loc], S.realShort[loc]],
              rows: model.singles.map((s) => [
                loc === 'ar' ? s.asset.arabicName : s.asset.englishName,
                money(s.nominal),
                money(s.real),
              ]),
            }}
          >
            <ResponsiveContainer>
              <BarChart
                data={model.singles.map((s) => ({
                  name: loc === 'ar' ? s.asset.arabicName.split(' (')[0] : s.asset.englishName,
                  nominal: s.nominal,
                  real: s.real,
                }))}
                margin={{ left: 4, right: 12, top: 8, bottom: 40 }}
              >
                <CartesianGrid strokeOpacity={0.2} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-35} textAnchor="end" height={60} />
                <YAxis tickFormatter={compact} width={52} />
                <Tooltip formatter={(v: number) => money(v)} />
                <Legend verticalAlign="top" />
                <Bar dataKey="nominal" name={S.nominalShort[loc]} fill="var(--chart-1)" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                <Bar dataKey="real" name={S.realShort[loc]} fill="var(--chart-2)" isAnimationActive={false} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartShell>

          <LineCard
            title={S.chartPortfolio[loc]}
            loc={loc}
            money={money}
            compact={compact}
            data={model.portfolio.series.map((p) => ({
              year: p.year,
              nominal: p.nominalValue,
              real: p.realValue,
              contributed: p.totalContributed,
            }))}
            series={[
              { key: 'nominal', name: S.portfolioNominal[loc] },
              { key: 'real', name: S.portfolioReal[loc] },
              { key: 'contributed', name: S.contributed[loc] },
            ]}
          />

          <section aria-labelledby="os-alloc" className="rounded-2xl border border-border bg-surface p-4">
            <h3 id="os-alloc" className="mb-2 font-semibold">{S.allocation[loc]}</h3>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr>
                    {[S.asset, S.weight, S.amount, S.assumedReturn, S.historical, S.vol, S.risk, S.shariah, S.interest].map((h) => (
                      <th key={h.en} scope="col" className="p-1 text-start">{h[loc]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.rows.map((r) => (
                    <tr key={r.asset.id} className="border-t border-border">
                      <th scope="row" className="p-1 text-start font-normal">
                        {loc === 'ar' ? r.asset.arabicName : r.asset.englishName}
                      </th>
                      <td className="p-1"><bdi>{pct(r.weight)}</bdi></td>
                      <td className="p-1"><bdi>{money(r.amount)}</bdi></td>
                      <td className="p-1"><bdi>{pct(r.asset.expectedReturn)}</bdi></td>
                      <td className="p-1"><bdi>{r.hist === null ? '—' : pct(r.hist)}</bdi></td>
                      <td className="p-1"><bdi>{pct(r.asset.volatility)}</bdi></td>
                      <td className="p-1">{lvl(r.asset)}</td>
                      <td className="p-1">{r.asset.shariahCompliant ? `✓ ${S.yes[loc]}` : `✗ ${S.no[loc]}`}</td>
                      <td className="p-1">{r.asset.interestBased ? `⚠ ${S.yes[loc]}` : S.no[loc]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-3 lg:grid-cols-2">
            <section aria-labelledby="os-sh" className="rounded-2xl border border-border bg-surface p-4">
              <h3 id="os-sh" className="mb-2 flex items-center gap-1 font-semibold">
                <ShieldCheck size={18} aria-hidden /> {S.shariahNotes[loc]}
              </h3>
              <ul className="list-disc space-y-1 ps-5 text-sm">
                <li>{halalOnly ? S.noteHalalOn[loc] : S.noteHalalOff[loc]}</li>
                <li>
                  {S.noteInterestShare[loc]}: <bdi>{pct(model.m.interestBasedShare)}</bdi> — {S.noteShariahShare[loc]}:{' '}
                  <bdi>{pct(model.m.shariahShare)}</bdi>
                </li>
                {model.rows
                  .filter((r) => r.asset.category === 'egx' || r.asset.category === 'islamic')
                  .slice(0, 3)
                  .map((r) => (
                    <li key={r.asset.id}>
                      <span className="font-medium">{loc === 'ar' ? r.asset.arabicName : r.asset.englishName}: </span>
                      {loc === 'ar' ? r.asset.descriptionArabic : r.asset.descriptionEnglish}
                    </li>
                  ))}
              </ul>
            </section>

            <section aria-labelledby="os-risk" className="rounded-2xl border border-border bg-surface p-4">
              <h3 id="os-risk" className="mb-2 flex items-center gap-1 font-semibold">
                <Info size={18} aria-hidden /> {S.riskNotes[loc]}
              </h3>
              <ul className="list-disc space-y-1 ps-5 text-sm">
                <li>{S.noteRisk1[loc]}</li>
                <li>{S.noteRisk2[loc]}</li>
                <li>{S.noteRisk3[loc]}</li>
                {model.rows.some((r) => r.asset.liquidity === 'low') && <li>{S.noteLiquidity[loc]}</li>}
                {model.rows.some((r) => r.asset.inflationSensitivity === 'high') && (
                  <li>
                    {S.noteInflation[loc]} ({INFLATION_SENSITIVITY_LABELS.high[loc]})
                  </li>
                )}
                <li>
                  {S.inflationDrag[loc]} <bdi>{pct(model.idle.purchasingPowerLoss.lossPercent)}</bdi>
                </li>
              </ul>
            </section>
          </div>

          <section
            aria-labelledby="os-vol"
            role="note"
            className={cn(
              'rounded-2xl border p-4',
              model.m.volatility > 0.2
                ? 'border-negative/60 bg-negative/10'
                : model.m.volatility > 0.1
                  ? 'border-amber-500/60 bg-amber-500/10'
                  : 'border-border bg-surface',
            )}
          >
            <h3 id="os-vol" className="mb-1 flex items-center gap-1 font-semibold">
              <AlertTriangle size={18} aria-hidden /> {S.volWarn[loc]}
            </h3>
            <p className="text-sm">
              {model.m.volatility > 0.2 ? S.volHigh[loc] : model.m.volatility > 0.1 ? S.volMid[loc] : S.volLow[loc]}
            </p>
            <p className="mt-1 text-sm">
              {S.volWorst[loc]} <bdi>{pct(worstCaseReturn(model.m.expectedReturn, model.m.volatility))}</bdi>
            </p>
          </section>

          <p className="text-xs text-muted">
            {S.disclaimer[loc]} {DATA_DISCLAIMER[loc]}
          </p>
        </>
      )}
    </section>
  );
}
