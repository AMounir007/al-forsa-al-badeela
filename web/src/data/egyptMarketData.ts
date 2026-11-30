/**
 * Educational, ILLUSTRATIVE market dataset for Egypt.
 * Figures are rounded approximations meant for teaching and what-if planning.
 * They are NOT official index values, NOT live data, and NOT a forecast or advice.
 * Past performance does not predict future results.
 */
import type {
  Asset,
  AssetCategory,
  AssetFilter,
  HistoricalReturn,
  InflationSensitivity,
  LiquidityLevel,
  RiskLevel,
} from '@/types/finance';

export const DATA_DISCLAIMER = {
  ar: 'بيانات تعليمية تقريبية وليست أرقاماً رسمية أو لحظية، ولا تمثل نصيحة استثمارية. الأداء السابق لا يضمن النتائج المستقبلية.',
  en: 'Approximate educational data, not official or live figures, and not investment advice. Past performance does not guarantee future results.',
} as const;

export const HISTORY_YEARS = [2020, 2021, 2022, 2023, 2024] as const;

const h = (...r: number[]): HistoricalReturn[] =>
  HISTORY_YEARS.map((year, i) => ({ year, returnRate: r[i] ?? 0 }));

export const RISK_ORDER: readonly RiskLevel[] = ['veryLow', 'low', 'medium', 'high', 'veryHigh'];

