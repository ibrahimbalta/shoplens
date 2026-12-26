import type { ProductSector } from '@shoplens/shared';
import type { StoreCardSummary } from '../content/marketplace-extractor';

/* =========================================================================
 * 1. SEARCH PAGE "OPPORTUNITY & KEYWORD" ANALYZER
 * ========================================================================= */

const KEYWORD_STOP_WORDS = new Set([
  've', 'ile', 'için', 'bir', 'çok', 'daha', 'gibi', 'olarak', 'ürün', 'yeni',
  'özel', 'kaliteli', 'uygun', 'model', 'adet', 'seti', 'set', 'renk', 'siyah',
  'beyaz', 'mavi', 'kırmızı', 'pembe', 'yeşil', 'gri', 'büyük', 'küçük', 'orijinal',
  'lü', 'li', 'lı', 'lu', 'unisex', 'kadın', 'erkek', 'çocuk', 'ev', 'veya', 'ile',
  'the', 'and', 'for', 'with', 'from', 'your', 'this', 'that', 'are', 'was', 'has',
  'have', 'not', 'but', 'all', 'can', 'our', 'new', 'set', 'size', 'pack', 'pcs',
  'gift', 'black', 'white', 'blue', 'red', 'pink', 'green', 'best', 'free', 'sale',
  'shipping', 'color', 'inch', 'oz', 'cm', 'mm', 'ml', 'kg', 'gr',
]);

export interface KeywordFrequency {
  word: string;
  count: number;
}

export interface SearchOpportunityReport {
  totalListings: number;
  medianPrice: number | null;
  avgRating: number | null;
  lowRatingCount: number;
  missingImageCount: number;
  missingSpecCount: number;
  opportunityScore: number;
  topKeywords: KeywordFrequency[];
  gapSummaryTr: string;
  gapSummaryEn: string;
}

