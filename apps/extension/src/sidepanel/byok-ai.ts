import {
  AUDIT_CATEGORIES,
  RISK_SEVERITIES,
  type AuditCategory,
  type AuditFindingOutput,
  type ProductInput,
  type RecommendationAction,
  type RiskSeverity,
  type SeoSalesPackage,
} from '@shoplens/shared';

export type AiMode = 'local' | 'byok' | 'cloud';
export type ByokProvider = 'gemini' | 'openai';

export interface ByokConfig {
  mode: AiMode;
  provider: ByokProvider;
  apiKey: string;
  model: string;
}

export const BYOK_MODELS: Record<ByokProvider, { id: string; label: string }[]> = {
  gemini: [
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Hızlı & Ekonomik)' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Derin Analiz)' },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini (Hızlı & Ekonomik)' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    { id: 'gpt-4o', label: 'GPT-4o (Derin Analiz)' },
  ],
};

export function getDefaultModel(provider: ByokProvider): string {
  return BYOK_MODELS[provider][0]!.id;
}

export const BYOK_PROVIDER_LABELS: Record<ByokProvider, string> = {
  gemini: 'Google Gemini',
  openai: 'OpenAI',
};

const VALID_CATEGORIES = new Set<string>(AUDIT_CATEGORIES);
const VALID_SEVERITIES = new Set<string>(RISK_SEVERITIES);
const VALID_ACTIONS = new Set<string>([
  'FIX_TITLE',
  'REWRITE_DESCRIPTION',
  'COMPLETE_ATTRIBUTES',
  'IMPROVE_VARIANT',
  'RESOLVE_IMAGE_MISMATCH',
  'REVIEW_FINDING',
]);

export function sanitizeApiKey(raw: string): string {
  return raw
    .trim()
    .replace(/^['"`]+|['"`]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .replace(/\s+/g, '');
}

export function detectWrongProviderKey(provider: ByokProvider, key: string): string | null {
  if (provider === 'gemini' && /^sk-/i.test(key)) {
    return 'Girdiğiniz anahtar OpenAI formatında (sk-...). Sağlayıcı olarak "OpenAI" seçin veya Google Gemini anahtarı (AIza...) girin.';
  }
  if (provider === 'openai' && /^AIza/i.test(key)) {
    return 'Girdiğiniz anahtar Google Gemini formatında (AIza...). Sağlayıcı olarak "Google Gemini" seçin veya OpenAI anahtarı (sk-...) girin.';
  }
  return null;
}

function redactKey(message: string, key: string): string {
  if (!key || key.length < 6) return message;
  return message.split(key).join('***');
}

async function parseProviderError(
  res: Response,
  providerLabel: string,
  key: string,
): Promise<string> {
  let detail = '';
  let reason = '';
  try {
    const body = (await res.json()) as {
      error?: {
        message?: string;
        status?: string;
        details?: { reason?: string }[];
      };
    };
    detail = body?.error?.message?.trim() ?? '';
    reason =
      body?.error?.details?.find((d) => typeof d?.reason === 'string')?.reason ??
      body?.error?.status ??
      '';
  } catch {
    // Response body is not JSON
  }

  const safeDetail = detail ? redactKey(detail, key).slice(0, 180) : '';

  if (reason === 'API_KEY_HTTP_REFERRER_BLOCKED') {
    return `${providerLabel} (HTTP ${res.status}): Bu anahtarda "Web sitesi / HTTP referrer" kısıtlaması var; Chrome eklentisi istekleri engelleniyor. Google Cloud Console'dan kısıtlamayı "Yok" yapın veya kısıtlamasız yeni bir anahtar oluşturun.`;
  }
  if (reason === 'SERVICE_DISABLED') {
    return `${providerLabel} (HTTP ${res.status}): Bu Google Cloud projesinde "Generative Language API" etkin değil. Google AI Studio'dan (aistudio.google.com/apikey) yeni anahtar oluşturun.`;
  }
  if (reason === 'API_KEY_INVALID') {
    return `${providerLabel} (HTTP ${res.status}): API anahtarı geçersiz veya silinmiş. Lütfen anahtarı eksiksiz kopyaladığınızdan emin olun.`;
  }
  if (res.status === 401 || res.status === 403) {
    const extra = safeDetail ? ` Detay: ${safeDetail}` : '';
    return `${providerLabel} API anahtarı reddedildi (HTTP ${res.status}).${extra}`;
  }
  if (res.status === 404) {
    return `Seçilen model (${providerLabel}) bulunamadı (HTTP 404). Farklı bir model seçip tekrar deneyin.`;
  }
  if (res.status === 429) {
    return `${providerLabel} kota veya hız limitine ulaşıldı (HTTP 429).${safeDetail ? ` Detay: ${safeDetail}` : ' Daha sonra tekrar deneyin.'}`;
  }
  return `${providerLabel} API hatası (HTTP ${res.status}).${safeDetail ? ` Detay: ${safeDetail}` : ''}`;
}

export function extractJsonObject(raw: string): unknown | null {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1]!.trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(candidate.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

const FALLBACK_MODELS: Record<ByokProvider, Record<string, string[]>> = {
  gemini: {
    'gemini-2.5-pro': ['gemini-2.5-flash', 'gemini-2.0-flash'],
    'gemini-2.5-flash': ['gemini-2.0-flash'],
    'gemini-2.0-flash': ['gemini-2.5-flash'],
  },
  openai: {
    'gpt-4o': ['gpt-4o-mini'],
    'gpt-4.1-mini': ['gpt-4o-mini'],
    'gpt-4o-mini': [],
  },
};

async function callSingleModelJson(
  provider: ByokProvider,
  key: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: true; text: string } | { ok: false; status?: number; error: string }> {
  const label = BYOK_PROVIDER_LABELS[provider];
  try {
    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!res.ok) {
        return { ok: false, status: res.status, error: await parseProviderError(res, label, key) };
      }

      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!text) {
        return { ok: false, error: `${label} boş yanıt döndürdü.` };
      }
      return { ok: true, text };
    }

    // OpenAI Chat Completions
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      return { ok: false, status: res.status, error: await parseProviderError(res, label, key) };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content ?? '';
    if (!text) {
      return { ok: false, error: `${label} boş yanıt döndürdü.` };
    }
    return { ok: true, text };
  } catch {
    return {
      ok: false,
      error: `${label} servisine bağlanılamadı. İnternet bağlantınızı kontrol edin.`,
    };
  }
}