export const EGYPT_ASSETS: readonly Asset[] = [
  {
    id: 'egx-banking',
    category: 'egx',
    arabicName: 'قطاع البنوك (البورصة المصرية)',
    englishName: 'EGX Banking',
    expectedReturn: 0.24,
    volatility: 0.3,
    riskLevel: 'high',
    shariahCompliant: false,
    interestBased: true,
    liquidity: 'high',
    inflationSensitivity: 'medium',
    descriptionArabic: 'أسهم البنوك المقيدة بالبورصة. أرباحها تعتمد غالباً على الفوائد، لذا لا تُعد متوافقة مع الشريعة عادةً.',
    descriptionEnglish: 'Listed bank equities. Earnings are largely interest-driven, so typically not Shariah-compliant.',
    history: h(0.05, 0.12, 0.3, 0.8, 0.35),
  },
  {
    id: 'egx-real-estate',
    category: 'egx',
    arabicName: 'قطاع العقارات (البورصة المصرية)',
    englishName: 'EGX Real Estate',
    expectedReturn: 0.28,
    volatility: 0.35,
    riskLevel: 'high',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'low',
    descriptionArabic: 'أسهم شركات التطوير العقاري، وتميل لحماية القيمة من التضخم. يلزم فحص كل شركة شرعياً (الديون والإيرادات).',
    descriptionEnglish: 'Real estate developer equities, tending to preserve value against inflation. Each company needs Shariah screening (debt and income).',
    history: h(-0.02, 0.1, 0.4, 0.9, 0.4),
  },
  {
    id: 'egx-consumer',
    category: 'egx',
    arabicName: 'قطاع السلع الاستهلاكية (البورصة المصرية)',
    englishName: 'EGX Consumer',
    expectedReturn: 0.22,
    volatility: 0.28,
    riskLevel: 'medium',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'low',
    descriptionArabic: 'أسهم الأغذية والمشروبات والسلع الاستهلاكية، وقدرتها على تمرير الأسعار تحميها نسبياً من التضخم.',
    descriptionEnglish: 'Food, beverage and consumer staples equities; pricing power gives relative inflation protection.',
    history: h(0.08, 0.15, 0.35, 0.7, 0.3),
  },
  {
    id: 'egx-healthcare',
    category: 'egx',
    arabicName: 'قطاع الرعاية الصحية (البورصة المصرية)',
    englishName: 'EGX Healthcare',
    expectedReturn: 0.23,
    volatility: 0.27,
    riskLevel: 'medium',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'low',
    descriptionArabic: 'أسهم الأدوية والمستشفيات والخدمات الطبية، طلبها مستقر نسبياً.',
    descriptionEnglish: 'Pharma, hospital and medical services equities with relatively stable demand.',
    history: h(0.1, 0.05, 0.3, 0.75, 0.3),
  },
  {
    id: 'egx-chemicals',
    category: 'egx',
    arabicName: 'قطاع الكيماويات (البورصة المصرية)',
    englishName: 'EGX Chemicals',
    expectedReturn: 0.26,
    volatility: 0.38,
    riskLevel: 'high',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'medium',
    descriptionArabic: 'أسهم الأسمدة والبتروكيماويات، وتتأثر بأسعار السلع العالمية وسعر الصرف.',
    descriptionEnglish: 'Fertilizer and petrochemical equities, sensitive to global commodity prices and FX.',
    history: h(0.12, 0.2, 0.55, 0.85, 0.25),
  },
  {
    id: 'egx33-shariah',
    category: 'egx',
    arabicName: 'مؤشر EGX33 الشرعي',
    englishName: 'EGX33 Shariah Index',
    expectedReturn: 0.25,
    volatility: 0.3,
    riskLevel: 'high',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'medium',
    descriptionArabic: 'سلة أسهم مصرية مستوفية لضوابط الشريعة، تنوّع الاستثمار في عدة قطاعات.',
    descriptionEnglish: 'A basket of Egyptian equities screened for Shariah compliance, diversified across sectors.',
    history: h(0.06, 0.12, 0.4, 0.75, 0.3),
  },
  {
    id: 'gold-21k',
    category: 'metals',
    arabicName: 'ذهب عيار 21',
    englishName: 'Gold 21K',
    expectedReturn: 0.2,
    volatility: 0.2,
    riskLevel: 'medium',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'medium',
    inflationSensitivity: 'low',
    descriptionArabic: 'الأكثر تداولاً في مصر. يحتمل فروق مصنعية وبيع وشراء، ويُعد ملاذاً ضد التضخم وتراجع الجنيه.',
    descriptionEnglish: 'Most traded karat in Egypt. Making charges and spreads apply; a hedge against inflation and EGP weakness.',
    history: h(0.28, -0.05, 0.45, 0.65, 0.35),
  },
  {
    id: 'gold-24k',
    category: 'metals',
    arabicName: 'ذهب عيار 24 (سبائك)',
    englishName: 'Gold 24K',
    expectedReturn: 0.2,
    volatility: 0.2,
    riskLevel: 'medium',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'medium',
    inflationSensitivity: 'low',
    descriptionArabic: 'سبائك وعملات ذهبية نقية بمصنعية أقل، مناسبة للادخار طويل الأجل.',
    descriptionEnglish: 'Pure bars and coins with lower making charges, suitable for long-term saving.',
    history: h(0.28, -0.05, 0.45, 0.65, 0.35),
  },
  {
    id: 'silver',
    category: 'metals',
    arabicName: 'فضة',
    englishName: 'Silver',
    expectedReturn: 0.18,
    volatility: 0.3,
    riskLevel: 'high',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'low',
    inflationSensitivity: 'low',
    descriptionArabic: 'معدن نفيس أكثر تذبذباً من الذهب، وسوقه أضيق وفارق السعر أكبر.',
    descriptionEnglish: 'A precious metal more volatile than gold, with a thinner market and wider spreads.',
    history: h(0.45, -0.1, 0.5, 0.5, 0.35),
  },
  {
    id: 't-bills',
    category: 'fixedIncome',
    arabicName: 'أذون الخزانة',
    englishName: 'Treasury Bills',
    expectedReturn: 0.27,
    volatility: 0.02,
    riskLevel: 'veryLow',
    shariahCompliant: false,
    interestBased: true,
    liquidity: 'medium',
    inflationSensitivity: 'high',
    descriptionArabic: 'أدوات دين حكومية قصيرة الأجل بعائد مخصوم مقدماً. مخاطر ائتمانية منخفضة لكنها قائمة على الفائدة.',
    descriptionEnglish: 'Short-term government debt sold at a discount. Low credit risk but interest-based.',
    history: h(0.13, 0.12, 0.17, 0.27, 0.27),
  },
  {
    id: 'bank-certificates',
    category: 'fixedIncome',
    arabicName: 'شهادات البنوك',
    englishName: 'Bank Certificates',
    expectedReturn: 0.25,
    volatility: 0.01,
    riskLevel: 'veryLow',
    shariahCompliant: false,
    interestBased: true,
    liquidity: 'low',
    inflationSensitivity: 'high',
    descriptionArabic: 'شهادات ادخار بعائد ثابت أو متغير. الاسترداد المبكر قد يخصم جزءاً من العائد.',
    descriptionEnglish: 'Savings certificates with fixed or variable yield. Early redemption may cost part of the return.',
    history: h(0.11, 0.1, 0.15, 0.25, 0.25),
  },
  {
    id: 'sukuk',
    category: 'islamic',
    arabicName: 'الصكوك',
    englishName: 'Sukuk',
    expectedReturn: 0.22,
    volatility: 0.06,
    riskLevel: 'low',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'medium',
    inflationSensitivity: 'medium',
    descriptionArabic: 'أوراق مالية مدعومة بأصول وتوزع عائداً من نشاط الأصل بدلاً من الفائدة.',
    descriptionEnglish: 'Asset-backed securities distributing returns from the underlying asset rather than interest.',
    history: h(0.1, 0.1, 0.14, 0.22, 0.22),
  },
  {
    id: 'mudarabah',
    category: 'islamic',
    arabicName: 'حسابات المضاربة الإسلامية',
    englishName: 'Mudarabah',
    expectedReturn: 0.2,
    volatility: 0.05,
    riskLevel: 'low',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'medium',
    inflationSensitivity: 'medium',
    descriptionArabic: 'شراكة بين المستثمر والبنك الإسلامي بنسبة ربح متفق عليها، والعائد غير مضمون.',
    descriptionEnglish: 'A profit-sharing partnership with an Islamic bank at an agreed ratio; returns are not guaranteed.',
    history: h(0.08, 0.08, 0.12, 0.2, 0.2),
  },
  {
    id: 'islamic-funds',
    category: 'islamic',
    arabicName: 'الصناديق الإسلامية',
    englishName: 'Islamic Funds',
    expectedReturn: 0.23,
    volatility: 0.15,
    riskLevel: 'medium',
    shariahCompliant: true,
    interestBased: false,
    liquidity: 'medium',
    inflationSensitivity: 'medium',
    descriptionArabic: 'صناديق استثمار تخضع لرقابة شرعية وتستثمر في أسهم وصكوك وأدوات متوافقة.',
    descriptionEnglish: 'Investment funds under Shariah supervision holding compliant equities, sukuk and instruments.',
    history: h(0.07, 0.1, 0.25, 0.5, 0.25),
  },
  {
    id: 'crypto',
    category: 'highRisk',
    arabicName: 'العملات المشفرة (فئة عامة)',
    englishName: 'Cryptocurrency (generic)',
    expectedReturn: 0.3,
    volatility: 0.8,
    riskLevel: 'veryHigh',
    shariahCompliant: false,
    interestBased: false,
    liquidity: 'high',
    inflationSensitivity: 'medium',
    descriptionArabic: 'فئة شديدة التذبذب وقد تخسر معظم قيمتها. الحكم الشرعي والتنظيمي محل خلاف أو تقييد، فلا تستثمر إلا ما تتحمل خسارته.',
    descriptionEnglish: 'Extremely volatile; you can lose most of the value. Shariah and regulatory status is disputed or restricted. Only risk what you can lose.',
    history: h(3.0, 0.6, -0.65, 1.5, 1.2),
  },
];