export function analyzeSearchOpportunity(
  cards: (StoreCardSummary & { quickScore?: number; issue?: string | null })[],
): SearchOpportunityReport {
  const total = cards.length;
  if (total === 0) {
    return {
      totalListings: 0,
      medianPrice: null,
      avgRating: null,
      lowRatingCount: 0,
      missingImageCount: 0,
      missingSpecCount: 0,
      opportunityScore: 0,
      topKeywords: [],
      gapSummaryTr: 'Analiz için ürün kartı bulunamadı.',
      gapSummaryEn: 'No product cards available to analyze.',
    };
  }

  // Median price (robust against outliers)
  const prices = cards
    .map((c) => c.priceTry)
    .filter((p): p is number => typeof p === 'number' && Number.isFinite(p) && p > 0)
    .sort((a, b) => a - b);
  let medianPrice: number | null = null;
  if (prices.length > 0) {
    const mid = Math.floor(prices.length / 2);
    medianPrice =
      prices.length % 2 === 1
        ? prices[mid]!
        : Number((((prices[mid - 1]! + prices[mid]!) / 2)).toFixed(2));
  }

  // Average rating
  const ratings = cards
    .map((c) => c.rating)
    .filter((r): r is number => typeof r === 'number' && Number.isFinite(r) && r > 0);
  const avgRating =
    ratings.length > 0
      ? Number((ratings.reduce((sum, r) => sum + r, 0) / ratings.length).toFixed(2))
      : null;

  const lowRatingCount = ratings.filter((r) => r < 4.2).length;
  const missingImageCount = cards.filter((c) => !c.imageUrl).length;
  const missingSpecCount = cards.filter(
    (c) =>
      !/(\d+([.,]\d+)?\s?(cm|mm|m|kg|gr|g|ml|lt|l|w|mah|adet|li|lı|lu|lü|parça|oz|inch|in|pc|pcs|pack)\b|\d+\s*[x×]\s*\d+)/i.test(
        c.title,
      ),
  ).length;

  // Keyword frequency across titles (count each word at most once per listing title)
  const wordCounts = new Map<string, number>();
  for (const card of cards) {
    const uniqueInTitle = new Set(
      card.title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
        .split(/\s+/)
        .map((w) => w.replace(/^-+|-+$/g, ''))
        .filter((w) => w.length >= 3 && !/^\d+$/.test(w) && !KEYWORD_STOP_WORDS.has(w)),
    );
    for (const w of uniqueInTitle) {
      wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }
  const topKeywords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  // Opportunity score: higher when competitors have weak ratings, missing specs, or missing images
  const lowRatingRatio = ratings.length > 0 ? lowRatingCount / ratings.length : 0.2;
  const missingSpecRatio = missingSpecCount / total;
  const missingImgRatio = missingImageCount / total;
  const rawOpp = 35 + lowRatingRatio * 35 + missingSpecRatio * 20 + missingImgRatio * 10;
  const opportunityScore = Math.max(10, Math.min(98, Math.round(rawOpp)));

  const gapSummaryTr =
    lowRatingCount > 0 || missingSpecCount >= Math.ceil(total * 0.4)
      ? `${lowRatingCount} düşük puanlı (<4.2★) ve ${missingSpecCount} ölçü/adet eksik rakip var — net özellik & iyi görselle öne çıkma fırsatı ${opportunityScore >= 65 ? 'YÜKSEK' : 'ORTA'}.`
      : `Rakiplerin çoğu yüksek puanlı ve açıklayıcı — farklılaşma için infografik görsel ve çoklu paket avantajı kullanın.`;

  const gapSummaryEn =
    lowRatingCount > 0 || missingSpecCount >= Math.ceil(total * 0.4)
      ? `${lowRatingCount} low-rated (<4.2★) and ${missingSpecCount} spec-light competitors found — entry opportunity is ${opportunityScore >= 65 ? 'HIGH' : 'MODERATE'} with clearer specs & photos.`
      : `Competitors are well-rated and descriptive — differentiate with infographics, bundles, and faster shipping.`;

  return {
    totalListings: total,
    medianPrice,
    avgRating,
    lowRatingCount,
    missingImageCount,
    missingSpecCount,
    opportunityScore,
    topKeywords,
    gapSummaryTr,
    gapSummaryEn,
  };
}

/* =========================================================================
 * 2. CAMPAIGN / DISCOUNT PROFIT SIMULATOR
 * ========================================================================= */

export interface CampaignCalcInput {
  salePrice: number;
  discountPct: number;
  unitCost: number;
  commissionPct: number;
  adSpendPct: number;
  withholdingPct: number;
  serviceFeeTry: number;
  shippingCost: number;
  vatPct: number;
  baselineNetProfit: number;
}

export interface CampaignCalcResult {
  discountedPrice: number;
  newNetProfit: number;
  newMarginPct: number;
  status: 'SAFE' | 'BREAK_EVEN' | 'LOSS';
  requiredVolumeMultiplier: number | null;
}

export function calculateCampaignDiscount(input: CampaignCalcInput): CampaignCalcResult {
  const discountedPrice = Number(
    (input.salePrice * (1 - Math.max(0, Math.min(90, input.discountPct)) / 100)).toFixed(2),
  );
  const comm = (discountedPrice * input.commissionPct) / 100;
  const ads = (discountedPrice * input.adSpendPct) / 100;
  const wh = (discountedPrice * input.withholdingPct) / 100;
  const vatDiff = ((discountedPrice - input.unitCost) * input.vatPct) / (100 + input.vatPct);
  const newNetProfit = Number(
    (
      discountedPrice -
      input.unitCost -
      comm -
      ads -
      wh -
      input.serviceFeeTry -
      input.shippingCost -
      Math.max(0, vatDiff)
    ).toFixed(2),
  );
  const newMarginPct = discountedPrice > 0 ? Number(((newNetProfit / discountedPrice) * 100).toFixed(1)) : 0;
  const status: CampaignCalcResult['status'] =
    newNetProfit < -0.01 ? 'LOSS' : newNetProfit < 5 ? 'BREAK_EVEN' : 'SAFE';

  const requiredVolumeMultiplier =
    input.baselineNetProfit > 0 && newNetProfit > 0
      ? Number((input.baselineNetProfit / newNetProfit).toFixed(1))
      : null;

  return {
    discountedPrice,
    newNetProfit,
    newMarginPct,
    status,
    requiredVolumeMultiplier,
  };
}

/* =========================================================================
 * 3. IMAGE GALLERY COMPARISON & SHOT-LIST SUGGESTIONS
 * ========================================================================= */

const SECTOR_SHOT_IDEAS_TR: Partial<Record<ProductSector, string[]>> = {
  APPAREL: [
    'Ön/arka/detay dikiş yakın çekimi + kumaş dokusu karesi',
    'Manken boy-kilo bilgili beden/ölçü tablosu infografiği',
    'Günlük kombin / kullanım anı (lifestyle) fotoğrafı',
  ],
  SHOES: [
    'Taban yüksekliği ve iç taban cm ölçüsünü gösteren infografik',
    'Ayakta duruş açısı (yandan & üstten) + esneklik detayı',
    'Su/malzeme dayanımını ve kutu içeriğini gösteren kare',
  ],
  ELECTRONICS: [
    'Kutu içeriği (adaptör, kablo, garanti belgesi) düz çekim (flat-lay)',
    'Uyumlu giriş/port ve teknik güç değerleri infografiği',
    'Gerçek kullanımda elde/masada ölçek gösteren fotoğraf',
  ],
  COSMETICS: [
    'İçerik & aktif bileşenler + cilt/saç tipi uygunluk kartı',
    'Doku/kıvam (swatch) ve damlalık/pompa yakın çekimi',
    'Ön/arka etiket yazılarının net okunduğu ml/gramaj karesi',
  ],
  BAGS: [
    'En×Boy×Derinlik (cm) çizimli ölçü infografiği',
    'İç göz/fermuar yerleşimi (telefon, cüzdan, laptop sığma testi)',
    'Omuzda/elde gerçek boyut algısı veren model karesi',
  ],
  HOME_FURNITURE: [
    'Ölçü çizgili teknik boyut infografiği (cm)',
    'Oda içinde gerçek ölçekli kullanım/dekor karesi',
    'Yüzey malzemesi ve kurulum/kutu içeriği yakın çekimi',
  ],
};

const DEFAULT_SHOT_IDEAS_TR = [
  'Net ölçü / adet / boyut çizgilerini gösteren infografik kare',
  'Kutu içeriğinde ne geldiğini tek bakışta gösteren flat-lay fotoğraf',
  'Gerçek kullanım ortamında (elde / masada) ölçek gösteren lifestyle kare',
];

const DEFAULT_SHOT_IDEAS_EN = [
  'Infographic photo showing exact dimensions, capacity, or pack count',
  'Flat-lay photo showing everything included inside the box',
  'Lifestyle shot showing real-world scale in hand or on a desk/room',
];

export function buildImageShotChecklist(
  ownImageCount: number,
  competitorImageCount: number | null,
  sector: ProductSector | undefined,
  lang: 'tr' | 'en',
): { gapNote: string; shotIdeas: string[] } {
  const ideas =
    lang === 'en'
      ? DEFAULT_SHOT_IDEAS_EN
      : (sector && SECTOR_SHOT_IDEAS_TR[sector]) || DEFAULT_SHOT_IDEAS_TR;

  if (competitorImageCount !== null && competitorImageCount > ownImageCount) {
    const diff = competitorImageCount - ownImageCount;
    return {
      gapNote:
        lang === 'en'
          ? `Competitor has ${diff} more photo(s) (${competitorImageCount} vs ${ownImageCount}). Add these high-converting shots:`
          : `Rakibin ${diff} adet daha fazla görseli var (${competitorImageCount} vs ${ownImageCount}). Öncelikli 3 çekim önerisi:`,
      shotIdeas: ideas,
    };
  }
  if (ownImageCount < 6) {
    return {
      gapNote:
        lang === 'en'
          ? `You have ${ownImageCount} photo(s). Aim for 6–10 photos using these angles:`
          : `İlanda ${ownImageCount} görsel var. Dönüşüm için şu 3 kareyle 6+ görsele çıkın:`,
      shotIdeas: ideas,
    };
  }
  return {
    gapNote:
      lang === 'en'
        ? `Strong photo count (${ownImageCount}). Check if you cover these 3 buyer-trust angles:`
        : `Görsel adedi güçlü (${ownImageCount}). Şu 3 güven karesinin galeride olduğundan emin olun:`,
    shotIdeas: ideas,
  };
}

/* =========================================================================
 * 4. CUSTOMER QUESTION READY-TO-SEND REPLY GENERATOR (LOCAL KEY-FREE)
 * ========================================================================= */

export function generateCustomerReplyLocal(
  question: string,
  productTitle: string,
  lang: 'tr' | 'en',
): string {
  const q = question.trim();
  const shortTitle = productTitle.slice(0, 60).trim() || (lang === 'en' ? 'this item' : 'ürünümüz');

  if (lang === 'en') {
    if (/(size|fit|small|large|tight|loose|dimension|measure|inch|cm)/i.test(q)) {
      return `Hi there! Thank you for asking about "${shortTitle}". We recommend checking the exact measurements listed in the description and gallery before ordering to ensure the best fit. If you share your measurement or preferred fit, we'll be happy to help confirm the right option!`;
    }
    if (/(ship|deliver|arrive|fast|when|express|track)/i.test(q)) {
      return `Hi! Thank you for your interest in "${shortTitle}". Orders are carefully inspected, packed, and dispatched within the processing time shown on the listing with full tracking. If you need it by a specific date, please let us know before ordering and we'll confirm the best shipping option.`;
    }
    if (/(return|refund|exchange|warranty|guarantee|broken|replace)/i.test(q)) {
      return `Hello! Your satisfaction matters to us. If anything arrives damaged or isn't quite right with "${shortTitle}", please message us before opening a return — we'll quickly arrange a replacement or solution for you.`;
    }
    if (/(include|come with|box|pack|how many|piece|lid|cable|battery|spare)/i.test(q)) {
      return `Hi there! Thanks for reaching out about "${shortTitle}". Every item listed in the "What's Included / Package Contents" section of our description is included in your order. Please let us know if you'd like us to double-check a specific part for you!`;
    }
    return `Hi! Thank you for your question about "${shortTitle}". Please review the specifications and photos on the listing for full details — and feel free to share any extra details you're checking so we can give you an exact answer before you order!`;
  }

  if (/(kalıp|beden|numara|dar|bol|ölçü|cm|en|boy|sığar|uyar)/i.test(q)) {
    return `Merhaba, "${shortTitle}" ürünümüze ilginiz için teşekkür ederiz. Yanlış beden/ölçü seçimi yaşamamanız için açıklama bölümündeki net ölçü tablosunu kontrol etmenizi öneririz. Dilerseniz kullanım ölçünüzü/kilonuzu paylaşırsanız size en uygun seçeneği memnuniyetle teyit ederiz.`;
  }
  if (/(kargo|teslim|ne zaman|bugün|yarın|hızlı|hangi kargo|gelir)/i.test(q)) {
    return `Merhaba, "${shortTitle}" siparişleriniz ürün sayfasında belirtilen hazırlık süresi içinde özenle paketlenerek takip numaralı kargoya teslim edilir. Acil teslimat ihtiyacınız varsa sipariş öncesi tarih paylaşırsanız size en net bilgiyi verelim.`;
  }
  if (/(iade|değişim|garanti|kırık|bozuk|hasar|eksik)/i.test(q)) {
    return `Merhaba, ürünümüz özenle kontrol edilerek koruyucu ambalajla gönderilir. Teslimat sonrası herhangi bir hasar veya uyumsuzluk yaşarsanız iade talebi açmadan önce bize mesaj atmanız yeterli; en hızlı şekilde çözüm veya değişim sağlarız.`;
  }
  if (/(kutu|paket|kaç adet|parça|yedek|adaptör|kablo|pil|başlık|kapak|dahil)/i.test(q)) {
    return `Merhaba, "${shortTitle}" ürünümüzün paket içeriği başlık ve açıklama bölümünde net olarak belirtilmiştir. Aklınıza takılan özel bir parça veya uyumluluk varsa yazmanız halinde hemen kontrol edip bilgi verelim.`;
  }
  return `Merhaba, "${shortTitle}" ürünümüze gösterdiğiniz ilgi için teşekkür ederiz. Detaylı teknik bilgi ve ölçüler ürün açıklamasında yer almaktadır; özellikle teyit etmek istediğiniz bir nokta varsa memnuniyetle yardımcı oluruz.`;
}

/* =========================================================================
 * 5. SAVED "MY PRODUCTS" COST PROFILES (chrome.storage.local)
 * ========================================================================= */

export const COST_PROFILES_STORAGE_KEY = 'shoplensCostProfiles';
export const MAX_COST_PROFILES = 40;

export interface SavedCostProfile {
  id: string;
  name: string;
  unitCost: number;
  commissionPct: number;
  shippingCost: number;
  returnCost: number;
  returnRatePct: number;
  adSpendPct: number;
  serviceFeeTry: number;
  withholdingPct: number;
  vatPct: number;
  desiL: number;
  desiW: number;
  desiH: number;
  desiKg: number;
  savedAt: string;
}

export function upsertCostProfile(
  profiles: SavedCostProfile[],
  profile: Omit<SavedCostProfile, 'id' | 'savedAt'>,
  nowIso: string = new Date().toISOString(),
): SavedCostProfile[] {
  const cleanName = profile.name.trim().slice(0, 60);
  if (!cleanName) return profiles;
  const existing = profiles.find((p) => p.name.toLowerCase() === cleanName.toLowerCase());
  const nextItem: SavedCostProfile = {
    ...profile,
    id: existing?.id || `cp_${Date.now()}`,
    name: cleanName,
    savedAt: nowIso,
  };
  return [nextItem, ...profiles.filter((p) => p.id !== nextItem.id)].slice(0, MAX_COST_PROFILES);
}

export function removeCostProfile(profiles: SavedCostProfile[], id: string): SavedCostProfile[] {
  return profiles.filter((p) => p.id !== id);
}

export async function loadCostProfiles(): Promise<SavedCostProfile[]> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return [];
  const res = await chrome.storage.local.get([COST_PROFILES_STORAGE_KEY]);
  const raw = res?.[COST_PROFILES_STORAGE_KEY];
  return Array.isArray(raw) ? (raw as SavedCostProfile[]) : [];
}

export async function saveCostProfiles(profiles: SavedCostProfile[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  await chrome.storage.local.set({ [COST_PROFILES_STORAGE_KEY]: profiles });
}
