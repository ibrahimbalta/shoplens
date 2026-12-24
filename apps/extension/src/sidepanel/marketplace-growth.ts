import type { ProductInput } from '@shoplens/shared';

export interface AmazonListingKit {
  bullets: string[];
  backendSearchTerms: string;
  backendBytes: number;
}

const STOP_WORDS = new Set([
  've',
  'ile',
  'için',
  'olan',
  'bir',
  'çok',
  'daha',
  'gibi',
  'olarak',
  'ürün',
  'yeni',
  'özel',
  'kaliteli',
  'uygun',
  'model',
  'adet',
  'the',
  'and',
  'for',
  'with',
  'from',
  'your',
  'this',
  'that',
  'are',
  'was',
  'has',
  'have',
  'not',
  'but',
  'all',
  'can',
  'you',
  'our',
  'its',
  'into',
  'also',
  'very',
]);

function normalizeToken(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .trim();
}

function byteLengthUtf8(str: string): number {
  return new TextEncoder().encode(str).length;
}

/**
 * Etsy kuralına birebir uygun (en fazla 13 etiket, her biri ≤ 20 karakter)
 * gerçek ürün verilerinden üretilen SEO etiket listesi.
 */
export function generateEtsyTags(product: ProductInput): string[] {
  const tags: string[] = [];
  const seen = new Set<string>();

  const pushTag = (raw: string) => {
    const clean = raw
      .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
    if (clean.length < 3 || clean.length > 20) return;
    if (seen.has(clean)) return;
    seen.add(clean);
    tags.push(clean);
  };

  // Extract words from title, category leaf, brand, and attribute values
  const categoryLeaf = product.category
    ? product.category.split('>').pop()?.trim() ?? ''
    : '';
  const sourceText = [
    product.title,
    categoryLeaf,
    ...Object.values(product.attributes).slice(0, 6),
    ...Object.values(product.dimensions).slice(0, 4),
  ].join(' ');

  const words = sourceText
    .split(/[\s,;|/()]+/)
    .map(normalizeToken)
    .filter((w) => w.length >= 3 && w.length <= 18 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  const uniqueWords = Array.from(new Set(words));

  // 1. Prefer high-intent 2-word phrases WITHIN meaningful title segments (never across "-", "|", or numbers)
  const titleSegments = product.title
    .split(/[-–—|/,;•()]+|\b\d+\b/)
    .map((seg) =>
      seg
        .split(/\s+/)
        .map(normalizeToken)
        .filter((w) => w.length >= 3 && w.length <= 18 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)),
    )
    .filter((seg) => seg.length >= 2);

  for (const seg of titleSegments) {
    for (let i = 0; i < seg.length - 1 && tags.length < 8; i++) {
      const pair = `${seg[i]} ${seg[i + 1]}`;
      if (pair.length <= 20) {
        pushTag(pair);
      }
    }
  }

  // 2. Add category leaf if short enough
  if (categoryLeaf && categoryLeaf.length <= 20) {
    pushTag(categoryLeaf);
  }

  // 3. Add contextual single keywords from title / attributes
  for (const w of uniqueWords) {
    if (tags.length >= 13) break;
    pushTag(w);
  }

  // 4. Add relevant product-type modifiers only if grounded in title/description
  const fullLower = `${product.title} ${product.description}`.toLowerCase();
  const groundedModifiers: [RegExp, string][] = [
    [/handmade|handcrafted|el\s*yapımı/i, 'handmade gift'],
    [/gift|hediye/i, 'gift idea'],
    [/custom|personalized|kişiye\s*özel/i, 'personalized gift'],
    [/printable|digital|dijital/i, 'digital download'],
    [/editable|template|şablon/i, 'editable template'],
    [/candle|mum/i, 'scented candle'],
    [/mug|cup|kupa/i, 'ceramic mug'],
    [/soy\s*wax|soya/i, 'soy wax candle'],
    [/cotton|pamuk/i, 'cotton fabric'],
    [/leather|deri/i, 'leather craft'],
    [/wood|ahşap/i, 'wooden decor'],
  ];
  for (const [regex, tag] of groundedModifiers) {
    if (tags.length >= 13) break;
    if (regex.test(fullLower)) pushTag(tag);
  }

  return tags.slice(0, 13);
}

/**
 * Amazon standartlarına uygun 5 dönüşüm odaklı bullet point ve
 * ≤ 249 byte backend search terms (başlıkta geçmeyen kelimeler) üretir.
 */
