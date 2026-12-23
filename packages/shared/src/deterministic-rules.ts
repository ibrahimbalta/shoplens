import type { AuditFindingOutput, ProductInput } from './schemas.js';

export type ProductSector =
  | 'ELECTRONICS'
  | 'COSMETICS'
  | 'SHOES'
  | 'BAGS'
  | 'WATCH_JEWELRY'
  | 'PETSHOP'
  | 'HOME_FURNITURE'
  | 'APPAREL'
  | 'BABY_TOYS'
  | 'FOOD_SUPPLEMENT'
  | 'BOOKS_STATIONERY'
  | 'AUTO_HARDWARE'
  | 'GENERAL';

export const PRODUCT_SECTOR_LABELS: Record<ProductSector, string> = {
  ELECTRONICS: 'Elektronik & Teknoloji',
  COSMETICS: 'Kozmetik & Parfüm',
  SHOES: 'Ayakkabı',
  BAGS: 'Çanta & Cüzdan',
  WATCH_JEWELRY: 'Saat & Takı',
  PETSHOP: 'Evcil Hayvan (Petshop)',
  HOME_FURNITURE: 'Ev, Mutfak & Mobilya',
  APPAREL: 'Giyim, İç Giyim & Spor',
  BABY_TOYS: 'Anne, Bebek & Oyuncak',
  FOOD_SUPPLEMENT: 'Süpermarket, Gıda & Takviye',
  BOOKS_STATIONERY: 'Kitap & Kırtasiye',
  AUTO_HARDWARE: 'Otomotiv & Yapı Market',
  GENERAL: 'Genel E-Ticaret',
};

const SECTOR_PATTERNS: { sector: ProductSector; pattern: RegExp }[] = [
  {
    sector: 'PETSHOP',
    pattern:
      /(kedi|köpek|evcil\s*hayvan|petshop|tırmalama|kedi\s*tuvaleti|su\s*pınarı|mama\s*kabı|tasma|kuş\s*yemi|akvaryum)/i,
  },
  {
    sector: 'WATCH_JEWELRY',
    pattern:
      /(kol\s*saati|saat\b|kolye|küpe|bileklik|yüzük|halhal|takı|pırlanta|gümüş\s*925|çelik\s*bileklik)/i,
  },
  {
    sector: 'SHOES',
    pattern:
      /(ayakkabı|sneaker|topuklu|babet|sandalet|bot\b|çizme|terlik|loafer|spor\s*ayakkabı|krampon)/i,
  },
  {
    sector: 'BAGS',
    pattern:
      /(omuz\s*çantası|sırt\s*çantası|el\s*çantası|çanta\b|cüzdan|kartlık|valiz|bavul|bel\s*çantası)/i,
  },
  {
    sector: 'ELECTRONICS',
    pattern:
      /(telefon|kulaklık|şarj|kablo|adaptör|laptop|bilgisayar|tablet|kamera|akıllı\s*saat|süpürge|airfryer|kahve\s*makine|hoparlör|klavye|mouse|powerbank|monitör|tv|bluetooth|usb|type-c|watt|mah)/i,
  },
  {
    sector: 'COSMETICS',
    pattern:
      /(parfüm|edp|edt|krem|serum|şampuan|ruj|rimel|maskara|tonik|güneş|losyon|nemlendirici|saç\s*bakım|cilt|kozmetik|deodorant|sabun|peeling|makyaj|fondöten)/i,
  },
  {
    sector: 'BABY_TOYS',
    pattern:
      /(bebek|biberon|emzik|oyuncak|puset|mama\s*sandalye|çocuk\s*bez|lego|peluş|anne\s*yanı|yürüteç)/i,
  },
  {
    sector: 'BOOKS_STATIONERY',
    pattern:
      /(kitap|roman|defter|kalem\s*seti|boya\s*kalemi|ajanda|planlayıcı|kırtasiye|fosforlu\s*kalem|test\s*kitabı)/i,
  },
  {
    sector: 'FOOD_SUPPLEMENT',
    pattern:
      /(kahve|çay|bal|zeytinyağı|vitamin|kolajen|protein|takviye|kapsül|çikolata|granola|fıstık\s*ezme|baharat|kuruyemiş|pekmez|deterjan|leke\s*çıkarıcı|çamaşır|yumuşatıcı|beyazlatıcı|yüzey\s*temizleyici|bulaşık\s*tablet|temizlik)/i,
  },
  {
    sector: 'AUTO_HARDWARE',
    pattern:
      /(matkap|vidalama|paspas|silecek|oto\s|araç\s|far\s*ampul|boya|silikon|anahtar\s*takım|kompresör|lastik|jant|tesisat|musluk|batarya)/i,
  },
  {
    sector: 'HOME_FURNITURE',
    pattern:
      /(termos|tencere|tava|kupa|bardak|tabak|çatal|bıçak|masa|sandalye|koltuk|dolap|kitaplık|sehpa|lamba|avize|halı|perde|nevresim|havlu|yastık|battaniye|mutfak|mobilya)/i,
  },
  {
    sector: 'APPAREL',
    pattern:
      /(pantolon|jean|gömlek|elbise|tişört|t-shirt|çorap|mont|kaban|kazak|triko|tayt|etek|ceket|pijama|sütyen|gecelik|sweatshirt|eşofman|iç\s*giyim|giyim)/i,
  },
];

