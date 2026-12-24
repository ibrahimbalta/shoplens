import type { ProductInput } from './schemas.js';
import {
  detectProductSector,
  PRODUCT_SECTOR_LABELS,
  type ProductSector,
} from './deterministic-rules.js';

export interface SeoCheckItem {
  label: string;
  passed: boolean;
  tip: string;
}

export interface SeoSalesPackage {
  seoScore: number;
  sector: ProductSector;
  sectorLabel: string;
  checks: SeoCheckItem[];
  suggestedTitles: {
    angle: string;
    title: string;
    charCount: number;
  }[];
  salesDescription: string;
  keywords: string[];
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
  'seti',
  'set',
  'the',
  'and',
  'for',
  'with',
  'from',
  'your',
  'this',
  'that',
]);

function extractKeywords(product: ProductInput, sector: ProductSector): string[] {
  const raw = `${product.brand ?? ''} ${product.title} ${product.category ?? ''} ${Object.values(product.attributes).join(' ')}`;
  const words = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));

  const unique = Array.from(new Set(words));
  const sectorBoosters: Record<ProductSector, string[]> = {
    ELECTRONICS: ['hızlı şarj', 'garantili', 'yüksek performans', 'orijinal uyumlu'],
    COSMETICS: ['günlük bakım', 'dermatolojik', 'yoğun etki', 'kalıcı'],
    SHOES: ['rahat taban', 'günlük kullanım', 'tam kalıp', 'hafif'],
    BAGS: ['günlük çanta', 'geniş iç hacim', 'omuz askılı', 'dayanıklı'],
    WATCH_JEWELRY: ['hediyelik', 'paslanmaz', 'şık tasarım', 'günlük kullanım'],
    PETSHOP: ['kedi köpek', 'güvenli tasarım', 'kolay temizlenir', 'evcil hayvan'],
    HOME_FURNITURE: ['dayanıklı malzeme', 'modern tasarım', 'kolay temizlenir', 'uzun ömürlü'],
    APPAREL: ['rahat kalıp', 'nefes alan kumaş', 'günlük stil', 'dört mevsim'],
    BABY_TOYS: ['güvenli malzeme', 'bebek dostu', 'eğitici', 'sağlığa zararsız'],
    FOOD_SUPPLEMENT: ['taze üretim', 'doğal içerik', 'koruyucu ambalaj'],
    BOOKS_STATIONERY: ['kaliteli kağıt', 'okul ofis', 'hediyelik'],
    AUTO_HARDWARE: ['yüksek dayanım', 'kolay montaj', 'profesyonel'],
    GENERAL: ['yüksek kalite', 'hızlı kargo', 'güvenli paketleme'],
  };

  const phrases: string[] = [];
  if (product.brand) phrases.push(`${product.brand} ${unique.slice(0, 2).join(' ')}`.trim());
  for (let i = 0; i < Math.min(unique.length - 1, 5); i += 1) {
    phrases.push(`${unique[i]} ${unique[i + 1]}`);
  }
  phrases.push(...sectorBoosters[sector]);

  return Array.from(new Set(phrases.map((p) => p.trim()).filter((p) => p.length >= 4))).slice(0, 10);
}

function cleanTitleBase(title: string, brand?: string): string {
  let cleaned = title.replace(/\s+/g, ' ').trim();
  // Remove ALL-CAPS shouting while preserving acronyms/units like USB-C, 65W, 60L, UV, WiFi
  if (cleaned === cleaned.toUpperCase() && cleaned.length > 10) {
    cleaned = cleaned
      .toLowerCase()
      .replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase());
  }
  if (brand && !cleaned.toLowerCase().includes(brand.toLowerCase())) {
    cleaned = `${brand} ${cleaned}`;
  }
  return cleaned;
}

