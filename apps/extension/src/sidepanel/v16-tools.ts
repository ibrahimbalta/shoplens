import type { ProductInput, ProductSector } from '@shoplens/shared';
import { normalizeProductUrlKey } from './price-tracker';

/* =========================================================================
 * 1. DESI & ESTIMATED SHIPPING COST CALCULATOR
 * ========================================================================= */

export type CarrierPresetId =
  | 'trendyol_express'
  | 'aras'
  | 'yurtici'
  | 'mng'
  | 'etsy_export';

export interface CarrierPreset {
  id: CarrierPresetId;
  labelTr: string;
  labelEn: string;
  divisor: number; // 3000 TR domestic, 5000 international
  baseCostTry: number;
  perDesiTry: number;
  packagingTry: number;
}

export const CARRIER_PRESETS: CarrierPreset[] = [
  {
    id: 'trendyol_express',
    labelTr: 'Trendyol Express (Anlaşmalı)',
    labelEn: 'Trendyol Express (Contracted)',
    divisor: 3000,
    baseCostTry: 46,
    perDesiTry: 9.5,
    packagingTry: 10,
  },
  {
    id: 'aras',
    labelTr: 'Aras / Sürat (Anlaşmalı)',
    labelEn: 'Aras / Surat (Contracted)',
    divisor: 3000,
    baseCostTry: 52,
    perDesiTry: 11,
    packagingTry: 10,
  },
  {
    id: 'yurtici',
    labelTr: 'Yurtiçi Kargo (Anlaşmalı)',
    labelEn: 'Yurtici Cargo (Contracted)',
    divisor: 3000,
    baseCostTry: 58,
    perDesiTry: 12.5,
    packagingTry: 10,
  },
  {
    id: 'mng',
    labelTr: 'DHL / MNG (Anlaşmalı)',
    labelEn: 'DHL / MNG (Contracted)',
    divisor: 3000,
    baseCostTry: 55,
    perDesiTry: 11.5,
    packagingTry: 10,
  },
  {
    id: 'etsy_export',
    labelTr: 'Yurtdışı Mikro İhracat (÷5000)',
    labelEn: 'Int. Export Express (÷5000)',
    divisor: 5000,
    baseCostTry: 320,
    perDesiTry: 145,
    packagingTry: 20,
  },
];

export interface DesiInput {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  actualWeightKg: number;
  carrierId: CarrierPresetId;
}

export interface DesiResult {
  volumetricDesi: number;
  chargeableDesi: number;
  estimatedOutboundTry: number;
  estimatedReturnRoundTripTry: number;
  packagingTry: number;
  divisor: number;
}

export function calculateDesiShipping(input: DesiInput): DesiResult {
  const preset =
    CARRIER_PRESETS.find((c) => c.id === input.carrierId) ?? CARRIER_PRESETS[0]!;
  const l = Math.max(0, Number(input.lengthCm) || 0);
  const w = Math.max(0, Number(input.widthCm) || 0);
  const h = Math.max(0, Number(input.heightCm) || 0);
  const kg = Math.max(0, Number(input.actualWeightKg) || 0);

  const rawVol = (l * w * h) / preset.divisor;
  const volumetricDesi = Number(rawVol.toFixed(2));
  const chargeableDesi = Math.max(1, Math.ceil(Math.max(volumetricDesi, kg)));
  const extraUnits = Math.max(0, chargeableDesi - 1);
  const estimatedOutboundTry = Number(
    (preset.baseCostTry + extraUnits * preset.perDesiTry).toFixed(2),
  );
  const estimatedReturnRoundTripTry = Number(
    (estimatedOutboundTry * 2 + preset.packagingTry).toFixed(2),
  );

  return {
    volumetricDesi,
    chargeableDesi,
    estimatedOutboundTry,
    estimatedReturnRoundTripTry,
    packagingTry: preset.packagingTry,
    divisor: preset.divisor,
  };
}

/* =========================================================================
 * 2. COMPETITOR PRICE WATCHLIST (chrome.storage.local)
 * ========================================================================= */