async function callProviderJson(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  systemPrompt: string,
  userPrompt: string,
): Promise<{ ok: true; text: string; usedModel: string } | { ok: false; error: string }> {
  const key = sanitizeApiKey(cfg.apiKey);
  if (!key) {
    return { ok: false, error: 'Lütfen önce bir API anahtarı girin.' };
  }
  const mismatch = detectWrongProviderKey(cfg.provider, key);
  if (mismatch) {
    return { ok: false, error: mismatch };
  }
  const primaryModel = cfg.model || getDefaultModel(cfg.provider);
  const candidates = [primaryModel, ...(FALLBACK_MODELS[cfg.provider][primaryModel] ?? [])];

  let lastError = 'AI isteği tamamlanamadı.';
  for (const model of candidates) {
    const res = await callSingleModelJson(cfg.provider, key, model, systemPrompt, userPrompt);
    if (res.ok) {
      return { ok: true, text: res.text, usedModel: model };
    }
    lastError = res.error;
    // Only auto-fallback on transient overload (503) or rate-limit (429) or missing model (404)
    if (res.status !== 503 && res.status !== 429 && res.status !== 404) {
      return { ok: false, error: res.error };
    }
  }
  return { ok: false, error: lastError };
}

export async function testByokConnection(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
): Promise<{ ok: boolean; message: string }> {
  const res = await callProviderJson(
    cfg,
    'Sadece {"status":"ok"} JSON döndür.',
    'Bağlantı testi yap.',
  );
  if (!res.ok) {
    return { ok: false, message: res.error };
  }
  const fallbackNote =
    res.usedModel !== cfg.model ? ` (yoğunluk nedeniyle yedek model kullanıldı)` : '';
  const parsed = extractJsonObject(res.text);
  if (!parsed) {
    return { ok: true, message: `${BYOK_PROVIDER_LABELS[cfg.provider]} bağlantısı aktif.` };
  }
  return {
    ok: true,
    message: `${BYOK_PROVIDER_LABELS[cfg.provider]} (${res.usedModel}) bağlantısı başarılı!${fallbackNote}`,
  };
}

