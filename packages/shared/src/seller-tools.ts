import type { AuditFindingOutput, ProductInput } from './schemas.js';
import {
  detectProductSector,
  PRODUCT_SECTOR_LABELS,
  type ProductSector,
} from './deterministic-rules.js';

export interface ParsedTrendyolUrl {
  valid: boolean;
  type: 'STORE' | 'PRODUCT' | 'PARTNER' | 'UNKNOWN';
  storeSlug?: string;
  merchantId?: string;
  productId?: string;
  normalizedUrl: string;
}

/**
 * Trendyol mağaza, ürün veya satıcı paneli URL'lerini güvenli biçimde ayrıştırır.
 * Örnek: https://www.trendyol.com/magaza/katia-and-bony-m-4227 -> storeSlug: "katia-and-bony", merchantId: "4227"
 */
export function parseTrendyolUrl(rawUrl: string): ParsedTrendyolUrl {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (!host.endsWith('trendyol.com')) {
      return { valid: false, type: 'UNKNOWN', normalizedUrl: trimmed };
    }

    if (host.startsWith('partner.')) {
      const prodMatch = parsed.pathname.match(/products\/(\d+)/i);
      return {
        valid: true,
        type: 'PARTNER',
        productId: prodMatch?.[1],
        normalizedUrl: parsed.toString(),
      };
    }

    // Store URL: /magaza/<slug>-m-<id> or /sr?mid=<id>
    const storeMatch = parsed.pathname.match(/\/magaza\/([a-z0-9-]+)-m-(\d+)/i);
    if (storeMatch) {
      return {
        valid: true,
        type: 'STORE',
        storeSlug: storeMatch[1],
        merchantId: storeMatch[2],
        normalizedUrl: parsed.toString(),
      };
    }

    const midParam = parsed.searchParams.get('mid');
    if (midParam && /^\d+$/.test(midParam)) {
      return {
        valid: true,
        type: 'STORE',
        merchantId: midParam,
        normalizedUrl: parsed.toString(),
      };
    }

    // Product URL: /<brand>/<slug>-p-<id>
    const productMatch = parsed.pathname.match(/-p-(\d+)/i);
    if (productMatch) {
      return {
        valid: true,
        type: 'PRODUCT',
        productId: productMatch[1],
        normalizedUrl: parsed.toString(),
      };
    }

    return { valid: true, type: 'UNKNOWN', normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, type: 'UNKNOWN', normalizedUrl: trimmed };
  }
}

/**
 * Her bulgu için Trendyol ilanına doğrudan yapıştırılabilecek hazır Türkçe metin üretir.
 */
export function generateCopyReadyFix(
  product: Pick<ProductInput, 'title' | 'description' | 'brand' | 'category'>,
  finding: AuditFindingOutput,
): string {
  if (finding.recommendedText && finding.recommendedText.trim().length > 10) {
    return finding.recommendedText.trim();
  }

  switch (finding.category) {
    case 'A_TITLE_DESC_CONSISTENCY':
      return `${product.title} — Paket İçeriği: Başlıkta belirtilen adetle birebir aynı olacak şekilde gönderilir. Sipariş öncesinde paket içeriğini ve varyant seçimini kontrol ediniz.`;
    case 'C_DIMENSION_TECH_MISMATCH':
      return `Ürün Ölçüleri ve Teknik Bilgiler: En: [__ cm], Boy: [__ cm], Yükseklik/Hacim: [__ cm / __ ml], Ağırlık: [__ gr]. Kalıp/Uygunluk: Standart ölçüdür; ara ölçülerde detaylı ölçü tablosunu inceleyiniz.`;
    case 'F_MISLEADING_EXPECTATION':
      return `${product.description
        .replace(/kesinlikle\s+(bozulmaz|kırılmaz|solmaz|yırtılmaz)/gi, 'doğru kullanımda uzun ömürlüdür')
        .replace(/her\s+bedene\s+(uyar|uyumludur)/gi, 'belirtilen beden/numara aralığı ile uyumludur')
        .trim()} Ürün bakım ve kullanım talimatlarına uygun kullanıldığında formunu korur.`;
    case 'H_DESCRIPTION_AMBIGUITY':
      return `${product.title}${product.brand ? ` (${product.brand})` : ''}. Materyal: [Kumaş/Gövde materyalini yazın]. Paket İçeriği: [Net adet]. Ölçüler: [En x Boy cm / ml]. Bakım Talimatı: [Yıkama veya temizlik bilgisi].`;
    case 'E_MISSING_ATTRIBUTES':
      return `Marka: ${product.brand || '[Tescilli Marka Adı]'} | Kategori: ${product.category || '[Ürün Kategorisi]'} | Menşei: Türkiye | Paket İçeriği: Eksiksiz orijinal ambalajında gönderilir.`;
    case 'D_VARIANT_ERROR':
      return `Varyant Bilgilendirmesi: Görselde seçili renk ve beden/boyut gönderilir. Sipariş vermeden önce renk ve beden seçeneğini kontrol ediniz.`;
    default:
      return finding.suggestion;
  }
}

