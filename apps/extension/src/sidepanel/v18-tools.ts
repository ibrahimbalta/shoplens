/* =========================================================================
 * 1. BREAK-EVEN ROAS, ACOS & MAX CPC CALCULATOR
 * ========================================================================= */

export interface AdMetricsInput {
  salePrice: number;
  unitCost: number;
  commissionPct: number;
  withholdingPct: number;
  serviceFeeTry: number;
  shippingCost: number;
  vatPct: number;
  currentAdSpendPct: number;
  conversionRatePct: number;
}

export interface AdMetricsResult {
  profitBeforeAdsTry: number;
  breakEvenAcosPct: number;
  breakEvenRoas: number | null;
  maxCpcTry: number | null;
  isBurningAdBudget: boolean;
}

export function calculateAdMetrics(input: AdMetricsInput): AdMetricsResult {
  const sp = Math.max(0, Number(input.salePrice) || 0);
  const comm = (sp * input.commissionPct) / 100;
  const wh = (sp * input.withholdingPct) / 100;
  const vatDiff = ((sp - input.unitCost) * input.vatPct) / (100 + input.vatPct);
  const profitBeforeAdsTry = Number(
    (sp - input.unitCost - comm - wh - input.serviceFeeTry - input.shippingCost - Math.max(0, vatDiff)).toFixed(2),
  );
  const breakEvenAcosPct =
    sp > 0 ? Number(Math.max(0, (profitBeforeAdsTry / sp) * 100).toFixed(1)) : 0;
  const breakEvenRoas =
    profitBeforeAdsTry > 0 && sp > 0
      ? Number((sp / profitBeforeAdsTry).toFixed(2))
      : null;
  const conv = Math.max(0, Number(input.conversionRatePct) || 0) / 100;
  const maxCpcTry =
    profitBeforeAdsTry > 0 && conv > 0
      ? Number((profitBeforeAdsTry * conv).toFixed(2))
      : null;
  const isBurningAdBudget = input.currentAdSpendPct > breakEvenAcosPct + 0.01;

  return {
    profitBeforeAdsTry,
    breakEvenAcosPct,
    breakEvenRoas,
    maxCpcTry,
    isBurningAdBudget,
  };
}

/* =========================================================================
 * 2. SHIPPING TIER (BAREM) PRICE COMPARE
 * ========================================================================= */

export interface TierCompareInput {
  priceA: number;
  shippingA: number;
  priceB: number;
  shippingB: number;
  unitCost: number;
  commissionPct: number;
  adSpendPct: number;
  withholdingPct: number;
  serviceFeeTry: number;
  vatPct: number;
}

export interface TierCompareResult {
  profitA: number;
  profitB: number;
  diffTry: number;
  betterOption: 'A' | 'B' | 'EQUAL';
}

function netForTier(price: number, shipping: number, inp: TierCompareInput): number {
  const comm = (price * inp.commissionPct) / 100;
  const ads = (price * inp.adSpendPct) / 100;
  const wh = (price * inp.withholdingPct) / 100;
  const vatDiff = ((price - inp.unitCost) * inp.vatPct) / (100 + inp.vatPct);
  return Number(
    (price - inp.unitCost - comm - ads - wh - inp.serviceFeeTry - shipping - Math.max(0, vatDiff)).toFixed(2),
  );
}

export function comparePriceTiers(input: TierCompareInput): TierCompareResult {
  const profitA = netForTier(input.priceA, input.shippingA, input);
  const profitB = netForTier(input.priceB, input.shippingB, input);
  const diffTry = Number((profitB - profitA).toFixed(2));
  const betterOption: TierCompareResult['betterOption'] =
    Math.abs(diffTry) < 0.01 ? 'EQUAL' : diffTry > 0 ? 'B' : 'A';
  return { profitA, profitB, diffTry, betterOption };
}

/* =========================================================================
 * 3. REGULATORY / HEALTH / RESTRICTED CLAIMS PRE-CHECK (TR & EN)
 * ========================================================================= */

export interface RestrictedClaimMatch {
  phrase: string;
  category: 'MEDICAL' | 'ABSOLUTE_PROMISE';
}