/* --------------------------------- Helpers --------------------------------- */

export const ASSET_CATEGORIES: readonly { id: AssetCategory; arabic: string; english: string }[] = [
  { id: 'egx', arabic: 'البورصة المصرية', english: 'EGX Equities' },
  { id: 'metals', arabic: 'المعادن', english: 'Metals' },
  { id: 'fixedIncome', arabic: 'الدخل الثابت', english: 'Fixed Income' },
  { id: 'islamic', arabic: 'إسلامي', english: 'Islamic' },
  { id: 'highRisk', arabic: 'عالي المخاطر', english: 'High Risk' },
];

export const RISK_LABELS: Record<RiskLevel, { ar: string; en: string }> = {
  veryLow: { ar: 'منخفضة جداً', en: 'Very low' },
  low: { ar: 'منخفضة', en: 'Low' },
  medium: { ar: 'متوسطة', en: 'Medium' },
  high: { ar: 'عالية', en: 'High' },
  veryHigh: { ar: 'عالية جداً', en: 'Very high' },
};

export const LIQUIDITY_LABELS: Record<LiquidityLevel, { ar: string; en: string }> = {
  high: { ar: 'عالية', en: 'High' },
  medium: { ar: 'متوسطة', en: 'Medium' },
  low: { ar: 'منخفضة', en: 'Low' },
};