export interface ByokAuditResult {
  findings: AuditFindingOutput[];
  suggestedTitles?: SeoSalesPackage['suggestedTitles'];
  salesDescription?: string;
  keywords?: string[];
  usedModel?: string;
}

export async function runByokProductAudit(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  product: ProductInput,
): Promise<{ ok: true; data: ByokAuditResult } | { ok: false; error: string }> {
  const systemPrompt = `Sen Trendyol, Hepsiburada, N11, Amazon (TR ve Global) ve Etsy pazaryerleri konusunda uzman bir ürün kalitesi, iade önleme ve SEO asistanısın. Yanıtlarını Türkçe ver.
Yalnızca geçerli JSON döndür. Asla uydurma teknik özellik ekleme; yalnızca verilen ürün bilgilerine dayan.
JSON şeması:
{
  "findings": [
    {
      "category": "${AUDIT_CATEGORIES.join(' | ')}",
      "severity": "CRITICAL | HIGH | MEDIUM | LOW",
      "name": "Kısa Türkçe bulgu başlığı",
      "description": "Somut gerekçe ve iade riski",
      "recommendation": "Satıcının uygulayabileceği net düzeltme",
      "recommendedAction": "FIX_TITLE | REWRITE_DESCRIPTION | COMPLETE_ATTRIBUTES | IMPROVE_VARIANT | RESOLVE_IMAGE_MISMATCH | REVIEW_FINDING"
    }
  ],
  "suggestedTitles": [
    { "angle": "Arama Odaklı", "title": "En fazla 95 karakter SEO başlığı" },
    { "angle": "Dönüşüm Odaklı", "title": "En fazla 95 karakter başlık" },
    { "angle": "Net & Güven Veren", "title": "En fazla 95 karakter başlık" }
  ],
  "salesDescription": "Satış odaklı, gerçek özellikleri içeren ve iade riskini azaltan Türkçe açıklama metni",
  "keywords": ["anahtar kelime 1", "anahtar kelime 2"]
}`;

  const attributesText = Object.entries(product.attributes)
    .slice(0, 25)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n');

  const userPrompt = `Ürün Başlığı: ${product.title}
Marka: ${product.brand || 'Belirtilmemiş'}
Kategori: ${product.category || 'Belirtilmemiş'}
Görsel Sayısı: ${product.images.length}
Özellikler:
${attributesText || '(Özellik tablosu yok)'}
Açıklama:
${product.description.slice(0, 2500) || '(Açıklama boş)'}

En fazla 5 yüksek etkili iade/tutarlılık bulgusu çıkar. Eğer gerçekten sorun yoksa findings dizisini boş döndür.`;

  const res = await callProviderJson(cfg, systemPrompt, userPrompt);
  if (!res.ok) return res;

  const parsed = extractJsonObject(res.text) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'AI yanıtı beklenen JSON formatında değildi.' };
  }

  const rawFindings = Array.isArray(parsed.findings) ? parsed.findings : [];
  const findings: AuditFindingOutput[] = [];
  for (const item of rawFindings.slice(0, 5)) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    const name = typeof f.name === 'string' ? f.name.trim() : '';
    const description = typeof f.description === 'string' ? f.description.trim() : '';
    const recommendation = typeof f.recommendation === 'string' ? f.recommendation.trim() : '';
    if (!name || !description) continue;

    const category: AuditCategory =
      typeof f.category === 'string' && VALID_CATEGORIES.has(f.category)
        ? (f.category as AuditCategory)
        : 'H_DESCRIPTION_AMBIGUITY';
    const severity: RiskSeverity =
      typeof f.severity === 'string' && VALID_SEVERITIES.has(f.severity)
        ? (f.severity as RiskSeverity)
        : 'MEDIUM';
    const recommendedAction: RecommendationAction =
      typeof f.recommendedAction === 'string' && VALID_ACTIONS.has(f.recommendedAction)
        ? (f.recommendedAction as RecommendationAction)
        : 'REVIEW_FINDING';

    findings.push({
      category,
      severity,
      name,
      description,
      field: typeof f.field === 'string' && f.field.trim() ? f.field.trim() : 'description',
      rationale:
        typeof f.rationale === 'string' && f.rationale.trim()
          ? f.rationale.trim()
          : 'AI tarafından ürün metni analiz edilerek tespit edildi.',
      suggestion: recommendation || 'İlan metnini kontrol edip netleştirin.',
      recommendedText:
        typeof f.recommendedText === 'string' && f.recommendedText.trim()
          ? f.recommendedText.trim()
          : recommendation || undefined,
      recommendedAction,
      confidence: 0.78,
      requiresVerification: true,
    });
  }

  const rawTitles = Array.isArray(parsed.suggestedTitles) ? parsed.suggestedTitles : [];
  const suggestedTitles: SeoSalesPackage['suggestedTitles'] = [];
  for (const item of rawTitles.slice(0, 3)) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Record<string, unknown>;
    const title = typeof t.title === 'string' ? t.title.trim() : '';
    if (!title) continue;
    suggestedTitles.push({
      angle: typeof t.angle === 'string' && t.angle.trim() ? t.angle.trim() : 'AI Önerisi',
      title,
      charCount: title.length,
    });
  }

  const salesDescription =
    typeof parsed.salesDescription === 'string' && parsed.salesDescription.trim().length > 20
      ? parsed.salesDescription.trim()
      : undefined;

  const keywords = Array.isArray(parsed.keywords)
    ? parsed.keywords
        .filter((k): k is string => typeof k === 'string' && k.trim().length > 1)
        .slice(0, 12)
    : undefined;

  return {
    ok: true,
    data: {
      findings,
      suggestedTitles: suggestedTitles.length > 0 ? suggestedTitles : undefined,
      salesDescription,
      keywords: keywords && keywords.length > 0 ? keywords : undefined,
      usedModel: res.usedModel,
    },
  };
}