const MEDICAL_CLAIM_PHRASES = [
  'tedavi eder',
  'tedavi edici',
  'iyileştirir',
  'iyileştiren',
  'kanser',
  'diyabet',
  'şeker hastalığı',
  'egzama',
  'sedef hastalığı',
  'ağrı keser',
  'ağrı kesici',
  'iltihap kurutur',
  'iltihap giderir',
  'zayıflatır',
  'kilo verdirir',
  'yağ yakar',
  'doktor onaylı',
  'eczacı onaylı',
  'fda onaylı',
  'klinik olarak kanıtlandı',
  'klinik onaylı',
  'cure',
  'cures',
  'treats disease',
  'prevents disease',
  'heals',
  'cancer',
  'diabetes',
  'eczema',
  'psoriasis',
  'pain reliever',
  'fda approved',
  'clinically proven',
  'miracle cure',
  'guaranteed weight loss',
  'permanent hair loss cure',
];

const ABSOLUTE_PROMISE_PHRASES = [
  'kesin çözüm',
  '%100 garantili sonuç',
  'yüzde yüz garantili',
  'mucizevi',
  'mucize ürün',
  'asla bozulmaz',
  'ömür boyu kırılmaz',
  '100% guaranteed results',
  'miracle product',
  'never breaks',
  'zero risk guaranteed',
];

function matchesPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu');
  return re.test(haystack);
}

export function checkRestrictedHealthClaims(text: string): RestrictedClaimMatch[] {
  const clean = text.trim();
  if (!clean) return [];
  const matches: RestrictedClaimMatch[] = [];
  const seen = new Set<string>();

  for (const phrase of MEDICAL_CLAIM_PHRASES) {
    if (seen.has(phrase)) continue;
    if (matchesPhrase(clean, phrase)) {
      seen.add(phrase);
      matches.push({ phrase, category: 'MEDICAL' });
    }
  }
  for (const phrase of ABSOLUTE_PROMISE_PHRASES) {
    if (seen.has(phrase)) continue;
    if (matchesPhrase(clean, phrase)) {
      seen.add(phrase);
      matches.push({ phrase, category: 'ABSOLUTE_PROMISE' });
    }
  }
  return matches;
}

/* =========================================================================
 * 4. CASHFLOW & WORKING CAPITAL ESTIMATOR (PAYOUT CYCLE)
 * ========================================================================= */

export interface CashflowInput {
  monthlyUnits: number;
  payoutDays: number;
  unitCost: number;
  shippingCost: number;
  salePrice: number;
  netProfitPerSale: number;
}

export interface CashflowResult {
  monthlyRevenueTry: number;
  monthlyNetProfitTry: number;
  capitalLockedTry: number;
  monthlyCostOutlayTry: number;
}

export function calculateCashflowWorkingCapital(input: CashflowInput): CashflowResult {
  const units = Math.max(0, Number(input.monthlyUnits) || 0);
  const days = Math.max(1, Number(input.payoutDays) || 1);
  const unitOutlay = Math.max(0, (Number(input.unitCost) || 0) + (Number(input.shippingCost) || 0));
  const monthlyCostOutlayTry = Number((units * unitOutlay).toFixed(0));
  const capitalLockedTry = Number(((monthlyCostOutlayTry / 30) * days).toFixed(0));
  const monthlyRevenueTry = Number((units * Math.max(0, Number(input.salePrice) || 0)).toFixed(0));
  const monthlyNetProfitTry = Number((units * (Number(input.netProfitPerSale) || 0)).toFixed(0));

  return {
    monthlyRevenueTry,
    monthlyNetProfitTry,
    capitalLockedTry,
    monthlyCostOutlayTry,
  };
}

/* =========================================================================
 * 5. COMPLAINT PARETO BREAKDOWN (TOP RETURN DRIVERS % — TR & EN)
 * ========================================================================= */

export interface ComplaintBucketStat {
  id: string;
  labelTr: string;
  labelEn: string;
  count: number;
  pct: number;
}

