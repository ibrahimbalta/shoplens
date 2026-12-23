import { describe, expect, it } from 'vitest';
import { ExtensionIngestSchema } from '@shoplens/shared';
import {
  extractTrendyolProductFromDocument,
  extractTrendyolStoreListingCards,
} from './trendyol-extractor';

function makeDoc(html: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(html, 'text/html');
}

describe('Trendyol DOM Extractor — Layout & Regression Suite', () => {
  it('extracts full product data from Trendyol Partner Panel edit form', () => {
    const doc = makeDoc(`
      <html><body>
        <input name="title" value="3'lü Pamuklu Erkek Çorap Seti Siyah" />
        <input name="brand" value="KalkanTekstil" />
        <input name="category" value="Giyim > Çorap" />
        <textarea name="description">Yüksek kaliteli pamuklu çorap. Paket içeriği 3 adet. Uzunluk 24 cm.</textarea>
        <div data-testid="attribute-row"><span>Materyal</span><span>%80 Pamuk</span></div>
        <div data-testid="attribute-row"><span>Uzunluk</span><span>24 cm</span></div>
        <table>
          <tr data-testid="variant-row">
            <td data-field="sku">CRP-BLK-40</td>
            <td data-field="color">Siyah</td>
            <td data-field="size">40-44</td>
            <td data-field="price">149,90</td>
            <td data-field="stock">30</td>
          </tr>
        </table>
        <div class="uploaded-image-preview">
          <img src="https://cdn.dsmcdn.com/ty1/product/corap-1.jpg" />
          <img src="https://cdn.dsmcdn.com/ty1/product/corap-2.jpg" />
        </div>
      </body></html>
    `);

    const result = extractTrendyolProductFromDocument(
      doc,
      'https://partner.trendyol.com/products/987654/edit',
    );
    const parsed = ExtensionIngestSchema.parse(result);

    expect(parsed.product.externalId).toBe('987654');
    expect(parsed.product.title).toContain("3'lü Pamuklu");
    expect(parsed.product.brand).toBe('KalkanTekstil');
    expect(parsed.product.dimensions['Uzunluk']).toBe('24 cm');
    expect(parsed.product.variants).toHaveLength(1);
    expect(parsed.product.variants[0]?.price).toBeCloseTo(149.9);
    expect(parsed.product.images).toHaveLength(2);
    expect(parsed.extractionWarnings).toHaveLength(0);
  });

  it('extracts data from Trendyol public product detail page layout', () => {
    const doc = makeDoc(`
      <html><body>
        <nav aria-label="breadcrumb"><a>Ev & Yaşam</a><a>Mutfak</a><a>Termos</a></nav>
        <a class="product-brand-name-with-link">NordicSteel</a>
        <h1 class="pr-new-br">Paslanmaz Çelik Termos 500 ml</h1>
        <ul class="detail-desc-list"><li>304 çelik gövde, 500 ml hacim, 22 cm boy.</li></ul>
        <li class="detail-attr-item"><span>Hacim</span><span>500 ml</span></li>
        <div class="selected-color-name">Siyah</div>
        <div class="sp-itm">500 ml</div>
        <div class="gallery-container">
          <img src="https://cdn.dsmcdn.com/termos-front.jpg" />
        </div>
      </body></html>
    `);

    const result = extractTrendyolProductFromDocument(
      doc,
      'https://www.trendyol.com/nordicsteel/termos-p-12345678',
    );

    expect(result.product.externalId).toBe('12345678');
    expect(result.product.brand).toBe('NordicSteel');
    expect(result.product.category).toBe('Ev & Yaşam > Mutfak > Termos');
    expect(result.product.dimensions['Hacim']).toBe('500 ml');
    expect(result.product.variants[0]).toEqual({ color: 'Siyah', size: '500 ml' });
    expect(result.product.images).toHaveLength(1);
  });

  it('falls back to JSON-LD when Trendyol CSS class names change', () => {
    const doc = makeDoc(`
      <html><head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "name": "Seramik Kupa 320 ml",
            "description": "El yapımı 320 ml seramik kupa, bulaşık makinesinde yıkanabilir.",
            "brand": { "@type": "Brand", "name": "AtölyeKupa" },
            "image": ["https://cdn.dsmcdn.com/kupa-1.jpg"]
          }
        </script>
      </head><body><div class="completely-new-dom-v99"></div></body></html>
    `);

    const result = extractTrendyolProductFromDocument(
      doc,
      'https://www.trendyol.com/atolye/kupa-p-5555',
    );

    expect(result.product.title).toBe('Seramik Kupa 320 ml');
    expect(result.product.brand).toBe('AtölyeKupa');
    expect(result.product.images[0]?.url).toBe('https://cdn.dsmcdn.com/kupa-1.jpg');
    expect(result.extractionWarnings).toHaveLength(0);
  });

  it('never crashes on broken/empty pages and returns clear Turkish warnings', () => {
    const doc = makeDoc('<html><body><div>Yükleniyor...</div></body></html>');
    const result = extractTrendyolProductFromDocument(doc, 'https://partner.trendyol.com/unknown');

    expect(result.product.title).toBe('Başlık Okunamadı');
    expect(result.extractionWarnings.length).toBeGreaterThanOrEqual(3);
    expect(result.extractionWarnings.some((w) => w.includes('Ürün başlığı'))).toBe(true);
  });

  it('extracts visible product cards from a Trendyol store page', () => {
    const doc = makeDoc(`
      <html><body>
        <div class="p-card-wrppr">
          <a href="/katia-and-bony/3lu-corap-p-1111">
            <span class="prdct-desc-cntnr-ttl">Katia &amp; Bony</span>
            <span class="prdct-desc-cntnr-name">3'lü Pamuklu Erkek Çorap Seti</span>
            <img src="https://cdn.dsmcdn.com/corap.jpg" />
          </a>
        </div>
        <div class="p-card-wrppr">
          <a href="/katia-and-bony/kisa-baslik-p-2222">
            <span class="prdct-desc-cntnr-name">Çorap</span>
          </a>
        </div>
        <div class="p-card-wrppr">
          <a href="/xenon-smart/kedi-oyuncagi-p-3333">
            <span class="new-brand-badge">Xenon Smart</span>
            <span class="prdct-desc-cntnr-name">İnteraktif Kedi Oyuncağı 3 Hız Modu</span>
            <span class="rating-score">4.3</span>
            <img src="https://cdn.dsmcdn.com/kedi.jpg" />
          </a>
        </div>
      </body></html>
    `);

    const cards = extractTrendyolStoreListingCards(doc);
    expect(cards).toHaveLength(3);
    expect(cards[0]?.brand).toBe('Katia & Bony');
    expect(cards[0]?.productUrl).toBe('https://www.trendyol.com/katia-and-bony/3lu-corap-p-1111');
    expect(cards[1]?.imageUrl).toBeUndefined();
    expect(cards[2]?.brand).toBe('Xenon Smart');
    expect(cards[2]?.rating).toBe(4.3);
  });
});