export const INFLATION_SENSITIVITY_LABELS: Record<InflationSensitivity, { ar: string; en: string }> = {
  low: { ar: 'منخفضة (حماية جيدة)', en: 'Low (good protection)' },
  medium: { ar: 'متوسطة', en: 'Medium' },
  high: { ar: 'عالية (العائد الحقيقي معرض للتآكل)', en: 'High (real return can erode)' },
};

const ASSET_INDEX: ReadonlyMap<string, Asset> = new Map(EGYPT_ASSETS.map((a) => [a.id, a]));

export function getAssetById(id: string): Asset | undefined {
  return ASSET_INDEX.get(id);
}

export function riskRank(level: RiskLevel): number {
  return RISK_ORDER.indexOf(level);
}

export function filterAssets(filter: AssetFilter = {}, assets: readonly Asset[] = EGYPT_ASSETS): Asset[] {
  return assets.filter(
    (a) =>
      (!filter.category || a.category === filter.category) &&
      (!filter.shariahOnly || a.shariahCompliant) &&
      (!filter.excludeInterestBased || !a.interestBased) &&
      (!filter.maxRisk || riskRank(a.riskLevel) <= riskRank(filter.maxRisk)),
  );
}

export function groupAssetsByCategory(
  assets: readonly Asset[] = EGYPT_ASSETS,
): Record<AssetCategory, Asset[]> {
  const out: Record<AssetCategory, Asset[]> = { egx: [], metals: [], fixedIncome: [], islamic: [], highRisk: [] };
  for (const a of assets) out[a.category].push(a);
  return out;
}

/** Geometric mean of the illustrative history (compound annual growth). */
export function historicalCAGR(asset: Asset): number | null {
  const rs = asset.history;
  if (rs.length === 0) return null;
  let growth = 1;
  for (const r of rs) {
    if (r.returnRate <= -1) return null;
    growth *= 1 + r.returnRate;
  }
  return Math.pow(growth, 1 / rs.length) - 1;
}

/** Arithmetic mean of the illustrative history. */
export function historicalAverage(asset: Asset): number | null {
  const rs = asset.history;
  return rs.length ? rs.reduce((s, r) => s + r.returnRate, 0) / rs.length : null;
}

/** Sample standard deviation of the illustrative history. */
export function historicalVolatility(asset: Asset): number | null {
  const rs = asset.history;
  if (rs.length < 2) return null;
  const mean = rs.reduce((s, r) => s + r.returnRate, 0) / rs.length;
  const v = rs.reduce((s, r) => s + Math.pow(r.returnRate - mean, 2), 0) / (rs.length - 1);
  return Math.sqrt(v);
}

/** Illustrative Egyptian CPI inflation assumptions by year (approximate). */
export const EGYPT_INFLATION_HISTORY: readonly HistoricalReturn[] = [
  { year: 2020, returnRate: 0.05 },
  { year: 2021, returnRate: 0.054 },
  { year: 2022, returnRate: 0.139 },
  { year: 2023, returnRate: 0.339 },
  { year: 2024, returnRate: 0.28 },
];

export const DEFAULT_INFLATION_RATE = 0.15;
export const DEFAULT_RISK_FREE_RATE = 0.25;
