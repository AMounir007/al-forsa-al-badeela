import { ShieldAlert } from 'lucide-react';

/** Always shows both languages, regardless of the selected UI language. */
export function FinancialDisclaimer() {
  return (
    <aside
      role="note"
      aria-label="إخلاء مسؤولية مالي / Financial disclaimer"
      className="rounded-2xl border border-border bg-surface p-4 text-sm"
    >
      <div className="grid gap-3 md:grid-cols-2">
        <p lang="ar" dir="rtl" className="flex gap-2">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <strong>إخلاء مسؤولية مالي: </strong>
            «الفرصة البديلة» أداة تعليمية للمحاكاة والتوضيح فقط، وليست نصيحة مالية أو استثمارية أو شرعية أو ضريبية، ولا توصية
            بشراء أو بيع أي أصل. الأرقام والبيانات التاريخية افتراضات تقريبية وليست أرقاماً رسمية ولا تنبؤات، والأداء السابق لا
            يضمن النتائج المستقبلية، وقد تخسر جزءاً من رأس مالك أو كله. تتم جميع الحسابات على جهازك ولا تُرسل أي بيانات. استشر
            مختصاً مرخصاً قبل أي قرار.
          </span>
        </p>
        <p lang="en" dir="ltr" className="flex gap-2">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            <strong>Financial disclaimer: </strong>
            Al-Forsa Al-Badeela is an educational simulation and illustration tool only. It is not financial, investment,
            Shariah or tax advice, and not a recommendation to buy or sell any asset. Figures and historical scenarios are
            rough assumptions, not official data or forecasts; past performance does not guarantee future results, and you
            may lose some or all of your capital. All calculations run on your device and no data is sent anywhere. Consult a
            licensed professional before making decisions.
          </span>
        </p>
      </div>
    </aside>
  );
}