export async function runByokReviewFaq(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  reviews: string[],
): Promise<
  { ok: true; data: { detectedTopics: string[]; faqParagraph: string } } | { ok: false; error: string }
> {
  const systemPrompt = `Sen e-ticaret müşteri yorum ve soru-cevap analistisin.
Verilen müşteri yorum/sorularındaki gerçek tekrar eden endişeleri grupla ve ürün açıklamasına eklenebilecek, abartısız ve iade önleyici bir Türkçe SSS bloğu üret.
Yalnızca geçerli JSON döndür:
{
  "detectedTopics": ["Kalıp/Beden", "Kargo/Paket", ...],
  "faqParagraph": "Sık Sorulan Sorular:\n..."
}`;

  const joined = reviews
    .slice(0, 40)
    .map((line, i) => `${i + 1}. ${line.slice(0, 280)}`)
    .join('\n');

  const res = await callProviderJson(cfg, systemPrompt, `Yorum ve sorular:\n${joined}`);
  if (!res.ok) return res;

  const parsed = extractJsonObject(res.text) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'AI yanıtı okunamadı.' };
  }
  const faqParagraph =
    typeof parsed.faqParagraph === 'string' ? parsed.faqParagraph.trim() : '';
  if (!faqParagraph) {
    return { ok: false, error: 'AI SSS metni üretemedi.' };
  }
  const detectedTopics = Array.isArray(parsed.detectedTopics)
    ? parsed.detectedTopics
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .slice(0, 8)
    : [];

  return { ok: true, data: { detectedTopics, faqParagraph } };
}

export interface CompareSummaryInput {
  title: string;
  qualityScore: number;
  seoScore: number;
  priceTry: number | null;
  currency?: string;
  imageCount: number;
  descLength: number;
  findingCount: number;
}

export async function runByokCompareAdvice(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  productA: CompareSummaryInput,
  productB: CompareSummaryInput,
): Promise<
  { ok: true; data: { headline: string; actions: string[]; usedModel: string } } | { ok: false; error: string }