const PARETO_BUCKETS: { id: string; labelTr: string; labelEn: string; regex: RegExp }[] = [
  {
    id: 'size',
    labelTr: 'Ölçü / Beden / Boyut',
    labelEn: 'Size / Fit / Dimensions',
    regex: /(küçük\s+geldi|büyük\s+geldi|dar\s+geldi|bol\s+geldi|beden|kalıp|ölçü|boyut|runs?\s+small|runs?\s+large|too\s+small|too\s+big|tight|loose|smaller\s+than)/i,
  },
  {
    id: 'damage',
    labelTr: 'Kırılma / Hasar / Paket',
    labelEn: 'Damage / Broken / Packaging',
    regex: /(kırık|kırıldı|yırtık|hasar|çizik|ezik|akıyor|döküldü|patlamış|broken|damaged|cracked|leaked?|scratched|dented)/i,
  },
  {
    id: 'missing',
    labelTr: 'Eksik / Yanlış Ürün',
    labelEn: 'Missing / Wrong Item',
    regex: /(eksik|yanlış\s+geldi|farklı\s+ürün|parça\s+yok|missing|wrong\s+item|different\s+item|incomplete)/i,
  },
  {
    id: 'quality',
    labelTr: 'Kalite / Dayanıklılık',
    labelEn: 'Quality / Durability',
    regex: /(kalitesiz|bozuk|çalışmıyor|kopuyor|zayıf|defolu|hemen\s+bozuldu|kötü|berbat|poor\s+quality|cheap|defective|didn'?t\s+work|stopped\s+working|flimsy)/i,
  },
  {
    id: 'color',
    labelTr: 'Renk / Görünüm Farkı',
    labelEn: 'Color / Appearance Mismatch',
    regex: /(renk|rengi|tonu|soldu|görseldeki\s+gibi\s+değil|farklı\s+renk|color|colour|faded|not\s+as\s+pictured|different\s+shade)/i,
  },
  {
    id: 'shipping',
    labelTr: 'Kargo / Geç Teslimat',
    labelEn: 'Late Delivery / Shipping',
    regex: /(geç\s+geldi|gecikti|kargo\s+yavaş|teslimat|late\s+delivery|slow\s+shipping|delayed|arrived\s+late)/i,
  },
];

export function buildComplaintPareto(complaints: string[]): ComplaintBucketStat[] {
  if (complaints.length === 0) return [];
  const counts = new Map<string, number>();

  for (const line of complaints) {
    for (const bucket of PARETO_BUCKETS) {
      if (bucket.regex.test(line)) {
        counts.set(bucket.id, (counts.get(bucket.id) ?? 0) + 1);
      }
    }
  }

  const totalHits = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  if (totalHits === 0) return [];

  return PARETO_BUCKETS.map((b) => {
    const count = counts.get(b.id) ?? 0;
    return {
      id: b.id,
      labelTr: b.labelTr,
      labelEn: b.labelEn,
      count,
      pct: Math.round((count / totalHits) * 100),
    };
  })
    .filter((b) => b.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);
}

/* =========================================================================
 * 6. STOCKOUT & REORDER DAY ESTIMATOR
 * ========================================================================= */

export interface StockReorderInput {
  currentStock: number;
  dailySales: number;
  leadTimeDays: number;
  safetyDays?: number;
}

export interface StockReorderResult {
  daysUntilStockout: number | null;
  reorderInDays: number | null;
  suggestedOrderQty: number;
  urgency: 'CRITICAL' | 'WARN' | 'OK' | 'NA';
}

export function calculateStockReorder(input: StockReorderInput): StockReorderResult {
  const stock = Math.max(0, Number(input.currentStock) || 0);
  const velocity = Math.max(0, Number(input.dailySales) || 0);
  const lead = Math.max(0, Number(input.leadTimeDays) || 0);
  const safety = Math.max(0, Number(input.safetyDays ?? 7) || 0);

  if (velocity <= 0) {
    return { daysUntilStockout: null, reorderInDays: null, suggestedOrderQty: 0, urgency: 'NA' };
  }

  const daysUntilStockout = Math.floor(stock / velocity);
  const reorderInDays = daysUntilStockout - (lead + safety);
  const suggestedOrderQty = Math.max(0, Math.ceil((lead + 30 + safety) * velocity - stock));
  const urgency: StockReorderResult['urgency'] =
    reorderInDays <= 0 ? 'CRITICAL' : reorderInDays <= 7 ? 'WARN' : 'OK';

  return { daysUntilStockout, reorderInDays, suggestedOrderQty, urgency };
}
