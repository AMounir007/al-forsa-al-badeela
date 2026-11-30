'use client';

import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, ArrowUpRight, Info, XOctagon } from 'lucide-react';
import { benchmarkAllocation, calculateBudget } from '@/lib/financeEngine';
import { useI18n } from '@/i18n';
import { parseNumber } from '@/validation/parse';
import { cn } from '@/lib/cn';
import type { BudgetResult } from '@/types/finance';

/* --------------------------------- Public API ------------------------------- */

export interface BudgetOptimizerValues {
  monthlyIncome: number;
  rent: number;
  utilities: number;
  groceries: number;
  transportation: number;
  healthcare: number;
  education: number;
  otherEssentials: number;
  lifestyle: number;
  debtPayments: number;
  emergencyFund: number;
}

export interface BudgetOptimizerProps {
  initialValues?: Partial<BudgetOptimizerValues>;
  /** Called with the monthly investable surplus (EGP) when the user presses the send button. */
  onSendToSimulator?: (monthlyInvestableSurplus: number) => void;
  /** Optional: notified on every valid recalculation. */
  onChange?: (result: BudgetResult, values: BudgetOptimizerValues) => void;
  className?: string;
}

const DEFAULTS: BudgetOptimizerValues = {
  monthlyIncome: 25000,
  rent: 6000,
  utilities: 1200,
  groceries: 4500,
  transportation: 1500,
  healthcare: 800,
  education: 1000,
  otherEssentials: 500,
  lifestyle: 4000,
  debtPayments: 2000,
  emergencyFund: 20000,
};

type FieldKey = keyof BudgetOptimizerValues;

const FIELDS: { key: FieldKey; max: number; step: number }[] = [
  { key: 'monthlyIncome', max: 300000, step: 500 },
  { key: 'rent', max: 80000, step: 250 },
  { key: 'utilities', max: 20000, step: 50 },
  { key: 'groceries', max: 60000, step: 100 },
  { key: 'transportation', max: 30000, step: 50 },
  { key: 'healthcare', max: 30000, step: 50 },
  { key: 'education', max: 80000, step: 100 },
  { key: 'otherEssentials', max: 30000, step: 50 },
  { key: 'lifestyle', max: 100000, step: 100 },
  { key: 'debtPayments', max: 100000, step: 100 },
  { key: 'emergencyFund', max: 2000000, step: 1000 },
];

/* ---------------------------------- Strings --------------------------------- */