> {
  const systemPrompt = `Sen e-ticaret pazaryeri büyüme uzmanısın.
Ürün A (satıcının kendi ilanı) ile Rakip B ilanını karşılaştırıp satıcının Rakip B'yi dönüşüm, kalite ve SEO açısından nasıl geçebileceğini 3-4 somut Türkçe aksiyon maddesiyle yaz.
Yalnızca geçerli JSON döndür:
{
  "headline": "Tek cümlelik net durum özeti",
  "actions": ["Somut aksiyon 1", "Somut aksiyon 2", "Somut aksiyon 3"]
}`;

  const fmtPrice = (p: CompareSummaryInput) =>
    p.priceTry !== null ? `${p.priceTry} ${(p.currency || 'TRY').toUpperCase()}` : 'Bilinmiyor';
  const userPrompt = `Ürün A (Benim): ${productA.title} | Kalite: ${productA.qualityScore}/100 | SEO: ${productA.seoScore}/100 | Fiyat: ${fmtPrice(productA)} | Görsel: ${productA.imageCount} | Açıklama: ${productA.descLength} krk | Hata: ${productA.findingCount}
Rakip B: ${productB.title} | Kalite: ${productB.qualityScore}/100 | SEO: ${productB.seoScore}/100 | Fiyat: ${fmtPrice(productB)} | Görsel: ${productB.imageCount} | Açıklama: ${productB.descLength} krk | Hata: ${productB.findingCount}`;

  const res = await callProviderJson(cfg, systemPrompt, userPrompt);
  if (!res.ok) return res;

  const parsed = extractJsonObject(res.text) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'AI kıyas yorumu okunamadı.' };
  }
  const headline = typeof parsed.headline === 'string' ? parsed.headline.trim() : '';
  const actions = Array.isArray(parsed.actions)
    ? parsed.actions
        .filter((a): a is string => typeof a === 'string' && a.trim().length > 3)
        .slice(0, 5)
    : [];
  if (!headline && actions.length === 0) {
    return { ok: false, error: 'AI aksiyon önerisi üretemedi.' };
  }
  return {
    ok: true,
    data: {
      headline: headline || 'Rakip karşılaştırma özeti hazır.',
      actions,
      usedModel: res.usedModel,
    },
  };
}

export interface VisionFinding {
  imageIndex: number;
  status: 'OK' | 'WARNING' | 'MISMATCH';
  title: string;
  detail: string;
}

export interface VisionAuditResult {
  summary: string;
  findings: VisionFinding[];
  usedModel: string;
  inspectedCount: number;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function fetchImageAsBase64(
  url: string,
): Promise<{ mimeType: string; base64: string } | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const rawMime = res.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
    const mimeType =
      rawMime === 'image/png' || rawMime === 'image/webp' || rawMime === 'image/jpeg'
        ? rawMime
        : 'image/jpeg';
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 3_500_000) return null;
    return { mimeType, base64: arrayBufferToBase64(buf) };
  } catch {
    return null;
  }
}