export const WATCHLIST_STORAGE_KEY = 'shoplensWatchlist';
export const MAX_WATCHLIST_ITEMS = 50;

export interface WatchlistItem {
  urlKey: string;
  url: string;
  title: string;
  marketplace: string;
  currency: string;
  initialPrice: number;
  previousPrice: number;
  lastPrice: number;
  addedAt: string;
  updatedAt: string;
}

export function upsertWatchlistItem(
  list: WatchlistItem[],
  entry: {
    url: string;
    title: string;
    marketplace: string;
    price: number;
    currency: string;
  },
  nowIso: string = new Date().toISOString(),
): WatchlistItem[] {
  if (!entry.url || !Number.isFinite(entry.price) || entry.price <= 0) return list;
  const urlKey = normalizeProductUrlKey(entry.url);
  const curr = entry.currency.toUpperCase();
  const existing = list.find((it) => it.urlKey === urlKey);

  if (existing) {
    const updated: WatchlistItem = {
      ...existing,
      url: entry.url,
      title: entry.title.slice(0, 120),
      marketplace: entry.marketplace,
      currency: curr,
      previousPrice: existing.lastPrice,
      lastPrice: entry.price,
      updatedAt: nowIso,
    };
    return [updated, ...list.filter((it) => it.urlKey !== urlKey)];
  }

  const created: WatchlistItem = {
    urlKey,
    url: entry.url,
    title: entry.title.slice(0, 120),
    marketplace: entry.marketplace,
    currency: curr,
    initialPrice: entry.price,
    previousPrice: entry.price,
    lastPrice: entry.price,
    addedAt: nowIso,
    updatedAt: nowIso,
  };

  return [created, ...list].slice(0, MAX_WATCHLIST_ITEMS);
}

export function removeWatchlistItem(list: WatchlistItem[], urlKey: string): WatchlistItem[] {
  return list.filter((it) => it.urlKey !== urlKey);
}

export function getWatchlistChangePct(item: WatchlistItem): number {
  if (!item.initialPrice || item.initialPrice <= 0) return 0;
  return Math.round(((item.lastPrice - item.initialPrice) / item.initialPrice) * 100);
}

export async function loadWatchlist(): Promise<WatchlistItem[]> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return [];
  const res = await chrome.storage.local.get([WATCHLIST_STORAGE_KEY]);
  const raw = res?.[WATCHLIST_STORAGE_KEY];
  return Array.isArray(raw) ? (raw as WatchlistItem[]) : [];
}

export async function saveWatchlist(list: WatchlistItem[]): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  await chrome.storage.local.set({ [WATCHLIST_STORAGE_KEY]: list });
}

/* =========================================================================
 * 3. ANTI-RETURN PACKAGE INSERT / THANK-YOU CARD GENERATOR
 * ========================================================================= */

export interface PackageInsertCard {
  headline: string;
  greeting: string;
  careTips: string[];
  supportNote: string;
  reviewCta: string;
  plainText: string;
}