type Loc = 'ar' | 'en';
const S = {
  title: { ar: 'أين تذهب أموالك؟', en: 'Where does your money go?' },
  subtitle: {
    ar: 'أدخل دخلك ومصروفاتك لتعرف توزيع أموالك وما يمكنك استثماره شهرياً.',
    en: 'Enter your income and spending to see your allocation and what you can invest monthly.',
  },
  inputs: { ar: 'مدخلاتك الشهرية', en: 'Your monthly inputs' },
  monthlyIncome: { ar: 'الدخل الشهري', en: 'Monthly income' },
  rent: { ar: 'الإيجار', en: 'Rent' },
  utilities: { ar: 'المرافق (كهرباء، مياه، إنترنت)', en: 'Utilities' },
  groceries: { ar: 'البقالة والطعام', en: 'Groceries' },
  transportation: { ar: 'المواصلات', en: 'Transportation' },
  healthcare: { ar: 'الرعاية الصحية', en: 'Healthcare' },
  education: { ar: 'التعليم', en: 'Education' },
  otherEssentials: { ar: 'أساسيات أخرى', en: 'Other essentials' },
  lifestyle: { ar: 'الإنفاق على نمط الحياة', en: 'Lifestyle spending' },
  debtPayments: { ar: 'أقساط الديون الشهرية', en: 'Monthly debt payments' },
  emergencyFund: { ar: 'صندوق الطوارئ الحالي', en: 'Current emergency fund' },
  amountOf: { ar: 'القيمة', en: 'Amount' },
  slider: { ar: 'شريط التمرير', en: 'slider' },
  surplus: { ar: 'الفائض الشهري', en: 'Monthly surplus' },
  investable: { ar: 'الفائض القابل للاستثمار', en: 'Investable surplus' },
  debtRatio: { ar: 'نسبة الدين إلى الدخل', en: 'Debt-to-income' },
  coverage: { ar: 'تغطية صندوق الطوارئ', en: 'Emergency fund coverage' },
  months: { ar: 'شهر', en: 'months' },
  target: { ar: 'الهدف', en: 'Target' },
  perMonth: { ar: 'شهرياً', en: 'per month' },
  current: { ar: 'الحالي', en: 'Current' },
  recommended: { ar: 'الموصى به', en: 'Recommended' },
  essentials: { ar: 'الأساسيات والديون', en: 'Essentials & debt' },
  lifestyleShort: { ar: 'نمط الحياة', en: 'Lifestyle' },
  savings: { ar: 'الادخار', en: 'Savings' },
  chartCurrent: { ar: 'التوزيع الحالي', en: 'Current allocation' },
  chartRecommended: { ar: 'التوزيع الموصى به (55/20/25)', en: 'Recommended allocation (55/20/25)' },
  chartCompare: { ar: 'الحالي مقابل الموصى به', en: 'Current vs recommended' },
  noData: { ar: 'أدخل دخلك لعرض الرسوم.', en: 'Enter your income to see charts.' },
  insights: { ar: 'ملاحظات وتحليل', en: 'Insights' },
  actionPlan: { ar: 'خطة العمل (حسب الأولوية)', en: 'Action plan (by priority)' },
  priority: { ar: 'أولوية', en: 'Priority' },
  send: { ar: 'أرسل الفائض القابل للاستثمار إلى محاكي الاستثمار', en: 'Send Investable Surplus To Investment Simulator' },
  sent: { ar: 'تم إرسال المبلغ إلى محاكي الاستثمار.', en: 'Amount sent to the investment simulator.' },
  nothingToSend: { ar: 'لا يوجد فائض قابل للاستثمار حالياً.', en: 'No investable surplus right now.' },
  showTable: { ar: 'عرض البيانات كجدول', en: 'Show data as table' },
  hideTable: { ar: 'إخفاء الجدول', en: 'Hide table' },
  category: { ar: 'الفئة', en: 'Category' },
  health: { ar: 'الحالة العامة', en: 'Overall status' },
  healthMap: {
    ar: { deficit: 'عجز', critical: 'حرجة', fair: 'مقبولة', good: 'جيدة' },
    en: { deficit: 'Deficit', critical: 'Critical', fair: 'Fair', good: 'Good' },
  },
  disclaimer: {
    ar: 'أدوات تعليمية تقديرية وليست نصيحة مالية.',
    en: 'Educational estimates, not financial advice.',
  },
  invalid: { ar: 'تعذر الحساب: تحقق من القيم المدخلة.', en: 'Cannot calculate: check your inputs.' },
  invalidNumber: { ar: 'أدخل رقماً صحيحاً.', en: 'Enter a valid number.' },
  negativeNumber: { ar: 'يجب ألا تكون القيمة سالبة.', en: 'Value must not be negative.' },
} as const;

/* ---------------------------------- Insights -------------------------------- */

type Severity = 'critical' | 'warning' | 'info' | 'positive';

interface Insight {
  id: string;
  severity: Severity;
  /** Lower = more urgent. */
  priority: number;
  insight: string;
  action: string;
}