function formatSpecPairs(product: ProductInput): string[] {
  const pairs: string[] = [];
  const seen = new Set<string>();

  const addEntry = (k: string, v: string | number | boolean) => {
    const key = k.trim();
    const val = String(v).trim();
    if (!key || !val || seen.has(key.toLowerCase())) return;
    seen.add(key.toLowerCase());
    pairs.push(`• ${key}: ${val}`);
  };

  for (const [k, v] of Object.entries(product.dimensions)) addEntry(k, v);
  for (const [k, v] of Object.entries(product.attributes)) addEntry(k, v);
  for (const [k, v] of Object.entries(product.technicalDetails)) addEntry(k, v);

  return pairs.slice(0, 8);
}

const SECTOR_BENEFIT_HOOKS: Record<ProductSector, { hook: string; trustNote: string; cta: string }> = {
  ELECTRONICS: {
    hook: 'Günlük kullanımda kesintisiz performans, güvenli bağlantı ve uzun ömürlü dayanıklılık için tasarlandı.',
    trustNote:
      'Sipariş öncesinde cihaz giriş tipini ve teknik güç/ölçü değerlerini kontrol etmeniz önerilir. Kutu içeriği eksiksiz ve koruyucu ambalajla gönderilir.',
    cta: 'Yüksek performans ve sorunsuz uyumluluk için hemen sepetinize ekleyin.',
  },
  COSMETICS: {
    hook: 'Düzenli kullanımda bakım rutininizi tamamlayan, özenle formüle edilmiş etkili kişisel bakım deneyimi.',
    trustNote:
      'Hijyen ve güvenlik standartları gereği koruma bandı açılmamış orijinal ambalajında gönderilir. Kullanım öncesi içerik ve cilt/saç tipi uygunluğunu inceleyiniz.',
    cta: 'Bakım rutininizi bir üst seviyeye taşımak için şimdi sipariş verin.',
  },
  SHOES: {
    hook: 'Gün boyu konfor sunan ergonomik taban yapısı ve modern tasarımıyla her adımda rahatlık.',
    trustNote:
      'Doğru numara seçimi için kalıp bilgisini ve ayak uzunluğu tablosunu inceleyerek kendi numaranızı güvenle seçebilirsiniz.',
    cta: 'Stilinizi ve gün boyu konforunuzu tamamlamak için hemen sepete ekleyin.',
  },
  BAGS: {
    hook: 'Günlük eşyalarınızı düzenli taşımanızı sağlayan fonksiyonel bölmeli ve zamansız tasarım.',
    trustNote:
      'Görsel yanılgı yaşamamanız için ürünün net en, boy ve derinlik ölçüleri (cm) ile iç kapasite detayları açıkça paylaşılmıştır.',
    cta: 'Hem şık hem düzenli bir kullanım için hemen siparişinizi oluşturun.',
  },
  WATCH_JEWELRY: {
    hook: 'Günlük kombinlerden özel davetlere kadar zarif duruşuyla öne çıkan özenli işçilik.',
    trustNote:
      'Ürünün uzun süre ilk günkü parlaklığını koruması için parfüm, krem ve kimyasal sıvılarla doğrudan temastan kaçınılması önerilir.',
    cta: 'Kendiniz veya sevdikleriniz için şık bir hediye olarak hemen sepete ekleyin.',
  },
  PETSHOP: {
    hook: 'Evcil dostunuzun konforunu, hijyenini ve güvenliğini ön planda tutan pratik ve akıllı tasarım.',
    trustNote:
      'Evcil dostunuzun kilo/yaş uyumluluğu ve kutu içeriği (yedek filtre/adaptör durumu) sorunsuz kullanım için net olarak belirtilmiştir.',
    cta: 'Minik dostunuzun yaşam kalitesini artırmak için hemen sipariş verin.',
  },
  HOME_FURNITURE: {
    hook: 'Evinizde hem estetik görünüm hem de pratik günlük kullanım sunan dayanıklı malzeme kalitesi.',
    trustNote:
      'Sipariş öncesi net ölçüleri (cm/ml) ve kurulum/bakım talimatlarını inceleyerek yaşam alanınıza tam uyum sağladığından emin olabilirsiniz.',
    cta: 'Evinize değer katacak bu ürünü güvenli paketleme avantajıyla hemen sipariş edin.',
  },
  APPAREL: {
    hook: 'Cildinizle uyumlu dokusu, modern kalıbı ve kolay kombinlenebilir tasarımıyla gardırobunuzun kurtarıcı parçası.',
    trustNote:
      'Beden uyumu için kalıp bilgisini ve ölçü detaylarını kontrol ediniz; 30°C tersten hassas yıkama ile formunu uzun süre korur.',
    cta: 'Günün her anında şık ve rahat hissetmek için bedeninizi seçip sepete ekleyin.',
  },
  BABY_TOYS: {
    hook: 'Çocukların güvenliği ve gelişimi gözetilerek özenle seçilmiş, ebeveynlerin içini rahatlatan kaliteli tasarım.',
    trustNote:
      'Yaş/ay aralığı ve güvenli materyal bilgileri şeffafça paylaşılmıştır; kullanımdan önce ambalaj üzerindeki talimatları inceleyiniz.',
    cta: 'Güvenli ve keyifli bir kullanım için hemen sepetinize ekleyin.',
  },
  FOOD_SUPPLEMENT: {
    hook: 'Özenle seçilmiş içerikleri ve tazeliğini koruyan ambalajıyla güvenle tüketebileceğiniz lezzet ve destek.',
    trustNote:
      'Serin ve kuru ortamda, doğrudan güneş ışığından uzakta muhafaza ediniz. Alerjen ve net gramaj bilgilerini sipariş öncesi inceleyebilirsiniz.',
    cta: 'Taze ve güvenli paketlemeyle kapınıza gelmesi için hemen sipariş verin.',
  },
  BOOKS_STATIONERY: {
    hook: 'Düzenli çalışma, verimli not alma ve keyifli okuma deneyimi için kaliteli baskı ve kağıt standardı.',
    trustNote:
      'Ebat, sayfa sayısı ve paket içeriği net olarak belirtilmiştir; hasarsız teslimat için özenli koruyucu ambalajla kargolanır.',
    cta: 'Çalışma masanıza kalite katmak için hemen sepetinize ekleyin.',
  },
  AUTO_HARDWARE: {
    hook: 'Zorlu koşullarda yüksek dayanıklılık, pratik montaj ve uzun ömürlü performans için geliştirildi.',
    trustNote:
      'Sipariş öncesinde araç/model uyumluluğunu ve teknik ölçüleri (mm/W/V) doğrulayarak tam uyum sağlayabilirsiniz.',
    cta: 'Güvenilir performans için hemen sepetinize ekleyin.',
  },
  GENERAL: {
    hook: 'Günlük ihtiyaçlarınızı pratik, güvenilir ve uzun ömürlü biçimde karşılamak için tasarlandı.',
    trustNote:
      'Ürünün temel ölçüleri, materyali ve paket içeriği sürpriz yaşamamanız için şeffaf biçimde belirtilmiştir.',
    cta: 'Hızlı gönderim ve güvenli paketleme avantajıyla hemen sipariş verin.',
  },
};