const SECTOR_CARE_TIPS_TR: Record<ProductSector, string[]> = {
  APPAREL: [
    'İlk yıkamayı 30°C’de, tersten ve benzer renklerle yapmanız önerilir.',
    'Formunu koruması için kurutma makinesi yerine sererek kurutun.',
    'Beden değişimi gerekirse etiketi çıkarmadan bizimle iletişime geçebilirsiniz.',
  ],
  SHOES: [
    'İlk denemeyi temiz ve kuru zeminde yapmanızı rica ederiz.',
    'Uzun ömürlü kullanım için nemli bezle temizleyip doğrudan ısıdan uzakta kurutun.',
    'Numara uyumuyla ilgili her soruda iade açmadan önce bize mesaj atabilirsiniz.',
  ],
  ELECTRONICS: [
    'İlk kullanımdan önce kutu içindeki güç/uyumluluk etiketini kontrol edin.',
    'Orijinal kablo/adaptör kullanımı cihaz performansını ve garantiyi korur.',
    'Kurulum veya bağlantı desteğine ihtiyacınız olursa mağaza mesajlarından bize ulaşın.',
  ],
  COSMETICS: [
    'İlk kullanım öncesi bilek içi küçük bir alanda test (patch test) yapmanız önerilir.',
    'Serin, kuru ve doğrudan güneş ışığından uzak ortamda saklayın.',
    'Kullanım rutini veya içerik sorularınız için uzman ekibimize mesaj atabilirsiniz.',
  ],
  BAGS: [
    'Formunu koruması için kullanmadığınızda içini yumuşak kağıtla doldurarak saklayın.',
    'Yüzeyi nemli bezle silin; kimyasal çözücü ve çamaşır makinesinden kaçının.',
    'Askı veya bölme kullanımıyla ilgili sorularınızda her zaman yanınızdayız.',
  ],
  WATCH_JEWELRY: [
    'Parlaklığını uzun süre koruması için parfüm, krem ve deniz suyundan uzak tutun.',
    'Kullanım sonrası yumuşak mikrofiber bezle silip kendi kutusunda muhafaza edin.',
    'Bakım veya hediye paketi talepleriniz için bize dilediğiniz an yazabilirsiniz.',
  ],
  PETSHOP: [
    'Evcil dostunuzun yeni ürüne kademeli alışması için ilk gün kısa süreli tanıtın.',
    'Hijyen için belirtilen periyotlarda ılık suyla temizleyip tamamen kurutun.',
    'Ölçü/uyumluluk konusunda desteğe ihtiyacınız olursa bize mesaj bırakın.',
  ],
  HOME_FURNITURE: [
    'Kurulumdan önce kutu içeriğindeki tüm parça ve vidaları kontrol edin.',
    'Temizlikte aşındırıcı kimyasallar yerine hafif nemli bez tercih edin.',
    'Eksik/hasarlı parça olursa iade yerine bize yazın; hızla yedek parça gönderelim.',
  ],
  BABY_TOYS: [
    'İlk kullanımdan önce ürünün tüm parçalarını kontrol edip uygun şekilde temizleyin.',
    'Güvenlik için belirtilen yaş aralığında ve yetişkin gözetiminde kullanılması önerilir.',
    'Herhangi bir parça veya kullanım sorusunda size hızla destek olmaktan mutluluk duyarız.',
  ],
  FOOD_SUPPLEMENT: [
    'Tazeliğini koruması için ambalaj ağzını kapalı tutarak serin ve kuru yerde saklayın.',
    'Tavsiye edilen tüketim tarihi ve porsiyon bilgisi ambalaj üzerinde yer alır.',
    'İçerik veya saklama koşullarıyla ilgili sorularınız için bize ulaşabilirsiniz.',
  ],
  BOOKS_STATIONERY: [
    'Ürünü nem ve doğrudan güneş ışığından uzak tutarak formunu koruyabilirsiniz.',
    'Baskı/kargo kaynaklı herhangi bir sorun fark ederseniz bize hemen mesaj atın.',
    'Toplu veya hediye siparişlerinizde memnuniyetle yardımcı oluruz.',
  ],
  AUTO_HARDWARE: [
    'Montaj öncesinde model ve ölçü uyumluluğunu tekrar kontrol etmeniz önerilir.',
    'Uzun ömürlü performans için talimatlarda belirtilen değer aralığında kullanın.',
    'Uyumluluk veya montaj desteği için mağazamıza mesaj bırakabilirsiniz.',
  ],
  GENERAL: [
    'İlk kullanımdan önce ürün üzerindeki kısa bilgilendirmeyi gözden geçirmenizi öneririz.',
    'Beklediğinizden farklı bir durum olursa iade sürecinden önce bize yazın; hızla çözelim.',
    'Özenle paketlenen siparişinizin keyifle kullanılmasını dileriz.',
  ],
};