function buildInsights(r: BudgetResult, v: BudgetOptimizerValues, fixed: number, loc: Loc, m: (n: number) => string, p: (n: number) => string): Insight[] {
  const ar = loc === 'ar';
  const out: Insight[] = [];
  const income = v.monthlyIncome;
  if (income <= 0) return out;

  const b = r.benchmark;
  const coverage = r.emergencyFundCoverageMonths;

  if (r.monthlySurplus < 0) {
    const gap = -r.monthlySurplus;
    const cut = Math.min(v.lifestyle, gap);
    out.push({
      id: 'negative-cashflow',
      severity: 'critical',
      priority: 1,
      insight: ar
        ? `تدفقك النقدي سالب: مصروفاتك تتجاوز دخلك بمقدار ${m(gap)} شهرياً.`
        : `Negative cash flow: spending exceeds income by ${m(gap)} per month.`,
      action: ar
        ? `أوقف العجز فوراً: خفّض الإنفاق على نمط الحياة بحوالي ${m(cut)}${cut < gap ? ` ثم راجع الأساسيات لتوفير ${m(gap - cut)} إضافية` : ''}.`
        : `Stop the deficit now: cut lifestyle spending by about ${m(cut)}${cut < gap ? `, then review essentials for another ${m(gap - cut)}` : ''}.`,
    });
  }

  if (r.debtToIncomeRatio > 0.35) {
    const critical = r.debtToIncomeRatio > 0.5;
    out.push({
      id: 'high-debt',
      severity: critical ? 'critical' : 'warning',
      priority: 2,
      insight: ar
        ? `نسبة الدين إلى الدخل ${p(r.debtToIncomeRatio)} وهي مرتفعة (المستحسن أقل من 35%).`
        : `Debt-to-income is ${p(r.debtToIncomeRatio)}, which is high (aim below 35%).`,
      action: ar
        ? 'سدّد الديون الأعلى تكلفة أولاً، وتجنّب ديوناً جديدة، وفكّر في إعادة جدولة الأقساط.'
        : 'Pay off the most expensive debt first, avoid new debt, and consider restructuring installments.',
    });
  }

  if (coverage < 6) {
    const critical = coverage < 3;
    const need = r.emergencyFundShortfall;
    out.push({
      id: 'low-emergency',
      severity: critical ? 'critical' : 'warning',
      priority: r.monthlySurplus < 0 ? 3 : 2,
      insight: ar
        ? `صندوق الطوارئ يغطي ${coverage.toFixed(1)} شهر فقط من الالتزامات الأساسية (الهدف 6 أشهر).`
        : `Your emergency fund covers only ${coverage.toFixed(1)} months of mandatory costs (target 6).`,
      action: ar
        ? `ادّخر ${m(need)} للوصول للهدف${r.emergencyTopUp > 0 ? `، أي حوالي ${m(r.emergencyTopUp)} شهرياً` : ''} قبل زيادة الاستثمار.`
        : `Save ${m(need)} to reach the target${r.emergencyTopUp > 0 ? `, about ${m(r.emergencyTopUp)} per month` : ''}, before increasing investments.`,
    });
  }

  if (b.essentials.variance > 0.005) {
    out.push({
      id: 'overspending',
      severity: b.essentials.variance > 0.15 ? 'critical' : 'warning',
      priority: 3,
      insight: ar
        ? `الأساسيات والديون ${p(b.essentials.actualShare)} من دخلك مقابل 55% موصى بها.`
        : `Essentials and debt take ${p(b.essentials.actualShare)} of income versus a 55% benchmark.`,
      action: ar
        ? `حاول خفض الأساسيات بحوالي ${m(b.essentials.actualAmount - b.essentials.targetAmount)} (تفاوض على الإيجار، قارن الأسعار، رشّد المرافق).`
        : `Try to trim essentials by about ${m(b.essentials.actualAmount - b.essentials.targetAmount)} (renegotiate rent, compare prices, cut utility use).`,
    });
  }

  if (b.lifestyle.variance > 0.005) {
    out.push({
      id: 'excess-lifestyle',
      severity: 'warning',
      priority: 4,
      insight: ar
        ? `الإنفاق على نمط الحياة ${p(b.lifestyle.actualShare)} من الدخل مقابل 20% موصى بها.`
        : `Lifestyle spending is ${p(b.lifestyle.actualShare)} of income versus a 20% benchmark.`,
      action: ar
        ? `حدّد سقفاً لنمط الحياة عند ${m(b.lifestyle.targetAmount)} وحوّل الفرق (${m(b.lifestyle.actualAmount - b.lifestyle.targetAmount)}) للادخار.`
        : `Cap lifestyle at ${m(b.lifestyle.targetAmount)} and redirect the difference (${m(b.lifestyle.actualAmount - b.lifestyle.targetAmount)}) to savings.`,
    });
  }

  if (r.savingsRate >= 0.25 && r.debtToIncomeRatio <= 0.35 && coverage >= 6) {
    out.push({
      id: 'healthy',
      severity: 'positive',
      priority: 6,
      insight: ar
        ? `وضعك الادخاري ممتاز: تدّخر ${p(r.savingsRate)} من دخلك ولديك أمان مالي كافٍ.`
        : `Healthy savings position: you save ${p(r.savingsRate)} of income with a sound safety net.`,
      action: ar
        ? `استثمر ${m(r.monthlyInvestableSurplus)} شهرياً بانتظام ونوّع بين الأصول.`
        : `Invest ${m(r.monthlyInvestableSurplus)} monthly consistently and diversify across assets.`,
    });
  } else if (r.monthlyInvestableSurplus > 0 && r.monthlySurplus >= 0) {
    out.push({
      id: 'invest',
      severity: 'info',
      priority: 5,
      insight: ar
        ? `يتوفر لديك ${m(r.monthlyInvestableSurplus)} شهرياً قابلة للاستثمار.`
        : `You have ${m(r.monthlyInvestableSurplus)} per month available to invest.`,
      action: ar
        ? 'جرّب هذا المبلغ في محاكي الاستثمار لتقارن بين الأصول بعد التضخم.'
        : 'Try this amount in the investment simulator to compare assets after inflation.',
    });
  }

  void fixed;
  return out.sort((a, b2) => a.priority - b2.priority);
}

