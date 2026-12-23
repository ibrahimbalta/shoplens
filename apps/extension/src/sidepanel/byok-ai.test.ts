import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  extractJsonObject,
  runByokCompareAdvice,
  runByokProductAudit,
  runByokReviewFaq,
  runByokVisionImageAudit,
  sanitizeApiKey,
  testByokConnection,
} from './byok-ai';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('byok-ai', () => {
  it('extracts JSON from fenced markdown blocks', () => {
    const parsed = extractJsonObject('```json\n{"status":"ok"}\n```');
    expect(parsed).toEqual({ status: 'ok' });
  });

  it('sends Gemini key via x-goog-api-key header', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"status":"ok"}' }] } }],
        }),
        { status: 200 },
      ),
    );

    const res = await testByokConnection({
      provider: 'gemini',
      apiKey: 'AIzaTestKey123',
      model: 'gemini-2.5-flash',
    });

    expect(res.ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toContain('generativelanguage.googleapis.com');
    expect(String(url)).not.toContain('AIzaTestKey123');
    expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('AIzaTestKey123');
  });

  it('maps 401 OpenAI error to friendly Turkish message without leaking key', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { message: 'Incorrect API key provided: sk-secret-key.' },
        }),
        { status: 401 },
      ),
    );

    const res = await testByokConnection({
      provider: 'openai',
      apiKey: 'sk-secret-key',
      model: 'gpt-4o-mini',
    });

    expect(res.ok).toBe(false);
    expect(res.message).toContain('HTTP 401');
    expect(res.message).not.toContain('sk-secret-key');
  });

  it('explains Gemini HTTP referrer restriction and detects wrong provider key', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: {
            message: 'Requests from referer <empty> are blocked.',
            details: [{ reason: 'API_KEY_HTTP_REFERRER_BLOCKED' }],
          },
        }),
        { status: 403 },
      ),
    );

    const refRes = await testByokConnection({
      provider: 'gemini',
      apiKey: 'AIzaTestKey123',
      model: 'gemini-2.5-flash',
    });
    expect(refRes.ok).toBe(false);
    expect(refRes.message).toContain('kısıtlaması');

    const mismatchRes = await testByokConnection({
      provider: 'gemini',
      apiKey: '"sk-proj-wrong"',
      model: 'gemini-2.5-flash',
    });
    expect(mismatchRes.ok).toBe(false);
    expect(mismatchRes.message).toContain('OpenAI formatında');
    expect(sanitizeApiKey('  "AIzaTest 123" \n')).toBe('AIzaTest123');
  });

  it('validates product audit findings and sanitizes invalid enums', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  findings: [
                    {
                      category: 'UNKNOWN_CAT',
                      severity: 'BAD',
                      name: 'Belirsiz kumaş oranı',
                      description: 'Kumaş yüzdesi belirtilmemiş.',
                      recommendation: 'Etiketteki oranı yazın.',
                      recommendedAction: 'COMPLETE_ATTRIBUTES',
                    },
                  ],
                  suggestedTitles: [{ angle: 'SEO', title: 'Pamuklu Erkek Çorap 3lü Siyah' }],
                  keywords: ['pamuklu çorap', '3lü çorap'],
                }),
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await runByokProductAudit(
      { provider: 'openai', apiKey: 'sk-test', model: 'gpt-4o-mini' },
      {
        marketplace: 'TRENDYOL',
        title: 'Erkek Çorap',
        description: 'Rahat çorap.',
        attributes: {},
        dimensions: {},
        technicalDetails: {},
        images: [],
        variants: [],
      },
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.findings).toHaveLength(1);
      expect(res.data.findings[0]!.category).toBe('H_DESCRIPTION_AMBIGUITY');
      expect(res.data.findings[0]!.severity).toBe('MEDIUM');
      expect(res.data.findings[0]!.requiresVerification).toBe(true);
      expect(res.data.suggestedTitles?.[0]?.title).toBe('Pamuklu Erkek Çorap 3lü Siyah');
    }
  });

  it('summarizes reviews into topics and FAQ paragraph', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      detectedTopics: ['Kalıp/Beden', 'Kumaş'],
                      faqParagraph: 'Sık Sorulan Sorular: Tam kalıp olup %100 pamuktur.',
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await runByokReviewFaq(
      { provider: 'gemini', apiKey: 'AIzaTest', model: 'gemini-2.5-flash' },
      ['Kalıbı nasıl?', 'Yüzde yüz pamuk mu?'],
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.detectedTopics).toContain('Kalıp/Beden');
      expect(res.data.faqParagraph).toContain('Sık Sorulan Sorular');
    }
  });

  it('automatically falls back to gemini-2.0-flash when gemini-2.5-flash returns HTTP 503', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { message: 'This model is currently experiencing high demand.' } }),
          { status: 503 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        headline: 'Rakibin görsel sayısı önde, SEO puanınız avantajlı.',
                        actions: ['En az 3 yeni yaşam tarzı görseli ekleyin.'],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const res = await runByokCompareAdvice(
      { provider: 'gemini', apiKey: 'AIzaTest', model: 'gemini-2.5-flash' },
      {
        title: 'Ürün A',
        qualityScore: 70,
        seoScore: 85,
        priceTry: 500,
        imageCount: 2,
        descLength: 200,
        findingCount: 2,
      },
      {
        title: 'Rakip B',
        qualityScore: 90,
        seoScore: 72,
        priceTry: 540,
        imageCount: 6,
        descLength: 600,
        findingCount: 0,
      },
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[1]![0])).toContain('gemini-2.0-flash');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.usedModel).toBe('gemini-2.0-flash');
      expect(res.data.actions).toHaveLength(1);
    }
  });

  it('sends product images as base64 inlineData to Gemini Vision and parses mismatch findings', async () => {
    const fakeJpg = new Uint8Array([255, 216, 255, 224, 0, 16]).buffer;
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(fakeJpg, { status: 200, headers: { 'content-type': 'image/jpeg' } }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        summary: 'Kutu üzerinde 420 ml yazıyor.',
                        findings: [
                          {
                            imageIndex: 1,
                            status: 'MISMATCH',
                            title: 'Kapasite çelişkisi',
                            detail: 'Başlık 500 ml, kutu etiketi 420 ml görünüyor.',
                          },
                        ],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200 },
        ),
      );

    const res = await runByokVisionImageAudit(
      { provider: 'gemini', apiKey: 'AIzaTest', model: 'gemini-2.5-flash' },
      { title: 'Paslanmaz Termos 500 ml', brand: 'NordicSteel', attributes: {} },
      ['https://cdn.example.com/termos-1.jpg'],
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.inspectedCount).toBe(1);
      expect(res.data.findings[0]?.status).toBe('MISMATCH');
      expect(res.data.findings[0]?.title).toBe('Kapasite çelişkisi');
    }
  });
});