const SECTOR_CARE_TIPS_EN: Record<ProductSector, string[]> = {
  APPAREL: [
    'Wash inside out at 30°C with similar colors for lasting softness.',
    'Air dry flat to preserve shape and fabric quality.',
    'Need a different size? Message us before opening a return — we are happy to help.',
  ],
  SHOES: [
    'Please try on indoors on a clean, dry surface first.',
    'Wipe gently with a damp cloth and dry away from direct heat.',
    'Questions about fit? Reach out via store messages anytime.',
  ],
  ELECTRONICS: [
    'Check voltage and compatibility labels before first use.',
    'Use recommended cables/adapters to maintain performance and warranty.',
    'Message us directly for quick setup or troubleshooting help.',
  ],
  COSMETICS: [
    'We recommend a quick patch test before full application.',
    'Store in a cool, dry place away from direct sunlight.',
    'Reach out anytime for usage tips or ingredient questions.',
  ],
  BAGS: [
    'Stuff lightly with tissue paper when not in use to keep its shape.',
    'Clean with a soft damp cloth; avoid harsh chemicals or machine washing.',
    'Questions about straps or care? We are just a message away.',
  ],
  WATCH_JEWELRY: [
    'Avoid direct contact with perfume, lotions, and water to keep its shine.',
    'Wipe gently with a soft cloth and store in its pouch after wear.',
    'Message us anytime for care advice or gift requests.',
  ],
  PETSHOP: [
    'Introduce your pet gradually for a comfortable first experience.',
    'Clean with warm water and let dry fully before reuse.',
    'Need sizing or fit advice? Message us before returning.',
  ],
  HOME_FURNITURE: [
    'Verify all included hardware and parts before starting assembly.',
    'Wipe clean with a soft damp cloth; avoid abrasive cleaners.',
    'Missing or damaged part? Message us first for a fast replacement.',
  ],
  BABY_TOYS: [
    'Inspect all pieces and clean gently before first play.',
    'Recommended for the stated age group under adult supervision.',
    'Reach out anytime if you need help with any part.',
  ],
  FOOD_SUPPLEMENT: [
    'Reseal tightly and keep in a cool, dry place away from sunlight.',
    'Check label for best-before date and serving instructions.',
    'Message us with any storage or ingredient questions.',
  ],
  BOOKS_STATIONERY: [
    'Store away from moisture and direct sunlight to protect paper quality.',
    'Noticed a shipping or print issue? Message us right away for a quick fix.',
    'We are happy to help with bulk or gift orders.',
  ],
  AUTO_HARDWARE: [
    'Confirm model and size compatibility prior to installation.',
    'Operate within the rated limits listed on the packaging.',
    'Reach out anytime for installation or compatibility guidance.',
  ],
  GENERAL: [
    'Please review the included care details before first use.',
    'Something not quite right? Message us before opening a return so we can fix it fast.',
    'We hope you love your order!',
  ],
};

export function generatePackageInsertCard(
  product: ProductInput,
  sector: ProductSector,
  brandOrStoreName: string,
  lang: 'tr' | 'en',
): PackageInsertCard {
  const store = (brandOrStoreName || product.brand || (lang === 'en' ? 'Our Store' : 'Mağazamız')).trim();
  const tips =
    lang === 'en'
      ? SECTOR_CARE_TIPS_EN[sector] ?? SECTOR_CARE_TIPS_EN.GENERAL
      : SECTOR_CARE_TIPS_TR[sector] ?? SECTOR_CARE_TIPS_TR.GENERAL;

  const headline =
    lang === 'en'
      ? `Thank You for Your Order!`
      : `Siparişiniz İçin Teşekkür Ederiz!`;
  const greeting =
    lang === 'en'
      ? `Your "${product.title.slice(0, 70)}" was carefully inspected and packed by ${store}.`
      : `"${product.title.slice(0, 70)}" siparişiniz ${store} ekibi tarafından özenle kontrol edilip paketlendi.`;
  const supportNote =
    lang === 'en'
      ? `Before opening a return, please send us a quick message — we resolve 9 out of 10 issues faster directly!`
      : `İade talebi açmadan önce mağaza mesajlarından bize yazarsanız sorunu çok daha hızlı çözebiliriz.`;
  const reviewCta =
    lang === 'en'
      ? `Loved your order? A quick 5-star review helps small businesses like ours grow. ★ ★ ★ ★ ★`
      : `Ürününüzü beğendiyseniz kısa bir yorum bırakarak mağazamıza destek olabilirsiniz. ★ ★ ★ ★ ★`;

  const plainText = [
    headline,
    greeting,
    '',
    lang === 'en' ? 'QUICK CARE & USAGE TIPS:' : 'KISA KULLANIM & BAKIM İPUÇLARI:',
    ...tips.map((t) => `• ${t}`),
    '',
    supportNote,
    reviewCta,
  ].join('\n');

  return { headline, greeting, careTips: tips, supportNote, reviewCta, plainText };
}