export interface ReviewInsightSummary {
  totalCount: number;
  positiveCount: number;
  complaintCount: number;
  questionCount: number;
  positiveHighlights: string[];
  complaintWarnings: string[];
  customerQuestions: string[];
}

export interface FaqGenerationResult {
  detectedTopics: string[];
  faqParagraph: string;
  insights: ReviewInsightSummary;
}

const FAQ_TOPIC_TEMPLATES: {
  pattern: RegExp;
  topic: string;
  qa: string;
}[] = [
  {
    pattern: /(^|[^a-zçğıöşü])(yıkanır|makine|bulaşık|derece|çeker\s+mi|solar\s+mı|wash(?:able)?|dishwasher|microwave|shrink|fade|care)($|[^a-zçğıöşü])/i,
    topic: 'Yıkama & Bakım',
    qa: '• Yıkama / Bakım: Ürün etiketindeki bakım talimatına uygun şekilde (ör. 30°C hassas yıkama veya nemli bezle silme) uzun ömürlü kullanılabilir.',
  },
  {
    pattern:
      /(^|[^a-zçğıöşü])(kalıp|kalıbı|beden|bedeni|bedeninizi|dar\s+mı|bol\s+mu|kaç\s+beden|numara|numarası|runs?\s+small|runs?\s+large|true\s+to\s+size|tight|loose|sizing)($|[^a-zçğıöşü])/i,
    topic: 'Beden & Kalıp',
    qa: '• Kalıp & Beden Seçimi: Müşteriler kalıp/beden bilgisi arıyor. Açıklamada dar/normal/bol kalıp bilgisini ve ara beden tavsiyesini net yazın.',
  },
  {
    pattern:
      /(^|[^a-zçğıöşü])(ölçü|ölçüsü|cm|mm|kaç\s+ml|litre|ağırlık|boyut|boyutu|küçük\s+geldi|büyük\s+geldi|inch(?:es)?|size|dimensions?|weight|smaller\s+than|bigger\s+than)($|[^a-zçğıöşü])/i,
    topic: 'Ölçü & Boyut',
    qa: '• Net Ölçüler: Müşteriler boyut/ölçü detayına dikkat ediyor. En, boy, yükseklik (cm) veya hacim (ml) bilgisini net rakamlarla belirtin.',
  },
  {
    pattern:
      /(^|[^a-zçğıöşü])(astar|iç\s+göster|kumaş|pamuk|materyal|çelik|plastik|mıknatıs|kalite|kalitesi|material|fabric|cotton|steel|leather|wooden|ceramic|sturdy|quality)($|[^a-zçğıöşü])/i,
    topic: 'Materyal & Kalite',
    qa: '• Materyal & Kalite: Kullanılan ana malzemeyi ve dayanıklılık bilgisini (mıknatıs gücü, kumaş oranı, gövde malzemesi vb.) açıkça yazın.',
  },
  {
    pattern:
      /(^|[^a-zçğıöşü])(kaç\s+adet|kaç\s+parça|tek\s+mi|çift\s+mi|paket\s+içeriği|kutudan|eksik\s+geldi|eksik\s+çıktı|parça\s+eksik|how\s+many|included|missing|comes?\s+with|pack\s+of|set\s+of)($|[^a-zçğıöşü])/i,
    topic: 'Paket İçeriği',
    qa: '• Paket İçeriği: Sipariş içeriğindeki net adet ve parça sayısını başlık ve açıklamada birebir eşitleyin.',
  },
  {
    pattern:
      /(^|[^a-zçğıöşü])(renk|rengi|tonu|mat\s+mı|parlak\s+mı|farklı\s+renk|color|colour|shade|matte|glossy)($|[^a-zçğıöşü])/i,
    topic: 'Renk & Görünüm',
    qa: '• Renk & Görünüm: Işık farkından doğabilecek ufak ton değişiklikleri dışında ürün görselle birebir aynı renktedir.',
  },
];