async function callSingleVisionModel(
  provider: ByokProvider,
  key: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  images: { mimeType: string; base64: string }[],
): Promise<{ ok: true; text: string } | { ok: false; status?: number; error: string }> {
  const label = BYOK_PROVIDER_LABELS[provider];
  try {
    if (provider === 'gemini') {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model,
      )}:generateContent`;
      const parts: unknown[] = [{ text: userPrompt }];
      for (const img of images) {
        parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
      }
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      });
      if (!res.ok) {
        return { ok: false, status: res.status, error: await parseProviderError(res, label, key) };
      }
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!text) return { ok: false, error: `${label} boş yanıt döndürdü.` };
      return { ok: true, text };
    }

    // OpenAI Vision
    const contentParts: unknown[] = [{ type: 'text', text: userPrompt }];
    for (const img of images) {
      contentParts.push({
        type: 'image_url',
        image_url: { url: `data:${img.mimeType};base64,${img.base64}`, detail: 'low' },
      });
    }
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: contentParts },
        ],
      }),
    });
    if (!res.ok) {
      return { ok: false, status: res.status, error: await parseProviderError(res, label, key) };
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content ?? '';
    if (!text) return { ok: false, error: `${label} boş yanıt döndürdü.` };
    return { ok: true, text };
  } catch {
    return { ok: false, error: `${label} görsel analiz servisine bağlanılamadı.` };
  }
}

export async function runByokVisionImageAudit(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  product: Pick<ProductInput, 'title' | 'brand' | 'attributes'>,
  imageUrls: string[],
): Promise<{ ok: true; data: VisionAuditResult } | { ok: false; error: string }> {
  const key = sanitizeApiKey(cfg.apiKey);
  if (!key) return { ok: false, error: 'Lütfen önce bir API anahtarı girin.' };
  const mismatch = detectWrongProviderKey(cfg.provider, key);
  if (mismatch) return { ok: false, error: mismatch };

  const targetUrls = imageUrls.slice(0, 3);
  const loaded: { mimeType: string; base64: string }[] = [];
  for (const url of targetUrls) {
    const data = await fetchImageAsBase64(url);
    if (data) loaded.push(data);
  }
  if (loaded.length === 0) {
    return {
      ok: false,
      error: 'Ürün görselleri analiz için indirilemedi (site engeli veya geçersiz bağlantı).',
    };
  }

  const systemPrompt = `Sen Türkiye e-ticaret ürün görseli ve iade önleme denetçisisin.
Gönderilen gerçek ürün fotoğraflarını başlık ve özelliklerle karşılaştır.
Kontrol et: (1) Renk/ton uyumu, (2) Kutu/etiket üzerindeki gramaj/hacim/adet yazıları (OCR), (3) Görsel kalitesi/netlik/filigran/kadraj.
Işık veya açı yüzünden emin olamadığında kesin hata uydurma; "WARNING" kullan ve "doğrulama gerekir" de.
Yalnızca geçerli JSON döndür:
{
  "summary": "1-2 cümlelik net genel değerlendirme",
  "findings": [
    { "imageIndex": 1, "status": "OK | WARNING | MISMATCH", "title": "Kısa başlık", "detail": "Somut gözlem" }
  ]
}`;

  const attrs = Object.entries(product.attributes)
    .slice(0, 10)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  const userPrompt = `Ürün Başlığı: ${product.title}
Marka: ${product.brand || 'Belirtilmemiş'}
Özellikler: ${attrs || 'Yok'}
Toplam gönderilen görsel sayısı: ${loaded.length} (sırasıyla Görsel #1..#${loaded.length}).`;

  const primaryModel = cfg.model || getDefaultModel(cfg.provider);
  const candidates = [primaryModel, ...(FALLBACK_MODELS[cfg.provider][primaryModel] ?? [])];

  let lastError = 'Görsel AI analizi tamamlanamadı.';
  let okText = '';
  let usedModel = primaryModel;

  for (const model of candidates) {
    const res = await callSingleVisionModel(
      cfg.provider,
      key,
      model,
      systemPrompt,
      userPrompt,
      loaded,
    );
    if (res.ok) {
      okText = res.text;
      usedModel = model;
      break;
    }
    lastError = res.error;
    if (res.status !== 503 && res.status !== 429 && res.status !== 404) {
      return { ok: false, error: res.error };
    }
  }

  if (!okText) return { ok: false, error: lastError };

  const parsed = extractJsonObject(okText) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'AI görsel yanıtı okunamadı.' };
  }

  const rawFindings = Array.isArray(parsed.findings) ? parsed.findings : [];
  const findings: VisionFinding[] = [];
  for (const item of rawFindings.slice(0, 6)) {
    if (!item || typeof item !== 'object') continue;
    const f = item as Record<string, unknown>;
    const title = typeof f.title === 'string' ? f.title.trim() : '';
    const detail = typeof f.detail === 'string' ? f.detail.trim() : '';
    if (!title || !detail) continue;
    const status =
      f.status === 'MISMATCH' || f.status === 'WARNING' || f.status === 'OK' ? f.status : 'WARNING';
    const idx = Number(f.imageIndex);
    findings.push({
      imageIndex: Number.isFinite(idx) && idx >= 1 ? Math.round(idx) : 1,
      status,
      title,
      detail,
    });
  }

  return {
    ok: true,
    data: {
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : 'Görsel AI incelemesi tamamlandı.',
      findings,
      usedModel,
      inspectedCount: loaded.length,
    },
  };
}

export interface ExportTranslationResult {
  etsyTitle: string;
  etsyTags: string[];
  etsyDescription: string;
  amazonBullets: string[];
  amazonBackendTerms: string;
  usedModel: string;
}

/**
 * Trendyol/TR ürününü Etsy & Amazon Global için doğal İngilizce SEO taslağına çevirir (BYOK AI).
 */