function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function openPrintableInsertCard(
  card: PackageInsertCard,
  storeName: string,
  lang: 'tr' | 'en',
): boolean {
  const safeStore = escapeHtml(storeName || 'ShopLens');
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(card.headline)} — ${safeStore}</title>
<style>
  @page { size: 105mm 148mm; margin: 0; }
  body { margin: 0; padding: 16px; background: #f4f4f2; font-family: Inter, system-ui, -apple-system, sans-serif; color: #111318; display:flex; align-items:center; justify-content:center; min-height:100vh; box-sizing:border-box; }
  .card { width: 105mm; min-height: 138mm; background: #fff; border: 2px solid #0B3B36; border-radius: 14px; padding: 24px 22px; box-sizing: border-box; display:flex; flex-direction:column; justify-content:space-between; }
  .brand { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #0B3B36; font-weight: 800; margin-bottom: 12px; }
  h1 { font-size: 22px; line-height: 1.15; margin: 0 0 10px; color: #0B3B36; }
  .greet { font-size: 12px; line-height: 1.5; color: #3f3f46; margin: 0 0 14px; }
  .tips { background: #F2FAF7; border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px 14px; }
  .tips h2 { font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: #065f46; margin: 0 0 8px; }
  .tips ul { margin: 0; padding-left: 16px; font-size: 11px; line-height: 1.55; color: #111318; }
  .tips li { margin-bottom: 5px; }
  .support { margin-top: 14px; font-size: 10.5px; line-height: 1.45; color: #52525b; border-top: 1px dashed #d4d4d8; padding-top: 10px; }
  .review { margin-top: 10px; font-size: 11px; font-weight: 700; color: #0B3B36; text-align: center; }
  .noprint { position: fixed; top: 12px; right: 12px; background: #0B3B36; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font-weight: 700; cursor: pointer; }
  @media print { body { background: #fff; padding: 0; } .noprint { display: none; } }
</style>
</head>
<body>
  <button id="shoplens-print-btn" class="noprint">${lang === 'en' ? 'Print / Save PDF' : 'Yazdır / PDF Kaydet'}</button>
  <div class="card">
    <div>
      <div class="brand">${safeStore}</div>
      <h1>${escapeHtml(card.headline)}</h1>
      <p class="greet">${escapeHtml(card.greeting)}</p>
      <div class="tips">
        <h2>${lang === 'en' ? 'Care & Usage Tips' : 'Kısa Kullanım & Bakım İpuçları'}</h2>
        <ul>${card.careTips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </div>
    </div>
    <div>
      <p class="support">${escapeHtml(card.supportNote)}</p>
      <div class="review">${escapeHtml(card.reviewCta)}</div>
    </div>
  </div>
</body>
</html>`;

  // Do NOT pass noopener/noreferrer here — Chrome MV3 blocks document.write on detached about:blank windows.
  const win = window.open('', '_blank', 'width=560,height=740');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  // Attach print handler via JS (MV3 CSP blocks inline onclick handlers).
  const printBtn = win.document.getElementById('shoplens-print-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      win.focus();
      win.print();
    });
  }
  win.focus();
  return true;
}

/* =========================================================================
 * 4. AGENCY / TEAM BATCH URL PARSER
 * ========================================================================= */

export const MAX_BATCH_URLS = 20;

export function parseBatchUrls(rawText: string, max: number = MAX_BATCH_URLS): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const u = new URL(trimmed);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') continue;
      const href = u.href;
      if (seen.has(href)) continue;
      seen.add(href);
      urls.push(href);
      if (urls.length >= max) break;
    } catch {
      // skip invalid line
    }
  }
  return urls;
}