const COMPLAINT_REGEX =
  /(kırık|kırıldı|yırtık|hasar|bozuk|çalışmıyor|eksik|küçük\s+geldi|büyük\s+geldi|dar\s+geldi|soldu|döküldü|akıyor|iade|beğenmedim|kötü|berbat|pişman|defolu|çizik|yanlış\s+geldi|geç\s+geldi|kalitesiz|zayıf|kopuyor|kokuyor|tutmuyor|broken|damaged|cracked|defective|missing|wrong\s+item|disappointed|terrible|poor\s+quality|cheap|refund|return|leaked?|scratched|late\s+delivery|didn'?t\s+work|stopped\s+working|smaller\s+than)/i;

const QUESTION_REGEX =
  /(\?|var\s+mı|olur\s+mu|uygun\s+mu|uyar\s+mı|yıkanır\s+mı|kaç\s+(adet|cm|parça|yaş|kg|ml|litre)|does\s+it|is\s+it|can\s+it|will\s+it|how\s+(many|much|big|long))/i;

const POSITIVE_REGEX =
  /(harika|güzel|mükemmel|süper|kaliteli|tavsiye|beğendim|bayıldım|sağlam|güçlü|çok\s+iyi|memnun|severek|teşekkür|sorunsuz|tam\s+oldu|amazing|awesome|great|love\s+it|loved|perfect|excellent|beautiful|gorgeous|sturdy|recommend|fast\s+shipping|well\s+packaged|worth\s+it|wonderful|happy\s+with|good\s+quality)/i;

function truncateSnippet(line: string, max = 140): string {
  const clean = line.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
}

/**
 * Müşteri yorum ve sorularını gerçek içeriklerine göre Olumlu / Şikâyet / Soru olarak özetler
 * ve ürünle gerçekten ilgili, ilana eklenebilecek net bir bilgilendirme / SSS metni üretir.
 */
export function generateFaqParagraphFromQuestions(questions: string[]): FaqGenerationResult {
  const cleaned = questions.map((q) => q.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const joined = cleaned.join('\n');
  const detectedTopics: string[] = [];
  const topicLines: string[] = [];

  for (const tpl of FAQ_TOPIC_TEMPLATES) {
    if (tpl.pattern.test(joined)) {
      detectedTopics.push(tpl.topic);
      topicLines.push(tpl.qa);
    }
  }

  const positiveHighlights: string[] = [];
  const complaintWarnings: string[] = [];
  const customerQuestions: string[] = [];
  let positiveCount = 0;
  let complaintCount = 0;
  let questionCount = 0;

  for (const line of cleaned) {
    const isQuestion = QUESTION_REGEX.test(line);
    const isComplaint = COMPLAINT_REGEX.test(line);
    const isPositive = POSITIVE_REGEX.test(line);

    if (isQuestion) {
      questionCount++;
      if (customerQuestions.length < 4) customerQuestions.push(truncateSnippet(line));
    } else if (isComplaint) {
      complaintCount++;
      if (complaintWarnings.length < 4) complaintWarnings.push(truncateSnippet(line));
    } else if (isPositive) {
      positiveCount++;
      if (positiveHighlights.length < 3) positiveHighlights.push(truncateSnippet(line));
    }
  }

  const blockParts: string[] = [];
  if (complaintWarnings.length > 0) {
    blockParts.push(
      'İADE ÖNLEYİCİ AÇIKLAMA NOTLARI (ŞİKÂYETLERDEN):\n' +
        topicLines.join('\n'),
    );
  } else if (questionCount > 0 && topicLines.length > 0) {
    blockParts.push('SIK SORULAN BİLGİLER (SİPARİŞ ÖNCESİ)\n' + topicLines.join('\n'));
  } else if (positiveCount > 0) {
    const likedTopics =
      detectedTopics.length > 0 ? detectedTopics.join(', ') : 'kalitesi ve kullanımı';
    blockParts.push(
      `İLANDA ÖNE ÇIKARILABİLECEK GÜÇLÜ YÖNLER\n• İncelenen ${cleaned.length} yorumda müşteriler en çok ${likedTopics.toLocaleLowerCase('tr-TR')} konusunda memnuniyet bildirmiş.\n• Örnek gerçek alıcı deneyimi: "${positiveHighlights[0] ?? ''}"`,
    );
  }

  if (blockParts.length === 0) {
    blockParts.push(
      'MÜŞTERİ BİLGİLENDİRME NOTU\n• Ürün ölçüleri, materyali ve paket içeriği sipariş öncesinde net olarak paylaşılmıştır; ek sorularınız için satıcıya sor bölümünden ulaşabilirsiniz.',
    );
  }

  return {
    detectedTopics,
    faqParagraph: blockParts.join('\n\n'),
    insights: {
      totalCount: cleaned.length,
      positiveCount,
      complaintCount,
      questionCount,
      positiveHighlights,
      complaintWarnings,
      customerQuestions,
    },
  };
}

export interface EstimatedSavingsResult {
  estimatedSavingsTry: number;
  estimatedPreventedReturns: number;
  assumptionNote: string;
}

/**
 * Satıcının kendi girdiği gidiş-dönüş kargo + paketleme maliyetine göre
 * şeffaf varsayımla tahmini korunan iade zararını hesaplar.
 */
export function calculateEstimatedSavingsTry(params: {
  roundTripReturnCostTry: number;
  resolvedCriticalCount: number;
  resolvedHighCount: number;
}): EstimatedSavingsResult {
  const unitCost = Math.max(0, params.roundTripReturnCostTry);
  // Muhafazakâr varsayım: her kritik hata düzeltmesi ortalama 3, her yüksek hata 1 gereksiz iadeyi önler
  const estimatedPreventedReturns =
    params.resolvedCriticalCount * 3 + params.resolvedHighCount * 1;
  const estimatedSavingsTry = Math.round(estimatedPreventedReturns * unitCost);

  return {
    estimatedSavingsTry,
    estimatedPreventedReturns,
    assumptionNote: `Hesaplama varsayımı: Çözülen her kritik bulgu ~3, her yüksek bulgu ~1 gereksiz iadeyi önler; birim gidiş-dönüş kargo + paketleme maliyeti ${unitCost} TL olarak alınmıştır. Kesin finansal garanti değildir.`,
  };
}

export interface ImprovedListingDraft {
  sector: ProductSector;
  sectorLabel: string;
  improvedTitle: string;
  improvedDescription: string;
}

const SECTOR_CHECKLIST_BLOCKS: Record<ProductSector, string[]> = {
  ELECTRONICS: [
    '• Uyumluluk: [Uyumlu cihaz / giriş tipini yazın — örn. USB-C / iOS / Android]',
    '• Teknik Özellikler: [Güç (W), Kapasite (mAh/GB), Uzunluk (cm) bilgilerini ekleyin]',
    '• Garanti & Kutu İçeriği: [24 Ay Resmi Distribütör Garantili • Kutu içeriği: 1 adet ürün + kablo]',
  ],
  COSMETICS: [
    '• Net Hacim / Tip: [örn. 50 ml • Parfümse EDP/EDT ve koku notaları]',
    '• Uygun Cilt / Saç Tipi: [Kuru / Yağlı / Karma / Hassas / Tüm Tipler]',
    '• Kullanım Şekli: [Günde kaç kez ve nasıl uygulanacağını 2 cümleyle belirtin]',
  ],
  SHOES: [
    '• Kalıp Bilgisi: [Tam kalıptır, kendi numaranızı alabilirsiniz / Dar kalıptır, 1 numara büyük önerilir]',
    '• Materyal & Taban: [Dış yüzey (Hakiki/Suni Deri/Tekstil), iç astar ve taban tipi]',
    '• Topuk / Taban Yüksekliği: [örn. 3 cm rahat taban]',
  ],
  BAGS: [
    '• Net Ölçüler: [En: __ cm x Boy: __ cm x Derinlik: __ cm]',
    '• Kapasite & Kullanım: [A4 dosya / 15.6" laptop uyumluluğu, iç göz ve askı uzunluğu]',
    '• Materyal: [Dış yüzey ve iç astar materyali]',
  ],
  WATCH_JEWELRY: [
    '• Ölçü & Teknik: [Saatte kasa çapı (__ mm), su geçirmezlik (__ ATM), kordon materyali]',
    '• Materyal & Bakım: [Takıda 316L Çelik / 925 Gümüş / Pirinç bilgisi ve su/parfüm temas uyarısı]',
  ],
  PETSHOP: [
    '• Evcil Hayvan Uyumu: [Uygun kedi/köpek kilo ve yaş aralığı]',
    '• Kapasite & Kutu İçeriği: [Net hacim (L/ml) • Adaptör / yedek filtre kutu içeriği bilgisi]',
  ],
  HOME_FURNITURE: [
    '• Net Ölçüler: [En: __ cm x Boy: __ cm x Yükseklik: __ cm veya Hacim: __ ml]',
    '• Materyal: [örn. 304 Paslanmaz Çelik / 18 mm 1. Sınıf Suntalam / %100 Pamuk]',
    '• Kurulum / Bakım: [Demonte / Kurulu gönderim durumu veya bulaşık/çamaşır makinesi uygunluğu]',
  ],
  APPAREL: [
    '• Kumaş / Materyal: [örn. %95 Pamuk, %5 Elastan]',
    '• Kalıp & Manken Ölçüsü: [Dar / Normal / Oversize kalıp • Manken boyu/kilosu ve üzerindeki beden]',
    '• Yıkama Talimatı: [30°C tersten hassas yıkama önerilir]',
  ],
  BABY_TOYS: [
    '• Uygun Yaş / Ay Aralığı: [örn. 0–12 Ay veya 3+ Yaş]',
    '• Güvenlik & Materyal: [BPA içermez, CE belgeli, sağlığa zararsız materyal]',
  ],
  FOOD_SUPPLEMENT: [
    '• Net Ağırlık / Adet: [örn. 250 gr / 60 Kapsül]',
    '• İçindekiler & Alerjen Uyarısı: [Temel bileşenleri ve alerjen bilgisini yazın]',
    '• Saklama Koşulu: [Serin ve kuru yerde, doğrudan güneş ışığından uzakta muhafaza ediniz]',
  ],
  BOOKS_STATIONERY: [
    '• Ebat & Sayfa / Adet: [A4/A5 veya cm ölçüsü, sayfa sayısı, kağıt gramajı (gr/m²) ve kapak tipi]',
  ],
  AUTO_HARDWARE: [
    '• Uyumlu Model / Ölçü: [Uyumlu araç marka/model yılları veya mm/W/V teknik ölçüsü]',
    '• Paket İçeriği: [Gönderilecek net parça adedi]',
  ],
  GENERAL: [
    '• Ölçü / Boyut: [En x Boy x Yükseklik (cm) veya Ağırlık (gr)]',
    '• Materyal & Paket İçeriği: [Üretim malzemesi ve paketteki net adet]',
  ],
};

/**
 * Herhangi bir sektördeki ürün için tüm tespit edilen eksikleri kapatan,
 * temizlenmiş ve kopyalayıp doğrudan e-ticaret sitesine yapıştırılabilecek tam ilan taslağı üretir.
 */
export function generateImprovedListingDraft(
  product: Pick<ProductInput, 'title' | 'description' | 'brand' | 'category'>,
  findings: AuditFindingOutput[],
): ImprovedListingDraft {
  const sector = detectProductSector(product);
  const sectorLabel = PRODUCT_SECTOR_LABELS[sector];

  const cleanedBase = (product.description || '')
    .replace(/kesinlikle\s+(bozulmaz|kırılmaz|solmaz|yırtılmaz|sızdırmaz)/gi, 'doğru kullanımda uzun ömürlüdür')
    .replace(/her\s+bedene\s+(uyar|uyumludur)/gi, 'belirtilen beden/numara aralığı ile uyumludur')
    .replace(/tüm\s+(telefon|cihaz|araç)larla\s+uyumlu/gi, 'belirtilen uyumlu modellerle sorunsuz çalışır')
    .trim();

  const improvedTitle = product.brand
    ? product.title.toLowerCase().includes(product.brand.toLowerCase())
      ? product.title
      : `${product.brand} ${product.title}`
    : product.title;

  const lines: string[] = [];
  lines.push(improvedTitle);
  lines.push('');
  if (cleanedBase.length >= 30) {
    lines.push(cleanedBase);
  } else {
    lines.push(
      `${improvedTitle}, günlük kullanım ve uzun ömürlü performans için özenle hazırlanmıştır.`,
    );
  }

  lines.push('');
  lines.push('ÖNE ÇIKAN TEKNİK BİLGİLER:');
  lines.push(...SECTOR_CHECKLIST_BLOCKS[sector]);

  if (findings.some((f) => f.category === 'A_TITLE_DESC_CONSISTENCY')) {
    lines.push('• Paket Adedi Doğrulaması: Başlıkta belirtilen adetle birebir aynı gönderilir.');
  }

  return {
    sector,
    sectorLabel,
    improvedTitle,
    improvedDescription: lines.join('\n'),
  };
}