export function detectProductSector(
  product: Pick<ProductInput, 'title' | 'category' | 'description'>,
): ProductSector {
  const haystack = `${product.category ?? ''} ${product.title} ${product.description.slice(0, 300)}`;
  for (const item of SECTOR_PATTERNS) {
    if (item.pattern.test(haystack)) {
      return item.sector;
    }
  }
  return 'GENERAL';
}

const MISLEADING_PATTERNS: { pattern: RegExp; phrase: string }[] = [
  {
    pattern: /kesinlikle\s+(bozulmaz|kırılmaz|solmaz|yırtılmaz|sızdırmaz|kararmaz)/i,
    phrase: 'kesinlikle bozulmaz/kırılmaz/kararmaz',
  },
  { pattern: /her\s+bedene\s+(uyar|uyumludur)/i, phrase: 'her bedene uyar' },
  { pattern: /tüm\s+(telefon|cihaz|araç)larla\s+uyumlu/i, phrase: 'tüm cihaz/araçlarla uyumlu' },
  { pattern: /%\s*100\s+garantili\s+sonuç/i, phrase: '%100 garantili sonuç' },
  { pattern: /ömür\s+boyu\s+aşınmaz/i, phrase: 'ömür boyu aşınmaz' },
];

const PACK_COUNT_REGEX = /(\d+)\s*['’]?(?:li|lı|lu|lü|adet|parça)/gi;

function extractPackCounts(text: string): number[] {
  const counts = new Set<number>();
  let match: RegExpExecArray | null;
  PACK_COUNT_REGEX.lastIndex = 0;
  while ((match = PACK_COUNT_REGEX.exec(text)) !== null) {
    const num = Number(match[1]);
    if (Number.isFinite(num) && num > 0 && num <= 1000) {
      counts.add(num);
    }
  }
  return Array.from(counts);
}

function extractLengthInCm(text: string): number[] {
  const vals = new Set<number>();
  const regex = /(\d+(?:[.,]\d+)?)\s*(metre|mt|m|cm|mm)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const num = Number(match[1]!.replace(',', '.'));
    const unit = match[2]!.toLowerCase();
    if (!Number.isFinite(num) || num <= 0) continue;
    if (unit === 'metre' || unit === 'mt' || unit === 'm') vals.add(Math.round(num * 100));
    else if (unit === 'cm') vals.add(Math.round(num));
    else if (unit === 'mm') vals.add(Math.round(num / 10));
  }
  return Array.from(vals);
}

function extractVolumeInMl(text: string): number[] {
  const vals = new Set<number>();
  const regex = /(\d+(?:[.,]\d+)?)\s*(ml|lt|litre|l)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const num = Number(match[1]!.replace(',', '.'));
    const unit = match[2]!.toLowerCase();
    if (!Number.isFinite(num) || num <= 0) continue;
    if (unit === 'ml') vals.add(Math.round(num));
    else vals.add(Math.round(num * 1000));
  }
  return Array.from(vals);
}

const TURKISH_COLORS = [
  'siyah',
  'beyaz',
  'lacivert',
  'kırmızı',
  'mavi',
  'yeşil',
  'sarı',
  'pembe',
  'mor',
  'turuncu',
  'gri',
  'bej',
  'kahverengi',
  'bordo',
  'haki',
];

/**
 * Özellik Tablosu ↔ Başlık/Açıklama Çapraz Çelişki Dedektörü.
 * Alıcının filtre/özellik tablosunda gördüğü bilgi ile başlık/açıklamadaki çelişkileri yakalar.
 */
