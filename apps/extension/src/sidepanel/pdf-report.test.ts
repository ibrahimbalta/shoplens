import { describe, expect, it } from 'vitest';
import { buildBrandedReportHtml } from './pdf-report';

describe('branded PDF report HTML builder', () => {
  it('escapes user text and renders agency name, Etsy tags, Amazon kit, and market stats', () => {
    const html = buildBrandedReportHtml({
      agencyName: 'Kuzey <E-Ticaret> Ajans',
      extracted: {
        pageUrl: 'https://www.etsy.com/listing/123/test',
        marketplace: 'ETSY',
        extractedAt: '2026-12-24T10:00:00Z',
        extractionWarnings: [],
        product: {
          marketplace: 'ETSY',
          title: 'Ceramic Mug <Script>Safe</Script>',
          description: 'Handmade mug',
          attributes: {},
          dimensions: {},
          technicalDetails: {},
          variants: [],
          images: [],
        },
      },
      pageExtras: null,
      qualityScore: 92,
      checkupScore: 88,
      checkupItems: [{ label: 'Başlık', detail: 'Uygun', status: 'ok' }],
      findings: [],
      seoPkg: null,
      etsyTags: ['ceramic mug', 'handmade gift'],
      amazonKit: {
        bullets: ['BULLET 1'],
        backendSearchTerms: 'stoneware coffee cup',
        backendBytes: 20,
      },
      imageAudits: [],
      marketSummary: { min: 20, avg: 30, max: 40, count: 4 },
      currencyLabel: '$',
    });

    expect(html).toContain('Kuzey &lt;E-Ticaret&gt; Ajans');
    expect(html).not.toContain('<Script>Safe</Script>');
    expect(html).toContain('ceramic mug');
    expect(html).toContain('stoneware coffee cup');
    expect(html).toContain('92/100');
    expect(html).toContain('id="shoplens-print-btn"');
    expect(html).not.toContain('onclick=');
  });
});