export async function runByokExportTranslate(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  product: ProductInput,
): Promise<{ ok: true; data: ExportTranslationResult } | { ok: false; error: string }> {
  const systemPrompt = `You are an expert cross-border e-commerce translator and SEO specialist for Etsy and Amazon US/UK.
Translate and optimize the provided product listing into natural, high-converting English WITHOUT inventing any fake specs, materials, or measurements.
Never include trademarked third-party brand names (Disney, Nike, Lego, etc.).
Return ONLY valid JSON:
{
  "etsyTitle": "Max 140 chars natural Etsy SEO title",
  "etsyTags": ["13 unique multi-word English tags, EACH strictly <= 20 chars"],
  "etsyDescription": "Clear English Etsy description with specs and care note",
  "amazonBullets": ["5 concise uppercase-lead Amazon bullet points"],
  "amazonBackendTerms": "Space-separated English backend keywords strictly <= 249 bytes, excluding words already in etsyTitle"
}`;

  const attrs = Object.entries(product.attributes)
    .slice(0, 15)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n');
  const dims = Object.entries(product.dimensions)
    .slice(0, 8)
    .map(([k, v]) => `- ${k}: ${v}`)
    .join('\n');

  const userPrompt = `Product Title: ${product.title}
Brand: ${product.brand || 'None'}
Category: ${product.category || 'General'}
Dimensions:
${dims || '(none)'}
Attributes:
${attrs || '(none)'}
Description:
${product.description.slice(0, 2000) || '(empty)'}`;

  const res = await callProviderJson(cfg, systemPrompt, userPrompt);
  if (!res.ok) return res;

  const parsed = extractJsonObject(res.text) as Record<string, unknown> | null;
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'AI çeviri yanıtı JSON formatında okunamadı.' };
  }

  const etsyTitle =
    typeof parsed.etsyTitle === 'string' ? parsed.etsyTitle.trim().slice(0, 140) : '';
  const etsyTags = Array.isArray(parsed.etsyTags)
    ? Array.from(
        new Set(
          parsed.etsyTags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim().toLowerCase())
            .filter((t) => t.length >= 3 && t.length <= 20),
        ),
      ).slice(0, 13)
    : [];
  const etsyDescription =
    typeof parsed.etsyDescription === 'string' ? parsed.etsyDescription.trim() : '';
  const amazonBullets = Array.isArray(parsed.amazonBullets)
    ? parsed.amazonBullets
        .filter((b): b is string => typeof b === 'string' && b.trim().length > 5)
        .map((b) => b.trim())
        .slice(0, 5)
    : [];
  const rawBackend =
    typeof parsed.amazonBackendTerms === 'string' ? parsed.amazonBackendTerms.trim() : '';
  const amazonBackendTerms = new TextEncoder().encode(rawBackend).length <= 249
    ? rawBackend
    : rawBackend.slice(0, 240).trim();

  if (!etsyTitle && amazonBullets.length === 0) {
    return { ok: false, error: 'AI ihracat taslağı üretemedi.' };
  }

  return {
    ok: true,
    data: {
      etsyTitle,
      etsyTags,
      etsyDescription,
      amazonBullets,
      amazonBackendTerms,
      usedModel: res.usedModel,
    },
  };
}

/**
 * Tek bir müşteri sorusuna nazik, kurumsal ve iade önleyici hazır satıcı yanıtı üretir (BYOK AI).
 */
export async function runByokCustomerReply(
  cfg: Pick<ByokConfig, 'provider' | 'apiKey' | 'model'>,
  question: string,
  product: Pick<ProductInput, 'title' | 'description' | 'attributes'>,
  lang: 'tr' | 'en',
): Promise<{ ok: true; data: { reply: string; usedModel: string } } | { ok: false; error: string }> {
  const targetLang = lang === 'en' ? 'English' : 'Turkish';
  const systemPrompt = `You are a polite, trustworthy e-commerce customer support specialist.
Write a concise, warm, anti-return reply in ${targetLang} answering the buyer's question using ONLY verified facts from the product info (never invent specs, stock, or delivery guarantees). End with a gentle helpful closing.
Return ONLY valid JSON: { "reply": "..." }`;

  const attrs = Object.entries(product.attributes)
    .slice(0, 12)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' | ');

  const userPrompt = `Product: ${product.title}
Specs: ${attrs || '(none)'}
Description excerpt: ${product.description.slice(0, 1000) || '(none)'}
Customer question: ${question.slice(0, 500)}`;

  const res = await callProviderJson(cfg, systemPrompt, userPrompt);
  if (!res.ok) return res;

  const parsed = extractJsonObject(res.text) as Record<string, unknown> | null;
  const reply = parsed && typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
  if (!reply) {
    return { ok: false, error: 'AI yanıt üretemedi.' };
  }
  return { ok: true, data: { reply, usedModel: res.usedModel } };
}