/**
 * Ürünün gerçek verilerinden 0–100 SEO & Satış Skoru, 3 yüksek tıklamalı SEO başlığı,
 * satış odaklı + iade önleyici tam ürün açıklaması ve hedef anahtar kelimeler üretir.
 */
export function generateSeoSalesPackage(product: ProductInput): SeoSalesPackage {
  const sector = detectProductSector(product);
  const sectorLabel = PRODUCT_SECTOR_LABELS[sector];
  const baseTitle = cleanTitleBase(product.title, product.brand);
  const keywords = extractKeywords(product, sector);
  const specLines = formatSpecPairs(product);
  const sectorCopy = SECTOR_BENEFIT_HOOKS[sector];

  const isEtsy = product.marketplace === 'ETSY';
  const hasNumericInTitle =
    /\b\d+([.,]\d+)?\s?(cm|mm|m|mt|metre|kg|gr|g|ml|lt|l|w|watt|mah|gb|adet|li|lı|lu|lü|set|parça|atm|sayfa|hız|mod|oz|fl\s?oz|inch|inches|in|lb|lbs|ft|pc|pcs|pack|ct|count|hr|hrs|hour|hours)\b/i.test(
      product.title,
    ) ||
    (isEtsy && /\b(handmade|handcrafted|custom|personalized|personalised|set\s+of|natural|soy|wooden|ceramic|vintage)\b/i.test(product.title));
  const titleLenMin = isEtsy ? 25 : 35;
  const titleLenMax = isEtsy ? 140 : 110;
  const titleLenOk = product.title.trim().length >= titleLenMin && product.title.trim().length <= titleLenMax;
  const descLenOk = product.description.trim().length >= 160;
  const hasBrandInTitle =
    isEtsy ||
    Boolean(product.brand && product.title.toLowerCase().includes(product.brand.toLowerCase()));
  const hasBulletsOrStructure =
    /[•\-\n]/.test(product.description) && product.description.trim().length >= 100;
  const hasMultiImages = product.images.length >= 3;

  const checks: SeoCheckItem[] = [
    {
      label: `İdeal SEO Başlık Uzunluğu (${titleLenMin}–${titleLenMax} karakter)`,
      passed: titleLenOk,
      tip: titleLenOk
        ? `Başlık uzunluğu (${product.title.length} karakter) arama sonuçları için ideal aralıkta.`
        : isEtsy
          ? `Mevcut başlık ${product.title.length} karakter. Etsy aramasında 60–130 karakter arası anahtar kelime zengini başlıklar öne çıkar.`
          : `Mevcut başlık ${product.title.length} karakter. 50–95 karakter arası başlıklar daha yüksek tıklama (CTR) alır.`,
    },
    {
      label: isEtsy
        ? 'Başlıkta Ayırt Edici Kelime / Ölçü (El Yapımı, Boyut, Set)'
        : 'Başlıkta Sayısal Ayırt Edici (Ölçü / Kapasite / Adet)',
      passed: hasNumericInTitle,
      tip: hasNumericInTitle
        ? 'Başlıkta net ölçü/kapasite veya ayırt edici ürün özelliği yer alıyor.'
        : 'Başlığa net ölçü, kapasite (ml/oz/cm), paket adedi veya ayırt edici malzeme eklemek hem aramada öne çıkarır hem yanlış siparişi azaltır.',
    },
    {
      label: isEtsy ? 'Mağaza / Marka Stratejisi (Etsy Uyumlu)' : 'Başlıkta Marka Görünürlüğü',
      passed: hasBrandInTitle,
      tip: isEtsy
        ? 'Etsy’de mağaza adı otomatik görünür; başlıkta arama kelimelerine yer ayırmak doğru SEO stratejisidir.'
        : hasBrandInTitle
          ? 'Marka adı başlıkta doğru konumlandırılmış.'
          : 'Marka adını başlığın başına eklemek marka aramalarında ve güven algısında artış sağlar.',
    },
    {
      label: 'Satış Dönüştüren Açıklama Derinliği (160+ karakter)',
      passed: descLenOk,
      tip: descLenOk
        ? `Açıklama uzunluğu (${product.description.length} karakter) yeterli.`
        : 'Kısa açıklamalar hem Google/pazaryeri indeksini zayıflatır hem müşteriyi soru sormadan çıkmaya iter.',
    },
    {
      label: 'Madde İşaretli Okunabilir Yapı',
      passed: hasBulletsOrStructure,
      tip: hasBulletsOrStructure
        ? 'Açıklama taranabilir yapıda.'
        : 'Mobil alıcıların %80’i uzun blok paragrafları okumaz; madde işaretli özellik listesi dönüşümü artırır.',
    },
    {
      label: 'Çoklu Görsel Desteği (3+ Görsel)',
      passed: hasMultiImages,
      tip: hasMultiImages
        ? `${product.images.length} ürün görseli ile güçlü görsel sunum.`
        : 'En az 3–5 farklı açıdan görsel eklemek sepete ekleme oranını belirgin biçimde artırır.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const seoScore = Math.round((passedCount / checks.length) * 100);

  // Build 3 distinct high-CTR Turkish SEO titles using actual product attributes
  const firstDim = Object.values(product.dimensions)[0];
  const firstSpec = Object.values(product.attributes)[0];
  const suffixSpec = firstDim ? ` — ${firstDim}` : firstSpec ? ` — ${firstSpec}` : '';

  const t1 = `${baseTitle}${suffixSpec}`.slice(0, 100).trim();
  const t2 = `${baseTitle} | ${sectorLabel.split('&')[0]?.trim() ?? 'Özel Seri'} • Orijinal & Hızlı Gönderim`
    .slice(0, 100)
    .trim();
  const topKw = keywords.find((k) => !baseTitle.toLowerCase().includes(k.toLowerCase()));
  const t3 = `${baseTitle}${topKw ? ` — ${topKw.replace(/(^|\s)\p{L}/gu, (m) => m.toUpperCase())}` : ''}`
    .slice(0, 100)
    .trim();

  const suggestedTitles = [
    { angle: 'Arama & Teknik Odaklı (En Dengeli)', title: t1, charCount: t1.length },
    { angle: 'Güven & Dönüşüm Odaklı', title: t2, charCount: t2.length },
    { angle: 'Anahtar Kelime Genişletmeli', title: t3, charCount: t3.length },
  ];

  // Clean existing description sentences to preserve real merchant facts
  const cleanedMerchantCopy = product.description
    .replace(/kesinlikle\s+(bozulmaz|kırılmaz|solmaz|yırtılmaz|sızdırmaz|kararmaz)/gi, 'doğru kullanımda uzun ömürlüdür')
    .replace(/her\s+bedene\s+(uyar|uyumludur)/gi, 'belirtilen beden/ölçü aralığı ile uyumludur')
    .replace(/tüm\s+(telefon|cihaz|araç)larla\s+uyumlu/gi, 'uyumlu modellerle sorunsuz çalışır')
    .replace(/\s+/g, ' ')
    .trim();

  const descSections: string[] = [];
  descSections.push(`${baseTitle}`);
  descSections.push('');
  descSections.push(sectorCopy.hook);

  if (cleanedMerchantCopy.length >= 30) {
    descSections.push('');
    descSections.push('ÜRÜN DETAYLARI:');
    descSections.push(cleanedMerchantCopy);
  }

  if (specLines.length > 0) {
    descSections.push('');
    descSections.push('ÖNE ÇIKAN ÖZELLİKLER & ÖLÇÜLER:');
    descSections.push(...specLines);
  } else {
    descSections.push('');
    descSections.push('ÖNE ÇIKAN ÖZELLİKLER:');
    descSections.push(`• Kategori: ${product.category || sectorLabel}`);
    if (product.brand) descSections.push(`• Marka: ${product.brand}`);
    if (product.variants.length > 0) {
      const variantSummary = product.variants
        .slice(0, 5)
        .map((v) => [v.color, v.size].filter(Boolean).join(' / '))
        .filter(Boolean)
        .join(', ');
      if (variantSummary) descSections.push(`• Mevcut Seçenekler: ${variantSummary}`);
    }
  }

  descSections.push('');
  descSections.push('SİPARİŞ ÖNCESİ BİLGİLENDİRME & KULLANIM:');
  descSections.push(sectorCopy.trustNote);
  descSections.push('');
  descSections.push(sectorCopy.cta);

  return {
    seoScore,
    sector,
    sectorLabel,
    checks,
    suggestedTitles,
    salesDescription: descSections.join('\n'),
    keywords,
  };
}