function checkAttributeContradictions(product: ProductInput): AuditFindingOutput[] {
  const findings: AuditFindingOutput[] = [];
  const allSpecs: Record<string, string> = {};

  for (const [k, v] of Object.entries(product.attributes)) {
    allSpecs[k.toLowerCase()] = String(v);
  }
  for (const [k, v] of Object.entries(product.technicalDetails)) {
    allSpecs[k.toLowerCase()] = String(v);
  }

  const textCopy = `${product.title} ${product.description}`.toLowerCase();
  const specsText = Object.values(allSpecs).join(' ').toLowerCase();

  // 1. Materyal çelişkileri (Suni Deri vs Hakiki Deri, Polyester vs %100 Pamuk, Suntalam vs Masif/MDF)
  const materialConflicts: { specPattern: RegExp; textPattern: RegExp; label: string }[] = [
    {
      specPattern: /suni\s*deri|pu\s*deri/i,
      textPattern: /hakiki\s*deri|gerçek\s*deri/i,
      label: 'Özellik tablosunda "Suni Deri" seçili ancak metinde "Hakiki Deri" yazıyor',
    },
    {
      specPattern: /%\s*100\s*polyester|^polyester$/i,
      textPattern: /%\s*100\s*pamuk|tamamen\s*pamuk/i,
      label: 'Özellik tablosunda "Polyester" seçili ancak metinde "%100 Pamuk" yazıyor',
    },
    {
      specPattern: /suntalam|yonga\s*levha/i,
      textPattern: /masif\s*ahşap|%\s*100\s*doğal\s*ahşap/i,
      label: 'Özellik tablosunda "Suntalam/Yonga Levha" seçili ancak metinde "Masif Ahşap" yazıyor',
    },
    {
      specPattern: /plastik|akrilik/i,
      textPattern: /paslanmaz\s*çelik|%\s*100\s*cam/i,
      label: 'Özellik tablosunda "Plastik" seçili ancak metinde "Çelik/Cam" ifadesi geçiyor',
    },
  ];

  for (const conflict of materialConflicts) {
    if (conflict.specPattern.test(specsText) && conflict.textPattern.test(textCopy)) {
      findings.push({
        name: 'Özellik Tablosu ile Metin Arasında Materyal Çelişkisi',
        description: `${conflict.label}.`,
        field: 'attributes,description',
        category: 'I_CONFLICTING_TECH_SPECS',
        severity: 'CRITICAL',
        confidence: 0.95,
        requiresVerification: false,
        rationale:
          'Alıcı özellik tablosu ve açıklama çeliştiğinde ürünün sahte veya yanıltıcı olduğunu düşünür; bu durum doğrudan iade ve olumsuz yorum getirir.',
        suggestion:
          'Ürünün gerçek materyalini hem özellik tablosunda hem başlık/açıklamada birebir aynı olacak şekilde düzeltin.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  }

  // 2. Renk çelişkisi (Özellik tablosundaki renk vs başlıkta geçen farklı ana renk)
  const specColorKey = Object.keys(allSpecs).find((k) => /renk/i.test(k));
  if (specColorKey) {
    const specColor = allSpecs[specColorKey]!.toLowerCase();
    const matchedSpecColor = TURKISH_COLORS.find((c) => specColor.includes(c));
    if (matchedSpecColor) {
      const titleLower = product.title.toLowerCase();
      const titleColor = TURKISH_COLORS.find((c) => titleLower.includes(c));
      if (titleColor && titleColor !== matchedSpecColor && !titleLower.includes(matchedSpecColor)) {
        findings.push({
          name: 'Özellik Tablosu ve Başlıkta Renk Çelişkisi',
          description: `Özellik tablosunda renk "${allSpecs[specColorKey]}" olarak girilmiş, ancak başlıkta "${titleColor}" rengi yer alıyor.`,
          field: 'title,attributes',
          category: 'A_TITLE_DESC_CONSISTENCY',
          severity: 'CRITICAL',
          confidence: 0.92,
          requiresVerification: false,
          rationale:
            'Renk çelişkisi müşterinin yanlış renk siparişi vermesine ve "yanlış renk geldi" iadesine yol açar.',
          suggestion:
            'Gönderilecek gerçek ürün rengini başlık, görsel ve özellik tablosunda aynı olacak şekilde düzeltin.',
          recommendedAction: 'FIX_TITLE',
        });
      }
    }
  }

  // 3. Kalıp çelişkisi (Dar/Slim vs Oversize/Bol)
  if (/dar\s*kalıp|slim/i.test(specsText) && /oversize|bol\s*kalıp|geniş\s*kalıp/i.test(textCopy)) {
    findings.push({
      name: 'Özellik Tablosu ve Açıklamada Kalıp Çelişkisi',
      description: 'Özellik tablosunda "Dar/Slim Kalıp" seçilmiş ancak açıklamada "Oversize/Bol Kalıp" yazıyor.',
      field: 'attributes,description',
      category: 'D_VARIANT_ERROR',
      severity: 'HIGH',
      confidence: 0.93,
      requiresVerification: false,
      rationale: 'Kalıp çelişkisi giyim ve ayakkabıda en yüksek beden iadesi sebebidir.',
      suggestion: 'Gerçek kalıp tipini doğrulayıp özellik tablosu ve açıklamada tek kalıp bilgisi verin.',
      recommendedAction: 'IMPROVE_VARIANT',
    });
  }

  return findings;
}

/**
 * Katman 1: 12 Kategorili Alıcı Karar & Çapraz Çelişki Kalite Motoru.
 */
export function runDeterministicAuditRules(product: ProductInput): AuditFindingOutput[] {
  const findings: AuditFindingOutput[] = [];
  const sector = detectProductSector(product);
  const fullText = `${product.title} ${product.description} ${JSON.stringify(product.attributes)} ${JSON.stringify(product.technicalDetails)}`;

  // 0. Özellik Tablosu ↔ Metin Çapraz Çelişkileri
  findings.push(...checkAttributeContradictions(product));

  // 1. Açıklama eksikliği veya çok kısa açıklama (H)
  if (!product.description || product.description.trim().length < 40) {
    findings.push({
      name: 'Yetersiz Ürün Açıklaması',
      description: 'Ürün açıklaması boş veya müşteri beklentisini netleştirmek için çok kısa.',
      field: 'description',
      category: 'H_DESCRIPTION_AMBIGUITY',
      severity: 'HIGH',
      confidence: 1,
      requiresVerification: false,
      rationale:
        'Yetersiz açıklama müşterinin ürün boyutu, materyali ve kullanım amacı hakkında yanlış varsayım yapmasına neden olur.',
      suggestion:
        'Ürünün temel özelliklerini, ölçülerini, paket içeriğini ve kullanım/bakım talimatlarını açıkça belirtin.',
      recommendedAction: 'REWRITE_DESCRIPTION',
    });
  }

  // 2. Başlık ve açıklama arasında paket/adet uyuşmazlığı (A)
  const titleCounts = extractPackCounts(product.title);
  const descCounts = extractPackCounts(product.description);
  if (titleCounts.length > 0 && descCounts.length > 0) {
    const overlap = titleCounts.some((c) => descCounts.includes(c));
    if (!overlap) {
      findings.push({
        name: 'Başlık ve Açıklamada Adet/Paket Çelişkisi',
        description: `Başlıkta belirtilen adet (${titleCounts.join(', ')}) ile açıklamada belirtilen adet (${descCounts.join(', ')}) uyuşmuyor.`,
        field: 'title,description',
        category: 'A_TITLE_DESC_CONSISTENCY',
        severity: 'CRITICAL',
        confidence: 0.96,
        requiresVerification: false,
        rationale:
          'Paket içeriği/adet uyuşmazlığı e-ticarette en sık "eksik ürün gönderildi" iadesine yol açan hatadır.',
        suggestion:
          'Başlık ve açıklamadaki paket adedini birebir aynı olacak şekilde düzeltin.',
        recommendedAction: 'FIX_TITLE',
      });
    }
  }

  // 3. Başlık ve açıklama arasında uzunluk/hacim birim çelişkisi (C)
  const titleLengths = extractLengthInCm(product.title);
  const descLengths = extractLengthInCm(product.description);
  if (titleLengths.length > 0 && descLengths.length > 0) {
    const overlap = titleLengths.some((l) => descLengths.includes(l));
    if (!overlap) {
      findings.push({
        name: 'Başlık ve Açıklamada Uzunluk/Ölçü Çelişkisi',
        description: `Başlıkta ${titleLengths.join('/')} cm karşılığı ölçü yer alırken açıklamada ${descLengths.join('/')} cm belirtilmiş.`,
        field: 'title,description',
        category: 'C_DIMENSION_TECH_MISMATCH',
        severity: 'CRITICAL',
        confidence: 0.94,
        requiresVerification: false,
        rationale:
          'Ölçü birimi dönüşüm hataları (örn. 2 Metre vs 100 cm) doğrudan "açıklamayla uyuşmuyor" iadesine neden olur.',
        suggestion: 'Ürünün gerçek uzunluğunu ölçüp başlık ve açıklamada tek değer kullanın.',
        recommendedAction: 'FIX_TITLE',
      });
    }
  }

  const titleVolumes = extractVolumeInMl(product.title);
  const descVolumes = extractVolumeInMl(product.description);
  if (titleVolumes.length > 0 && descVolumes.length > 0) {
    const overlap = titleVolumes.some((v) => descVolumes.includes(v));
    if (!overlap) {
      findings.push({
        name: 'Başlık ve Açıklamada Hacim/Kapasite Çelişkisi',
        description: `Başlıkta ${titleVolumes.join('/')} ml hacim yazarken açıklamada ${descVolumes.join('/')} ml belirtilmiş.`,
        field: 'title,description',
        category: 'C_DIMENSION_TECH_MISMATCH',
        severity: 'CRITICAL',
        confidence: 0.94,
        requiresVerification: false,
        rationale: 'Kapasite/hacim uyuşmazlığı müşteri güvenini zedeler ve iadeyi artırır.',
        suggestion: 'Gerçek net hacmi (ml veya L) başlık ve açıklamada eşitleyin.',
        recommendedAction: 'FIX_TITLE',
      });
    }
  }

  // 4. Eksik marka bilgisi (E)
  if (!product.brand || product.brand.trim().length === 0) {
    findings.push({
      name: 'Marka Bilgisi Eksik',
      description: 'Ürünün marka veya üretici alanı doldurulmamış.',
      field: 'brand',
      category: 'E_MISSING_ATTRIBUTES',
      severity: 'MEDIUM',
      confidence: 1,
      requiresVerification: false,
      rationale: 'Marka bilgisi eksikliği müşteri güvenini düşürür ve ürün kimliğini belirsizleştirir.',
      suggestion: 'Ürünün tescilli marka adını veya üretici bilgisini ekleyin.',
      recommendedAction: 'COMPLETE_ATTRIBUTES',
    });
  }

  // 5. Genel ölçü/hacim/ağırlık eksikliği (C)
  const hasDimensions =
    Object.keys(product.dimensions).length > 0 ||
    /\b\d+([.,]\d+)?\s?(cm|mm|m|metre|kg|gr|g|ml|lt|litre|l|inç|inch|watt|w|mah|gb|sayfa|atm)\b/i.test(
      fullText,
    );
  if (!hasDimensions) {
    findings.push({
      name: 'Ölçü / Boyut / Teknik Değer Bulunamadı',
      description: 'Ürün bilgilerinde hiçbir boyut, ağırlık, hacim veya teknik kapasite birimi tespit edilemedi.',
      field: 'dimensions',
      category: 'C_DIMENSION_TECH_MISMATCH',
      severity: 'HIGH',
      confidence: 0.9,
      requiresVerification: false,
      rationale:
        'Sayısal ölçü bulunmayan ürünlerde müşteriler görselden boyut/kapasite tahmin eder ve beklenti uyumsuzluğu yaşar.',
      suggestion: 'Ürünün net en/boy/yükseklik, ağırlık veya hacim/kapasite değerlerini birimiyle ekleyin.',
      recommendedAction: 'COMPLETE_ATTRIBUTES',
    });
  }

  // 6. 12 KATEGORİYE ÖZGÜ ALICI KARAR KONTROLLERİ
  if (sector === 'SHOES') {
    if (!/(dar\s*kalıp|tam\s*kalıp|normal\s*kalıp|geniş\s*kalıp|bir\s*numara\s*büyük)/i.test(fullText)) {
      findings.push({
        name: 'Ayakkabı Kalıp Bilgisi Eksik',
        description: 'Ayakkabının tam kalıp mı yoksa dar/geniş kalıp mı olduğu belirtilmemiş.',
        field: 'description',
        category: 'D_VARIANT_ERROR',
        severity: 'HIGH',
        confidence: 0.92,
        requiresVerification: false,
        rationale: 'Ayakkabı iadelerinin %60’ından fazlası numara ve kalıp uyumsuzluğundan kaynaklanır.',
        suggestion: '"Tam kalıptır, kendi numaranızı alabilirsiniz" veya "Dar kalıptır, 1 numara büyük önerilir" bilgisini ekleyin.',
        recommendedAction: 'IMPROVE_VARIANT',
      });
    }
    if (!/(deri|süet|nubuk|tekstil|file|eva|kauçuk|poliüretan|termo)/i.test(fullText)) {
      findings.push({
        name: 'Dış Yüzey ve Taban Materyali Eksik',
        description: 'Ayakkabının dış materyali (hakiki/suni deri, tekstil) ve taban tipi belirtilmemiş.',
        field: 'attributes',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'MEDIUM',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Alıcılar ayakkabının terletme, su geçirme ve esneklik durumunu materyalden anlar.',
        suggestion: 'Dış yüzey, iç astar ve taban materyalini + topuk yüksekliğini (cm) ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'BAGS') {
    if (!/(en\s*:?\s*\d|boy\s*:?\s*\d|\d+\s*x\s*\d+|cm\b)/i.test(fullText)) {
      findings.push({
        name: 'Çanta Net Ölçüleri (En x Boy x Derinlik) Eksik',
        description: 'Çanta/cüzdan ürününde cm cinsinden en, boy ve derinlik ölçüsü yer almıyor.',
        field: 'dimensions',
        category: 'C_DIMENSION_TECH_MISMATCH',
        severity: 'HIGH',
        confidence: 0.94,
        requiresVerification: false,
        rationale: 'Çanta görsellerinde boyut algısı yanıltıcıdır; "beklediğimden küçük/büyük geldi" iadesi çok yüksektir.',
        suggestion: 'En x Boy x Derinlik ölçülerini cm olarak ve A4 / 15.6" laptop uyumluluğunu ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'WATCH_JEWELRY') {
    if (/saat/i.test(fullText) && !/(mm\b|atm\b|su\s*geçirmez|kasa\s*çapı)/i.test(fullText)) {
      findings.push({
        name: 'Saat Kasa Çapı (mm) veya Su Geçirmezlik (ATM) Eksik',
        description: 'Kol saatinde kasa çapı (mm) ve su geçirmezlik derecesi (3 ATM / 5 ATM vb.) bulunamadı.',
        field: 'technicalDetails',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.92,
        requiresVerification: false,
        rationale: 'Alıcılar saatin bilekteki duruşunu kasa çapından, günlük dayanıklılığını ATM değerinden değerlendirir.',
        suggestion: 'Kasa çapı (mm), kordon materyali, cam tipi ve ATM su geçirmezlik bilgisini ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
    if (/(kolye|küpe|bileklik|yüzük|takı)/i.test(fullText) && !/(çelik|gümüş|altın|pirinç|kararma|su\s*teması|kaplama)/i.test(fullText)) {
      findings.push({
        name: 'Takı Materyali ve Kararma/Bakım Bilgisi Eksik',
        description: 'Takının materyali (316L çelik, 925 gümüş, pirinç kaplama) ve su/parfüm teması bilgisi eksik.',
        field: 'description',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Kararma ve alerji şikâyetleri takı kategorisinin en büyük 1 yıldız ve iade kaynağıdır.',
        suggestion: 'Materyali (örn. 316L Paslanmaz Çelik) ve su/parfüm teması bakım uyarısını net yazın.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  } else if (sector === 'PETSHOP') {
    if (!/(kedi|köpek).*(kg|kilo|boy|yavru|yetişkin|tüm\s*ırk|uyumlu)/i.test(fullText) && !/(filtre|yedek|adaptör|kutu\s*içeriği|şarj)/i.test(fullText)) {
      findings.push({
        name: 'Evcil Hayvan Boyut/Kilo Uyumu veya Kutu İçeriği Eksik',
        description: 'Ürünün hangi kilo/yaş grubundaki evcil hayvanlara uygun olduğu veya kutu içeriği (adaptör/yedek filtre) belirtilmemiş.',
        field: 'description',
        category: 'H_DESCRIPTION_AMBIGUITY',
        severity: 'HIGH',
        confidence: 0.88,
        requiresVerification: false,
        rationale: 'Petshop alıcıları ürünün kendi kedi/köpeklerine uyup uymayacağını ve yedek parça/adaptör durumunu bilmek ister.',
        suggestion: 'Uygun kedi/köpek kilo aralığını, kapasiteyi (L/ml) ve kutu içeriğini (adaptör/filtre dahil mi) ekleyin.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  } else if (sector === 'ELECTRONICS') {
    if (!/(garanti|yıl|ay\s+garanti|distribütör)/i.test(fullText)) {
      findings.push({
        name: 'Elektronik Üründe Garanti Bilgisi Eksik',
        description: 'Elektronik ürün açıklamasında garanti süresi veya servis kapsamı belirtilmemiş.',
        field: 'description',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'MEDIUM',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Elektronik alışverişlerde garanti belirsizliği satış dönüşümünü düşürür ve iade itirazlarını artırır.',
        suggestion: 'Garanti süresini (örn. "24 Ay Resmi Distribütör Garantili") ve kutu içeriğini açıkça yazın.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
    if (!/(uyumlu|type-c|usb|ios|android|bluetooth|volt|watt|w\b|mah|hdmi)/i.test(fullText)) {
      findings.push({
        name: 'Teknik Uyumluluk / Güç Bilgisi Eksik',
        description: 'Cihazın hangi model/girişlerle uyumlu olduğu veya güç/kapasite değeri belirtilmemiş.',
        field: 'technicalDetails',
        category: 'I_CONFLICTING_TECH_SPECS',
        severity: 'HIGH',
        confidence: 0.88,
        requiresVerification: false,
        rationale: 'Yanlış giriş/uyumluluk beklentisi elektronik kategorisinin bir numaralı iade sebebidir.',
        suggestion: 'Uyumlu cihaz/giriş tiplerini ve teknik değerleri (Watt, Volt, mAh vb.) net listeleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'COSMETICS') {
    if (/parfüm/i.test(fullText) && !/(edp|edt|extrait|nota|odunsu|çiçeksi|oryantal|ferah)/i.test(fullText)) {
      findings.push({
        name: 'Parfüm Tipi (EDP/EDT) ve Koku Notaları Eksik',
        description: 'Parfüm ilanında yoğunluk tipi (EDP/EDT) ve üst/kalp/dip koku notaları belirtilmemiş.',
        field: 'description',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Koku beklentisi ve kalıcılık bilgisi olmayan parfümler olumsuz yorum ve iade itirazı alır.',
        suggestion: 'EDP/EDT tipini, ml hacmini ve temel koku notalarını ekleyin.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    } else if (!/parfüm/i.test(fullText) && !/(cilt\s*tipi|saç\s*tipi|kuru|yağlı|karma|hassas|tüm\s*cilt|tüm\s*saç)/i.test(fullText)) {
      findings.push({
        name: 'Cilt / Saç Tipi Uygunluğu Eksik',
        description: 'Kozmetik ürünün hangi cilt veya saç tipine uygun olduğu açıklamada yer almıyor.',
        field: 'description',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Yanlış cilt/saç tipine alınan kozmetik ürünler açıldığı için iade anlaşmazlığı ve 1 yıldız yorum doğurur.',
        suggestion: 'Ürünün uygun olduğu cilt/saç tipini ve günlük kullanım şeklini ekleyin.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  } else if (sector === 'HOME_FURNITURE') {
    if (!/(çelik|cam|seramik|porselen|ahşap|mdf|sunta|metal|plastik|silikon|pamuk|keten|polyester|alüminyum)/i.test(fullText)) {
      findings.push({
        name: 'Materyal / Malzeme Bilgisi Eksik',
        description: 'Ev/mutfak/mobilya ürününün hangi malzemeden üretildiği açıkça yazılmamış.',
        field: 'attributes',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Plastik/metal veya MDF/masif beklenti farkı ev-mobilya kategorisinde en sık iade nedenidir.',
        suggestion: 'Gövde ve yüzey materyalini (örn. "304 Paslanmaz Çelik" veya "18 mm 1. Sınıf Suntalam") net yazın.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
    if (/(masa|sandalye|dolap|kitaplık|sehpa|koltuk|mobilya)/i.test(fullText) && !/(demonte|kurulu|montaj|kurulum)/i.test(fullText)) {
      findings.push({
        name: 'Kurulum / Demonte Bilgisi Eksik',
        description: 'Mobilya ürününün demonte mi yoksa kurulu mu gönderildiği belirtilmemiş.',
        field: 'description',
        category: 'H_DESCRIPTION_AMBIGUITY',
        severity: 'HIGH',
        confidence: 0.92,
        requiresVerification: false,
        rationale: 'Kurulu bekleyip demonte paket alan müşteriler yüksek kargo maliyetli mobilya iadesi başlatır.',
        suggestion: 'Ürünün demonte gönderilip gönderilmediğini ve kurulum şeması/vida seti durumunu yazın.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  } else if (sector === 'BABY_TOYS') {
    if (!/(ay|yaş|0-|3\+|yenidoğan)/i.test(fullText)) {
      findings.push({
        name: 'Yaş / Ay Aralığı Belirtilmemiş',
        description: 'Anne-bebek veya oyuncak ürününde uygun yaş/ay aralığı bulunamadı.',
        field: 'attributes',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.92,
        requiresVerification: false,
        rationale: 'Ebeveynler yaş aralığı net olmayan ürünlerde güvenlik ve uygunluk tereddüdü yaşar.',
        suggestion: 'Uygun yaş/ay aralığını ve güvenlik/materyal (BPA içermez, CE sertifikalı vb.) bilgisini ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'FOOD_SUPPLEMENT') {
    if (!/(serin|kuru|sakla|son\s*tüketim|skt|tavsiye\s*edilen|alerjen|gluten|içindekiler)/i.test(fullText)) {
      findings.push({
        name: 'İçindekiler / Saklama Koşulu Eksik',
        description: 'Gıda veya takviye ürününde içindekiler, alerjen veya saklama koşulu bilgisi tespit edilmedi.',
        field: 'description',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'HIGH',
        confidence: 0.88,
        requiresVerification: false,
        rationale: 'Gıda ve takviye ürünlerinde içerik/alerjen belirsizliği güven kaybına ve iadeye yol açar.',
        suggestion: 'İçindekiler listesini, alerjen uyarısını ve saklama koşullarını açıkça ekleyin.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  } else if (sector === 'BOOKS_STATIONERY') {
    if (!/(sayfa|gr\/m|gramaj|cilt|karton\s*kapak|sert\s*kapak|a4|a5|adet)/i.test(fullText)) {
      findings.push({
        name: 'Sayfa Sayısı / Ebat / Kapak veya Gramaj Bilgisi Eksik',
        description: 'Kitap/kırtasiye ürününde sayfa sayısı, ebat (A4/A5), kapak tipi veya paket adedi belirtilmemiş.',
        field: 'attributes',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'MEDIUM',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Alıcılar defter/kitap boyutunu ve sayfa sayısını görselden kestiremez.',
        suggestion: 'Sayfa sayısı, ebat (cm veya A4/A5), kapak tipi ve kağıt gramajını ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'AUTO_HARDWARE') {
    if (!/(uyumlu|model|mm|cm|watt|volt|bar|devir|paket\s*içeriği)/i.test(fullText)) {
      findings.push({
        name: 'Model Uyumluluğu veya Teknik Ölçü Eksik',
        description: 'Otomotiv/yapı market ürününde uyumlu araç/makine modeli veya teknik ölçü belirtilmemiş.',
        field: 'technicalDetails',
        category: 'C_DIMENSION_TECH_MISMATCH',
        severity: 'HIGH',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Uyumsuz parça/aksesuar siparişi bu kategorideki iadelerin ana kaynağıdır.',
        suggestion: 'Uyumlu araç marka/model yıllarını veya milimetrik bağlantı ölçülerini ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  } else if (sector === 'APPAREL') {
    if (!/(pamuk|polyester|viskon|keten|yün|deri|süet|elastan|likra|kumaş)/i.test(fullText)) {
      findings.push({
        name: 'Kumaş / Materyal İçeriği Eksik',
        description: 'Giyim ürününde kumaş veya materyal oranı belirtilmemiş.',
        field: 'attributes',
        category: 'E_MISSING_ATTRIBUTES',
        severity: 'MEDIUM',
        confidence: 0.9,
        requiresVerification: false,
        rationale: 'Materyal beklentisi uyuşmayan giyim ürünleri sık iade edilir.',
        suggestion: 'Kumaş oranını (örn. "%95 Pamuk, %5 Elastan"), kalıp tipini ve manken/beden ölçüsünü ekleyin.',
        recommendedAction: 'COMPLETE_ATTRIBUTES',
      });
    }
  }

  // 7. Varyant kontrolleri (D)
  if (product.variants.length > 0) {
    const seenKeys = new Set<string>();
    let missingVariantLabel = false;
    let duplicateVariant = false;

    for (const v of product.variants) {
      if (!v.color && !v.size) missingVariantLabel = true;
      const key = `${(v.color ?? '').toLowerCase()}|${(v.size ?? '').toLowerCase()}`;
      if (key !== '|' && seenKeys.has(key)) duplicateVariant = true;
      seenKeys.add(key);
    }

    if (missingVariantLabel) {
      findings.push({
        name: 'Eksik Varyant Tanımı',
        description: 'Bazı varyantlarda hem renk hem beden/boyut bilgisi boş bırakılmış.',
        field: 'variants',
        category: 'D_VARIANT_ERROR',
        severity: 'HIGH',
        confidence: 1,
        requiresVerification: false,
        rationale: 'Belirsiz varyant seçenekleri müşterinin yanlış ürün seçmesine neden olur.',
        suggestion: 'Her varyant için açık renk ve/veya boyut etiketi tanımlayın.',
        recommendedAction: 'IMPROVE_VARIANT',
      });
    }

    if (duplicateVariant) {
      findings.push({
        name: 'Tekrarlayan Varyant Kombinasyonu',
        description: 'Aynı renk ve beden/boyut kombinasyonuna sahip birden fazla varyant tespit edildi.',
        field: 'variants',
        category: 'D_VARIANT_ERROR',
        severity: 'MEDIUM',
        confidence: 1,
        requiresVerification: false,
        rationale: 'Mükerrer varyantlar stok karmaşasına ve yanlış ürün gönderimine yol açar.',
        suggestion: 'Tekrarlayan varyant kayıtlarını birleştirin veya ayrıştırıcı özellik ekleyin.',
        recommendedAction: 'IMPROVE_VARIANT',
      });
    }
  }

  // 8. Yanıltıcı / aşırı mutlak ifadeler (F)
  const combinedText = `${product.title} ${product.description}`;
  for (const { pattern, phrase } of MISLEADING_PATTERNS) {
    if (pattern.test(combinedText)) {
      findings.push({
        name: 'Müşteri Beklentisini Yanlış Yönlendiren İfade',
        description: `Metinde mutlak ve doğrulanması güç bir ifade tespit edildi: "${phrase}".`,
        field: 'description',
        category: 'F_MISLEADING_EXPECTATION',
        severity: 'MEDIUM',
        confidence: 0.92,
        requiresVerification: false,
        rationale:
          'Gerçekçi olmayan mutlak vaatler müşteri memnuniyetsizliğini ve "açıklamayla uyuşmuyor" iadelerini artırır.',
        suggestion:
          'Mutlak ifadeler yerine somut materyal, uyumluluk, dayanıklılık veya ölçü bilgisi paylaşın.',
        recommendedAction: 'REWRITE_DESCRIPTION',
      });
    }
  }

  // 9. Görsel eksikliği veya az görsel kontrolü (B)
  if (product.images.length === 0) {
    findings.push({
      name: 'Ürün Görseli Bulunamadı',
      description: 'Ürün kaydında analiz edilebilir hiçbir görsel yer almıyor.',
      field: 'images',
      category: 'B_IMAGE_TEXT_CONSISTENCY',
      severity: 'HIGH',
      confidence: 1,
      requiresVerification: false,
      rationale: 'Görselsiz listelemelerde ürün beklentisi doğru oluşmaz.',
      suggestion: 'Ürünü farklı açılardan ve gerçek boyut hissini verecek şekilde gösteren en az 4 görsel ekleyin.',
      recommendedAction: 'RESOLVE_IMAGE_MISMATCH',
    });
  } else if (product.images.length === 1) {
    findings.push({
      name: 'Tek Görsel İle Listeleme',
      description: 'Üründe yalnızca 1 adet görsel tespit edildi; alıcılar arka yüz, detay ve boyut referansını göremiyor.',
      field: 'images',
      category: 'B_IMAGE_TEXT_CONSISTENCY',
      severity: 'LOW',
      confidence: 0.95,
      requiresVerification: false,
      rationale: 'Tek görselli ilanlarda müşteri ürün detayını tahmin eder ve beklenti farkı iadesi artar.',
      suggestion: 'Ürünün yakın detay, arka/iç görünüm ve boyut hissi veren en az 3–4 görselini ekleyin.',
      recommendedAction: 'RESOLVE_IMAGE_MISMATCH',
    });
  }

  return findings;
}