export function generateAmazonListingKit(product: ProductInput): AmazonListingKit {
  const bullets: string[] = [];

  const title = product.title.trim();
  const brand = product.brand?.trim();
  const attrEntries = Object.entries(product.attributes).slice(0, 6);
  const dimEntries = Object.entries(product.dimensions).slice(0, 4);
  const isTurkish =
    product.marketplace === 'TRENDYOL' ||
    product.marketplace === 'HEPSIBURADA' ||
    product.marketplace === 'N11' ||
    /[ğüşöçıİĞÜŞÖÇ]/.test(`${title} ${product.description}`);

  // Clean marketplace-specific promo boilerplate from description sentences
  const cleanFirstSentence = product.description
    .split(/[.!?\n]/)
    .map((s) => s.trim())
    .find(
      (s) =>
        s.length >= 20 &&
        !/(trendyol['’]?a\s+özel|hepsiburada['’]?ya\s+özel|n11['’]?e\s+özel|yorumlarını\s+inceleyin|kampanya\s+fiyat)/i.test(
          s,
        ),
    );

  // Bullet 1: Core value proposition
  if (isTurkish) {
    bullets.push(
      brand
        ? `ORİJİNAL ${brand.toUpperCase()} KALİTESİ: ${title} — günlük kullanımda güvenilir ve uzun ömürlü performans için tasarlandı.`
        : `ÖNE ÇIKAN TASARIM: ${title} — pratik ve uzun ömürlü kullanım sunar.`,
    );
  } else {
    bullets.push(
      brand
        ? `ORIGINAL ${brand.toUpperCase()} QUALITY: ${title} — designed for reliable daily use and consistent results.`
        : `CORE DESIGN: ${title} — crafted for dependable performance and clean presentation.`,
    );
  }

  // Bullet 2: Dimensions / Capacity / Fit
  if (dimEntries.length > 0) {
    bullets.push(
      isTurkish
        ? `NET ÖLÇÜ & KAPASİTE: ${dimEntries.map(([k, v]) => `${k}: ${v}`).join(' • ')} — iade yaşamamak için sipariş öncesi ölçüleri kontrol edin.`
        : `PRECISE MEASUREMENTS: ${dimEntries.map(([k, v]) => `${k}: ${v}`).join(' • ')} — verify dimensions before ordering to avoid returns.`,
    );
  } else {
    bullets.push(
      isTurkish
        ? 'TEKNİK ÖZELLİKLER: Sipariş öncesinde ürün ölçü, yaş/beden ve uyumluluk bilgilerini kontrol etmeniz önerilir.'
        : 'CLEAR SPECIFICATIONS: Check listed size, capacity, and compatibility details prior to checkout for the right fit.',
    );
  }

  // Bullet 3: Materials / Technical specs
  if (attrEntries.length > 0) {
    bullets.push(
      isTurkish
        ? `TEMEL ÖZELLİKLER: ${attrEntries
            .slice(0, 4)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ')}.`
        : `KEY SPECIFICATIONS: ${attrEntries
            .slice(0, 4)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' | ')}.`,
    );
  } else if (cleanFirstSentence) {
    bullets.push(
      isTurkish
        ? `ÜRÜN DETAYLARI: ${cleanFirstSentence.slice(0, 180)}.`
        : `PRODUCT DETAILS: ${cleanFirstSentence.slice(0, 180)}.`,
    );
  }

  // Bullet 4: Variant / Package options or use-case
  if (product.variants.length > 0) {
    const opts = product.variants
      .slice(0, 5)
      .map((v) => [v.color, v.size].filter(Boolean).join(' / '))
      .filter(Boolean)
      .join(', ');
    if (isTurkish) {
      bullets.push(
        opts
          ? `MEVCUT SEÇENEKLER: ${opts} — ihtiyacınıza uygun seçeneği sipariş ekranından seçebilirsiniz.`
          : `PAKET İÇERİĞİ: ${title} güvenli ve koruyucu ambalajıyla gönderilir.`,
      );
    } else {
      bullets.push(
        opts
          ? `AVAILABLE OPTIONS: Offered in ${opts} — choose your preferred option directly on the listing.`
          : `PACKAGE READY: Includes ${title} packaged securely for safe delivery.`,
      );
    }
  } else {
    bullets.push(
      isTurkish
        ? 'BAKIM & PAKETLEME: Ürün özenle kontrol edilip koruyucu ambalajla gönderilir; uzun ömür için bakım talimatlarına uyun.'
        : 'CARE & PACKAGING: Carefully inspected and packed to arrive safely; follow included care guidelines for lasting quality.',
    );
  }

  // Bullet 5: Buyer confidence / anti-return clarity
  bullets.push(
    isTurkish
      ? 'GÜVENLE SİPARİŞ VERİN: Satın almadan önce tüm görselleri ve özellikleri inceleyin; ölçü veya uyumluluk sorularınızı mesajla sorabilirsiniz.'
      : 'ORDER WITH CONFIDENCE: Review all gallery photos and specifications before purchase; reach out anytime for sizing or compatibility questions.',
  );

  // Backend search terms: exclude words already present in title, stay strictly <= 249 UTF-8 bytes
  const titleWords = new Set(
    title
      .split(/[\s,;|/()\-–—]+/)
      .map(normalizeToken)
      .filter(Boolean),
  );
  const candidateText = [
    product.category ?? '',
    product.description,
    ...Object.entries(product.attributes).flatMap(([k, v]) => [k, String(v)]),
    ...Object.entries(product.dimensions).flatMap(([k, v]) => [k, String(v)]),
  ].join(' ');

  const backendWords: string[] = [];
  const seenBackend = new Set<string>();
  let currentBytes = 0;

  for (const rawWord of candidateText.split(/[\s,;|/()\-–—.:;!?]+/)) {
    const tok = normalizeToken(rawWord);
    if (tok.length < 3 || tok.length > 24) continue;
    if (STOP_WORDS.has(tok) || titleWords.has(tok) || seenBackend.has(tok)) continue;
    if (/^\d+$/.test(tok)) continue;
    const addition = backendWords.length === 0 ? tok : ` ${tok}`;
    const addBytes = byteLengthUtf8(addition);
    if (currentBytes + addBytes > 249) break;
    seenBackend.add(tok);
    backendWords.push(tok);
    currentBytes += addBytes;
  }

  const backendSearchTerms = backendWords.join(' ');
  return {
    bullets: bullets.slice(0, 5),
    backendSearchTerms,
    backendBytes: byteLengthUtf8(backendSearchTerms),
  };
}