const SEVERITY_STYLE: Record<Severity, { box: string; Icon: typeof Info; label: { ar: string; en: string } }> = {
  critical: { box: 'border-negative/60 bg-negative/10', Icon: XOctagon, label: { ar: 'حرج', en: 'Critical' } },
  warning: { box: 'border-amber-500/60 bg-amber-500/10', Icon: AlertTriangle, label: { ar: 'تحذير', en: 'Warning' } },
  info: { box: 'border-primary/50 bg-primary/10', Icon: Info, label: { ar: 'معلومة', en: 'Info' } },
  positive: { box: 'border-positive/60 bg-positive/10', Icon: CheckCircle2, label: { ar: 'إيجابي', en: 'Positive' } },
};

/* ----------------------------- Slider + number input ------------------------ */

function AmountField({
  label,
  value,
  onChange,
  max,
  step,
  format,
  loc,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max: number;
  step: number;
  format: (n: number) => string;
  loc: Loc;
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
    if (n < 0) return setError(S.negativeNumber[loc]);
    setError(null);
    onChange(n);
  };

  const sliderMax = Math.max(max, value);

  return (
    <div className="rounded-xl border border-border p-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`${id}-n`} className="text-sm font-medium">
          {label}
        </label>
        <span className="text-xs text-muted" aria-hidden>
          <bdi>{format(value)}</bdi>
        </span>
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
      {error && (
        <p id={`${id}-e`} role="alert" className="mt-1 text-xs text-negative">
          {error}
        </p>
      )}
      <input
        type="range"
        min={0}
        max={sliderMax}
        step={step}
        value={Math.min(value, sliderMax)}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${label} — ${S.slider[loc]}`}
        aria-valuetext={format(value)}
        className="mt-3 h-6 w-full cursor-pointer accent-[rgb(var(--primary))]"
      />
    </div>
  );
}

/* --------------------------------- Subviews -------------------------------- */

function SummaryCard({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: 'pos' | 'neg' | 'warn' }) {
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

const COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)'];
const MARKS = ['●', '◆', '▲'];

function Donut({
  title,
  data,
  format,
  loc,
}: {
  title: string;
  data: { name: string; value: number }[];
  format: (n: number) => string;
  loc: Loc;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const summary = `${title}: ${data.map((d) => `${d.name} ${format(d.value)}`).join('، ')}`;
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="mb-2 font-semibold">{title}</h3>
      {total <= 0 ? (
        <p className="py-10 text-center text-sm text-muted">{S.noData[loc]}</p>
      ) : (
        <>
          <div role="img" aria-label={summary} className="h-52" dir="ltr">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={84} paddingAngle={2} isAnimationActive={false} stroke="none">
                  {data.map((d, i) => (
                    <Cell key={d.name} fill={COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => format(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {data.map((d, i) => (
              <li key={d.name} className="flex justify-between gap-2">
                <span>
                  <span aria-hidden style={{ color: COLORS[i] }}>{MARKS[i]} </span>
                  {d.name}
                </span>
                <span>
                  <bdi>
                    {format(d.value)} ({Math.round((d.value / total) * 100)}%)
                  </bdi>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ---------------------------------- Component ------------------------------- */

export default function BudgetOptimizer({ initialValues, onSendToSimulator, onChange, className }: BudgetOptimizerProps) {
  const { locale } = useI18n();
  const loc: Loc = locale === 'en' ? 'en' : 'ar';
  const tag = loc === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US';

  const [values, setValues] = useState<BudgetOptimizerValues>({ ...DEFAULTS, ...initialValues });
  const [sentMsg, setSentMsg] = useState('');
  const [showTable, setShowTable] = useState(false);
  const deferred = useDeferredValue(values);

  const money = useMemo(() => {
    const f = new Intl.NumberFormat(tag, { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
    return (n: number) => f.format(Number.isFinite(n) ? n : 0);
  }, [tag]);
  const pct = useMemo(() => {
    const f = new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 0 });
    return (n: number) => f.format(Number.isFinite(n) ? n : 0);
  }, [tag]);

  const fixed =
    deferred.rent + deferred.utilities + deferred.groceries + deferred.transportation +
    deferred.healthcare + deferred.education + deferred.otherEssentials;

  const result = useMemo(
    () =>
      calculateBudget({
        monthlyIncome: deferred.monthlyIncome,
        fixedExpenses: fixed,
        lifestyleExpenses: deferred.lifestyle,
        debtPayments: deferred.debtPayments,
        emergencyFund: deferred.emergencyFund,
      }),
    [deferred, fixed],
  );

  useEffect(() => {
    if (result.ok) onChange?.(result.value, deferred);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, deferred]);

  const set = (k: FieldKey) => (n: number) => {
    setSentMsg('');
    setValues((v) => ({ ...v, [k]: n }));
  };

  const r = result.ok ? result.value : null;

  const insights = useMemo(
    () => (r ? buildInsights(r, deferred, fixed, loc, money, pct) : []),
    [r, deferred, fixed, loc, money, pct],
  );

  const names = [S.essentials[loc], S.lifestyleShort[loc], S.savings[loc]];
  const rec = benchmarkAllocation(deferred.monthlyIncome);
  const currentData = r
    ? [
        { name: names[0], value: r.benchmark.essentials.actualAmount },
        { name: names[1], value: r.benchmark.lifestyle.actualAmount },
        { name: names[2], value: r.benchmark.savings.actualAmount },
      ]
    : [];
  const recData = [
    { name: names[0], value: rec.essentials },
    { name: names[1], value: rec.lifestyle },
    { name: names[2], value: rec.savings },
  ];
  const compareData = names.map((name, i) => ({
    name,
    current: currentData[i]?.value ?? 0,
    recommended: recData[i].value,
  }));

  const compact = (n: number) => new Intl.NumberFormat('en-US', { notation: 'compact' }).format(n);
  const investable = r?.monthlyInvestableSurplus ?? 0;
  const canSend = !!r && investable > 0 && !!onSendToSimulator;

  const send = () => {
    if (!canSend) return setSentMsg(S.nothingToSend[loc]);
    onSendToSimulator!(Math.round(investable * 100) / 100);
    setSentMsg(S.sent[loc]);
  };

  const label = (k: FieldKey) => S[k][loc];

  return (
    <section aria-labelledby="bo-title" className={cn('space-y-4', className)} dir={loc === 'ar' ? 'rtl' : 'ltr'}>
      <header>
        <h2 id="bo-title" className="text-2xl font-bold">{S.title[loc]}</h2>
        <p className="text-muted">{S.subtitle[loc]}</p>
      </header>

      <form onSubmit={(e) => e.preventDefault()} aria-labelledby="bo-inputs" className="rounded-2xl border border-border bg-surface p-4">
        <h3 id="bo-inputs" className="mb-3 text-lg font-semibold">{S.inputs[loc]}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <AmountField
              key={f.key}
              label={label(f.key)}
              value={values[f.key]}
              onChange={set(f.key)}
              max={f.max}
              step={f.step}
              format={money}
              loc={loc}
            />
          ))}
        </div>
      </form>

      {!r ? (
        <p role="alert" className="text-negative">{S.invalid[loc]}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-live="polite">
            <SummaryCard label={S.surplus[loc]} value={money(r.monthlySurplus)} sub={S.perMonth[loc]} tone={r.monthlySurplus >= 0 ? 'pos' : 'neg'} />
            <SummaryCard label={S.investable[loc]} value={money(r.monthlyInvestableSurplus)} sub={S.perMonth[loc]} tone={r.monthlyInvestableSurplus > 0 ? 'pos' : 'warn'} />
            <SummaryCard
              label={S.debtRatio[loc]}
              value={pct(r.debtToIncomeRatio)}
              sub={`${S.health[loc]}: ${S.healthMap[loc][r.health]}`}
              tone={r.debtToIncomeRatio > 0.35 ? 'neg' : 'pos'}
            />
            <SummaryCard
              label={S.coverage[loc]}
              value={Number.isFinite(r.emergencyFundCoverageMonths) ? `${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(r.emergencyFundCoverageMonths)} ${S.months[loc]}` : '∞'}
              sub={`${S.target[loc]}: ${money(r.emergencyFundTarget)}`}
              tone={r.emergencyFundCoverageMonths >= 6 ? 'pos' : r.emergencyFundCoverageMonths >= 3 ? 'warn' : 'neg'}
            />
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Donut title={S.chartCurrent[loc]} data={currentData} format={money} loc={loc} />
            <Donut title={S.chartRecommended[loc]} data={recData} format={money} loc={loc} />
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4">
            <h3 className="mb-2 font-semibold">{S.chartCompare[loc]}</h3>
            {deferred.monthlyIncome <= 0 ? (
              <p className="py-10 text-center text-sm text-muted">{S.noData[loc]}</p>
            ) : (
              <div
                role="img"
                aria-label={compareData.map((d) => `${d.name}: ${S.current[loc]} ${money(d.current)}, ${S.recommended[loc]} ${money(d.recommended)}`).join('؛ ')}
                className="h-64"
                dir="ltr"
              >
                <ResponsiveContainer>
                  <BarChart data={compareData} margin={{ left: 4, right: 12, top: 8 }}>
                    <CartesianGrid strokeOpacity={0.2} vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tickFormatter={compact} width={48} />
                    <Tooltip formatter={(v: number) => money(v)} />
                    <Legend />
                    <Bar dataKey="current" name={S.current[loc]} fill="var(--chart-1)" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="recommended" name={S.recommended[loc]} fill="var(--chart-2)" isAnimationActive={false} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowTable((s) => !s)}
              aria-expanded={showTable}
              className="mt-2 min-h-11 text-sm text-primary underline"
            >
              {showTable ? S.hideTable[loc] : S.showTable[loc]}
            </button>
            {showTable && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">{S.chartCompare[loc]}</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="p-1 text-start">{S.category[loc]}</th>
                      <th scope="col" className="p-1 text-start">{S.current[loc]}</th>
                      <th scope="col" className="p-1 text-start">{S.recommended[loc]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {compareData.map((d) => (
                      <tr key={d.name} className="border-t border-border">
                        <th scope="row" className="p-1 text-start font-normal">{d.name}</th>
                        <td className="p-1"><bdi>{money(d.current)}</bdi></td>
                        <td className="p-1"><bdi>{money(d.recommended)}</bdi></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {insights.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section aria-labelledby="bo-insights" className="rounded-2xl border border-border bg-surface p-4">
                <h3 id="bo-insights" className="mb-3 font-semibold">{S.insights[loc]}</h3>
                <ul className="space-y-2">
                  {insights.map((i) => {
                    const { box, Icon, label: l } = SEVERITY_STYLE[i.severity];
                    return (
                      <li key={i.id} className={cn('flex gap-2 rounded-xl border p-3 text-sm', box)}>
                        <Icon size={18} className="mt-0.5 shrink-0" aria-hidden />
                        <p>
                          <span className="font-semibold">{l[loc]}: </span>
                          {i.insight}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-labelledby="bo-plan" className="rounded-2xl border border-border bg-surface p-4">
                <h3 id="bo-plan" className="mb-3 font-semibold">{S.actionPlan[loc]}</h3>
                <ol className="space-y-2">
                  {insights.map((i, idx) => (
                    <li key={i.id} className="flex gap-3 rounded-xl border border-border p-3 text-sm">
                      <span
                        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-fg"
                        aria-label={`${S.priority[loc]} ${idx + 1}`}
                      >
                        {new Intl.NumberFormat(tag).format(idx + 1)}
                      </span>
                      <p>{i.action}</p>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          )}

          <div className="rounded-2xl border border-border bg-surface p-4">
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-fg disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <ArrowUpRight size={18} className="rtl:-scale-x-100" aria-hidden />
              {S.send[loc]}
              <bdi className="opacity-80">({money(investable)})</bdi>
            </button>
            <p role="status" aria-live="polite" className="mt-2 text-sm">{sentMsg}</p>
            <p className="mt-2 text-xs text-muted">{S.disclaimer[loc]}</p>
          </div>
        </>
      )}
    </section>
  );
}
