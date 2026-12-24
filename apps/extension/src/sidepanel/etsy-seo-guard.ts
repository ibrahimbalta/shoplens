import type { ProductInput } from '@shoplens/shared';

export interface EtsyIpRiskMatch {
  term: string;
  kind: 'TRADEMARK' | 'COPYCAT_PHRASE';
}

export interface EtsySeoCheck {
  id: string;
  labelTr: string;
  labelEn: string;
  status: 'ok' | 'warn' | 'fail';
  detailTr: string;
  detailEn: string;
}

export interface EtsyDeepSeoReport {
  score: number;
  mobileTitlePreview: string;
  descSnippetPreview: string;
  ipMatches: EtsyIpRiskMatch[];
  multiWordTagCount: number;
  totalTagCount: number;
  repeatedWords: string[];
  checks: EtsySeoCheck[];
}

// Well-known high-risk IP / trademarked terms frequently triggering Etsy takedowns.
// NOTE: Strictly an informational pre-check — NOT legal advice or exhaustive database.
const HIGH_RISK_TRADEMARKS = [
  'disney',
  'mickey mouse',
  'minnie mouse',
  'marvel',
  'avengers',
  'spider-man',
  'spiderman',
  'iron man',
  'batman',
  'superman',
  'star wars',
  'baby yoda',
  'mandalorian',
  'yoda',
  'harry potter',
  'hogwarts',
  'gryffindor',
  'slytherin',
  'pokemon',
  'pokémon',
  'pikachu',
  'nintendo',
  'super mario',
  'zelda',
  'minecraft',
  'roblox',
  'barbie',
  'lego',
  'hello kitty',
  'sanrio',
  'kuromi',
  'bluey',
  'peppa pig',
  'paw patrol',
  'grinch',
  'nike',
  'adidas',
  'puma',
  'gucci',
  'louis vuitton',
  'chanel',
  'prada',
  'dior',
  'hermes',
  'balenciaga',
  'rolex',
  'tiffany',
  'cartier',
  'stanley cup',
  'stanley tumbler',
  'hydro flask',
  'yeti',
  'lululemon',
  'crocs',
  'ugg',
  'starbucks',
  'coca-cola',
  'coca cola',
  'harley davidson',
  'taylor swift',
  'swiftie',
  'beyonce',
  'netflix',
  'nba',
  'nfl',
  'fifa',
  'iphone',
  'airpods',
  'cricut',
  'louis vuitton',
  'burberry',
  'versace',
  'fendi',
];

const COPYCAT_PHRASES = [
  'inspired by',
  'in the style of',
  'dupe',
  'replica',
  'knockoff',
  'knock-off',
  'lookalike',
  'look-alike',
  'bootleg',
  'designer inspired',
];

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesWholeTerm(haystack: string, term: string): boolean {
  // Word-boundary check so "apple" never matches "pineapple", "lego" never matches "category"
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegex(term)}($|[^\\p{L}\\p{N}])`, 'iu');
  return re.test(haystack);
}

/**
 * Pure local pre-check for high-risk trademarks and "inspired by / dupe" phrasing.
 * Never claims legal certainty — helps sellers spot common Etsy IP strike triggers before publishing.
 */
export function checkEtsyIpTrademarkRisks(text: string): EtsyIpRiskMatch[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  const matches: EtsyIpRiskMatch[] = [];
  const seen = new Set<string>();

  for (const term of HIGH_RISK_TRADEMARKS) {
    const key = term.toLowerCase();
    if (seen.has(key)) continue;
    if (matchesWholeTerm(cleaned, term)) {
      seen.add(key);
      matches.push({ term, kind: 'TRADEMARK' });
    }
  }

  for (const phrase of COPYCAT_PHRASES) {
    const key = phrase.toLowerCase();
    if (seen.has(key)) continue;
    if (matchesWholeTerm(cleaned, phrase)) {
      seen.add(key);
      matches.push({ term: phrase, kind: 'COPYCAT_PHRASE' });
    }
  }

  return matches;
}

const STOP_WORDS_REPEAT = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'your',
  'gift',
  'set',
  'size',
  'new',
  've',
  'ile',
  'için',
  'bir',
]);

export function findRepeatedTitleWords(title: string): string[] {
  const counts = new Map<string, number>();
  const words = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS_REPEAT.has(w) && !/^\d+$/.test(w));
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, count]) => count >= 3)
    .map(([word]) => word);
}

/**
 * Pure read-only Etsy SEO & ranking-signal analyzer based strictly on extracted page data.
 */
export function analyzeEtsySeoDeep(
  product: ProductInput,
  etsyTags: string[],
  options: { hasShippingInfo?: boolean; rating?: number } = {},
): EtsyDeepSeoReport {
  const title = product.title.trim();
  const desc = product.description.trim();
  const combinedForIp = [title, desc.slice(0, 1500), etsyTags.join(' ')].join(' ');
  const ipMatches = checkEtsyIpTrademarkRisks(combinedForIp);
  const repeatedWords = findRepeatedTitleWords(title);

  const mobileTitlePreview = title.slice(0, 40);
  const descSnippetPreview = desc.replace(/\s+/g, ' ').slice(0, 160);
  const startsWithFluff = /^(sale|discount|cheap|best|free shipping|hot deal|wow|promo|indirim|ucuz|kampanya)\b/i.test(
    title,
  );
  const isAllCaps = title.length > 15 && title === title.toUpperCase();
  const multiWordTagCount = etsyTags.filter((t) => t.trim().includes(' ')).length;
  const imgCount = product.images.length;

  const checks: EtsySeoCheck[] = [
    {
      id: 'ip_risk',
      labelTr: 'Telif / Marka (IP) Ön Kontrolü',
      labelEn: 'Trademark / IP Risk Pre-Check',
      status: ipMatches.length === 0 ? 'ok' : 'fail',
      detailTr:
        ipMatches.length === 0
          ? 'Bilinen yüksek riskli marka veya "inspired by / dupe" ifadesi görülmedi.'
          : `${ipMatches.length} riskli ifade tespit edildi: ${ipMatches.map((m) => m.term).slice(0, 5).join(', ')} (mağaza kapanma/ihlal riski!).`,
      detailEn:
        ipMatches.length === 0
          ? 'No common high-risk trademark or "inspired by / dupe" phrases found.'
          : `${ipMatches.length} risky term(s) found: ${ipMatches.map((m) => m.term).slice(0, 5).join(', ')} (possible IP strike risk!).`,
    },
    {
      id: 'mobile_hook',
      labelTr: 'Mobil Başlık (İlk 40 Karakter)',
      labelEn: 'Mobile Title Hook (First 40 Chars)',
      status:
        title.length >= 25 && !startsWithFluff && !isAllCaps && repeatedWords.length === 0
          ? 'ok'
          : isAllCaps || startsWithFluff
            ? 'fail'
            : 'warn',
      detailTr: isAllCaps
        ? 'Başlık TAMAMI BÜYÜK HARF — spam algısı ve düşük tıklanma yaratır.'
        : startsWithFluff
          ? 'Başlık "Sale / Free Shipping" gibi dolgu kelimeyle başlıyor; ana ürün adını başa alın.'
          : repeatedWords.length > 0
            ? `Başlıkta aynı kelime 3+ kez tekrarlanıyor (${repeatedWords.join(', ')}) — keyword stuffing riski.`
            : title.length < 25
              ? `Başlık kısa (${title.length} krk); Etsy’de 60–130 karakter arası aranan kelimeler önerilir.`
              : `Ana kelime ilk 40 karakterde temiz görünüyor (${title.length}/140 krk).`,
      detailEn: isAllCaps
        ? 'ALL-CAPS title hurts trust and looks spammy in Etsy search.'
        : startsWithFluff
          ? 'Title starts with filler ("Sale / Free Shipping") — lead with the core product phrase.'
          : repeatedWords.length > 0
            ? `Keyword stuffing risk: "${repeatedWords.join(', ')}" repeated 3+ times in title.`
            : title.length < 25
              ? `Title is short (${title.length} chars) — aim for 60–130 chars of buyer search terms.`
              : `Clean mobile hook in first 40 chars (${title.length}/140 chars).`,
    },
    {
      id: 'long_tail_tags',
      labelTr: 'Çok Kelimeli Etiket Gücü (13 Etiket)',
      labelEn: 'Multi-Word Long-Tail Tags (13 Tags)',
      status: etsyTags.length >= 10 && multiWordTagCount >= 6 ? 'ok' : multiWordTagCount >= 3 ? 'warn' : 'fail',
      detailTr: `${etsyTags.length}/13 etiket üretildi (${multiWordTagCount} tanesi çok kelimeli / long-tail, ≤20 krk).`,
      detailEn: `${etsyTags.length}/13 tags ready (${multiWordTagCount} multi-word long-tail phrases, ≤20 chars).`,
    },
    {
      id: 'desc_snippet',
      labelTr: 'İlk 160 Karakter (Google & Mobil Önizleme)',
      labelEn: 'First 160 Chars (Google & Mobile Preview)',
      status: desc.length >= 160 ? 'ok' : desc.length >= 70 ? 'warn' : 'fail',
      detailTr:
        desc.length >= 160
          ? 'Açıklama girişi Google araması ve Etsy mobil önizlemesi için yeterli derinlikte.'
          : desc.length >= 70
            ? `Açıklama girişi kısa (${desc.length} krk); ana kullanım/ölçü faydasını ilk 160 karaktere taşıyın.`
            : `Açıklama çok kısa (${desc.length} krk) — Etsy açıklama kelimelerini de sıralamada kullanır.`,
      detailEn:
        desc.length >= 160
          ? 'Description opening is rich enough for Google & Etsy mobile snippets.'
          : desc.length >= 70
            ? `Opening is short (${desc.length} chars) — place key keywords & specs in the first 160 chars.`
            : `Description too short (${desc.length} chars) — Etsy indexes opening keywords for ranking.`,
    },
    {
      id: 'gallery_depth',
      labelTr: 'Görsel & Video Alanı (Etsy: 10 Foto + 1 Video)',
      labelEn: 'Gallery Depth (Etsy: 10 Photos + 1 Video)',
      status: imgCount >= 8 ? 'ok' : imgCount >= 4 ? 'warn' : 'fail',
      detailTr:
        imgCount >= 8
          ? `${imgCount} görsel güçlü! Ek olarak 15 sn ürün videosu eklemek dönüşümü artırır.`
          : `${imgCount}/10 görsel tespit edildi — 7–10 açı + 1 kısa video Etsy kalite puanını yükseltir.`,
      detailEn:
        imgCount >= 8
          ? `${imgCount} photos is strong! Adding a 5–15s listing video boosts conversion further.`
          : `${imgCount}/10 photos detected — 7–10 photos plus a short video lift listing quality score.`,
    },
    {
      id: 'shipping_signal',
      labelTr: 'Kargo Fiyatı & Rekabet Sinyali',
      labelEn: 'Shipping Price & Ranking Signal',
      status: options.hasShippingInfo ? 'ok' : 'warn',
      detailTr: options.hasShippingInfo
        ? 'Sayfada kargo bilgisi tespit edildi. Rekabetçi veya ücretsiz kargo (ör. ABD $35+) sıralamayı güçlendirir.'
        : 'Kargo bilgisi net görünmüyor — Etsy sıralamasında düşük/ücretsiz kargo önemli bir avantajdır.',
      detailEn: options.hasShippingInfo
        ? 'Shipping info detected on page. Competitive or free shipping (e.g., US $35+) boosts ranking.'
        : 'Shipping cue not clearly visible — lower or free shipping directly helps Etsy search rank.',
    },
  ];

  const score = Math.round(
    (checks.reduce((sum, c) => sum + (c.status === 'ok' ? 1 : c.status === 'warn' ? 0.5 : 0), 0) /
      checks.length) *
      100,
  );

  return {
    score,
    mobileTitlePreview,
    descSnippetPreview,
    ipMatches,
    multiWordTagCount,
    totalTagCount: etsyTags.length,
    repeatedWords,
    checks,
  };
}

export function isEtsyUrl(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    return host === 'etsy.com' || host.endsWith('.etsy.com');
  } catch {
    return /etsy\.com/i.test(rawUrl);
  }
}
