import { describe, expect, it } from 'vitest';
import {
  detectMarketplaceFromUrl,
  extractPageExtrasFromDocument,
  extractProductFromDocument,
  extractStoreListingCardsFromDocument,
} from './marketplace-extractor';

function makeDoc(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('Multi-Marketplace DOM Extractor', () => {
  it('detects all marketplace types from URL including global Amazon and Etsy', () => {
    expect(detectMarketplaceFromUrl('https://www.trendyol.com/a/b-p-1')).toBe('TRENDYOL');
    expect(detectMarketplaceFromUrl('https://www.hepsiburada.com/urun-p-HBCV1')).toBe('HEPSIBURADA');
    expect(detectMarketplaceFromUrl('https://www.n11.com/urun/test-123')).toBe('N11');
    expect(detectMarketplaceFromUrl('https://www.amazon.com.tr/dp/B09ABC1234')).toBe('AMAZON_TR');
    expect(detectMarketplaceFromUrl('https://www.amazon.com/dp/B09ABC1234')).toBe('AMAZON_TR');
    expect(detectMarketplaceFromUrl('https://www.amazon.de/dp/B09ABC1234')).toBe('AMAZON_TR');
    expect(detectMarketplaceFromUrl('https://www.amazon.co.uk/gp/product/B09ABC1234')).toBe('AMAZON_TR');
    expect(detectMarketplaceFromUrl('https://www.etsy.com/listing/123456789/ceramic-mug')).toBe('ETSY');
    expect(detectMarketplaceFromUrl('https://www.benimmagazam.com/urun/kupa')).toBe('CUSTOM');
  });

  it('extracts product from Hepsiburada page', () => {
    const doc = makeDoc(`
      <html><body>
        <span class="brand-name"><a>NordicSteel</a></span>
        <h1 id="product-name">Paslanmaz Çelik Termos 500 ml</h1>
        <div id="productDescriptionContent">304 paslanmaz çelik gövde, 500 ml hacim, 22 cm yükseklik.</div>
        <table class="data-list"><tr><th>Hacim</th><td>500 ml</td></tr></table>
        <div class="product-image-gallery"><img src="https://productimages.hepsiburada.net/termos.jpg" /></div>
      </body></html>
    `);

    const res = extractProductFromDocument(doc, 'https://www.hepsiburada.com/termos-p-HBCV0001');
    expect(res.marketplace).toBe('HEPSIBURADA');
    expect(res.product.brand).toBe('NordicSteel');
    expect(res.product.dimensions['Hacim']).toBe('500 ml');
    expect(res.product.images).toHaveLength(1);
  });

  it('extracts product from N11 page', () => {
    const doc = makeDoc(`
      <html><body>
        <div class="unf-p-brand"><a>KalkanTekstil</a></div>
        <h1 class="proName">3'lü Pamuklu Erkek Çorap Seti</h1>
        <div id="unf-info">Paket içeriğinde 3 çift pamuklu çorap bulunur. Uzunluk 24 cm.</div>
        <div class="imgObj"><img src="https://n11scdn.akamaized.net/corap.jpg" /></div>
      </body></html>
    `);

    const res = extractProductFromDocument(doc, 'https://www.n11.com/urun/corap-seti-555');
    expect(res.marketplace).toBe('N11');
    expect(res.product.title).toContain("3'lü Pamuklu");
    expect(res.product.brand).toBe('KalkanTekstil');
    expect(res.product.images).toHaveLength(1);
  });

  it('extracts product from Amazon TR page', () => {
    const doc = makeDoc(`
      <html><body>
        <span id="productTitle">Hızlı Şarj USB-C Kablo 2 Metre</span>
        <a id="bylineInfo">Marka: VoltLine</a>
        <div id="feature-bullets">200 cm örgü kablo, 65W hızlı şarj destekli.</div>
        <table id="productDetails_techSpec_section_1"><tr><th>Uzunluk</th><td>200 cm</td></tr></table>
        <div id="imgTagWrapperId"><img data-old-hires="https://m.media-amazon.com/images/I/kablo.jpg" /></div>
      </body></html>
    `);

    const res = extractProductFromDocument(doc, 'https://www.amazon.com.tr/dp/B09XYZ1234');
    expect(res.marketplace).toBe('AMAZON_TR');
    expect(res.product.externalId).toBe('B09XYZ1234');
    expect(res.product.brand).toBe('VoltLine');
    expect(res.product.dimensions['Uzunluk']).toBe('200 cm');
    expect(res.product.images[0]?.url).toContain('media-amazon.com');
  });

  it('extracts product from custom Shopify/ikas/WooCommerce store via JSON-LD + OpenGraph', () => {
    const doc = makeDoc(`
      <html><head>
        <script type="application/ld+json">
          {
            "@type": "Product",
            "name": "Organik Pamuk Banyo Havlusu 70x140 cm",
            "description": "%100 organik pamuk, 70x140 cm ölçü, 40 derecede yıkanabilir.",
            "brand": "AnadoluHome",
            "image": "https://cdn.anadoluhome.com/havlu.jpg"
          }
        </script>
      </head><body></body></html>
    `);

    const res = extractProductFromDocument(doc, 'https://www.anadoluhome.com/urun/banyo-havlusu');
    expect(res.marketplace).toBe('CUSTOM');
    expect(res.product.title).toBe('Organik Pamuk Banyo Havlusu 70x140 cm');
    expect(res.product.brand).toBe('AnadoluHome');
    expect(res.product.images[0]?.url).toBe('https://cdn.anadoluhome.com/havlu.jpg');
  });

  it('extracts store cards from Hepsiburada listing page', () => {
    const doc = makeDoc(`
      <html><body>
        <li class="productListContent-1">
          <a href="/termos-p-HBC1">
            <span data-test-id="product-card-brand">NordicSteel</span>
            <h3 data-test-id="product-card-name">Vakumlu Çelik Termos 500 ml</h3>
            <img src="https://productimages.hepsiburada.net/t1.jpg" />
          </a>
        </li>
      </body></html>
    `);

    const cards = extractStoreListingCardsFromDocument(
      doc,
      'https://www.hepsiburada.com/magaza/nordicsteel',
    );
    expect(cards).toHaveLength(1);
    expect(cards[0]?.marketplace).toBe('HEPSIBURADA');
    expect(cards[0]?.productUrl).toBe('https://www.hepsiburada.com/termos-p-HBC1');
  });

  it('extracts Turkish price, image resolution audit, and visible customer reviews', () => {
    const doc = makeDoc(`
      <html><body>
        <span class="prc-dsc">2.699,90 TL</span>
        <div class="gallery-container">
          <img src="https://cdn.dsmcdn.com/hd.jpg" width="1200" height="1800" />
          <img src="https://cdn.dsmcdn.com/low.jpg" width="400" height="500" />
        </div>
        <div class="comment-text">Kalıbı biraz dar geldi, bir beden büyük alınmalı.</div>
        <div class="qna-item-question">Makinede 30 derecede yıkanır mı?</div>
      </body></html>
    `);

    const extras = extractPageExtrasFromDocument(doc, 'https://www.trendyol.com/a/b-p-999');
    expect(extras.priceTry).toBeCloseTo(2699.9);
    expect(extras.imageAudits).toHaveLength(2);
    expect(extras.imageAudits[0]?.status).toBe('HD');
    expect(extras.imageAudits[1]?.status).toBe('LOW_RES');
    expect(extras.reviewsAndQuestions).toHaveLength(2);
  });

  it('ignores N11 header/category menu thumbnails (140x140, 160x160) and picks real product images', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Koşu Ayakkabısı Siyah 42",
              "image": [
                "https://n11scdn.akamaized.net/a1/org/ayakkabi-1.jpg",
                "https://n11scdn.akamaized.net/a1/org/ayakkabi-2.jpg"
              ]
            }
          </script>
        </head>
        <body>
          <header>
            <img src="https://n11scdn.akamaized.net/a1/140_140/moda-menu.jpg" width="140" height="140" />
            <img src="https://n11scdn.akamaized.net/a1/160_160/telefon-menu.jpg" width="160" height="160" />
          </header>
          <nav class="catMenu">
            <img src="https://n11scdn.akamaized.net/a1/ev-lamba.jpg" width="160" height="160" />
          </nav>
          <main>
            <img src="https://n11scdn.akamaized.net/a1/org/ayakkabi-1.jpg" width="1000" height="1200" />
          </main>
        </body>
      </html>
    `);

    const product = extractProductFromDocument(doc, 'https://www.n11.com/urun/kosu-ayakkabisi-123');
    const extras = extractPageExtrasFromDocument(doc, 'https://www.n11.com/urun/kosu-ayakkabisi-123');

    expect(product.product.images.map((i) => i.url)).toEqual([
      'https://n11scdn.akamaized.net/a1/org/ayakkabi-1.jpg',
      'https://n11scdn.akamaized.net/a1/org/ayakkabi-2.jpg',
    ]);
    expect(extras.imageAudits).toHaveLength(2);
    expect(extras.imageAudits[0]?.url).toContain('ayakkabi-1.jpg');
    expect(extras.imageAudits[0]?.status).toBe('HD');
    expect(extras.imageAudits.some((i) => i.url.includes('menu'))).toBe(false);
    expect(extras.imageAudits.some((i) => i.url.includes('ev-lamba'))).toBe(false);
  });

  it('extracts reviews from JSON-LD and semantic N11/Hepsiburada sections even when classes change', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Deri Sneaker",
              "review": [
                { "reviewBody": "Numarası tam oldu, derisi çok yumuşak ve rahat." }
              ]
            }
          </script>
        </head>
        <body>
          <header><div class="comment-wrapper"><p>Ücretsiz kargo avantajıyla hemen alışveriş yapın!</p></div></header>
          <div id="product-comments-area">
            <div><p>Ayakkabıyı iki haftadır giyiyorum, tabanı kaymıyor ve kalıbı tam.</p></div>
            <span>Faydalı mı?</span>
          </div>
          <section>
            <h2>Müşteri Soruları</h2>
            <p>Su geçirmez özelliği var mı yağmurda kullanılabilir mi?</p>
          </section>
        </body>
      </html>
    `);

    const extras = extractPageExtrasFromDocument(doc, 'https://www.n11.com/urun/deri-sneaker-123');
    expect(extras.reviewsAndQuestions.some((r) => r.includes('Numarası tam oldu'))).toBe(true);
    expect(extras.reviewsAndQuestions.some((r) => r.includes('tabanı kaymıyor'))).toBe(true);
    expect(extras.reviewsAndQuestions.some((r) => r.includes('Su geçirmez özelliği'))).toBe(true);
    expect(extras.reviewsAndQuestions.some((r) => r.includes('Ücretsiz kargo avantajıyla'))).toBe(
      false,
    );
  });

  it('accurately parses Shopify ProductGroup, dl specs, OG price, stock, and rating', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <meta property="og:title" content="Deri El Çantası Siyah" />
          <meta property="product:price:amount" content="1499.90" />
          <meta property="product:price:currency" content="TRY" />
          <script src="https://cdn.shopify.com/s/files/1/theme.js"></script>
          <script type="application/ld+json">
            {
              "@type": "ProductGroup",
              "name": "Deri El Çantası Siyah",
              "description": "<p>El işçiliği hakiki deri.&nbsp;Ölçüler: 28x20x10 cm.</p>",
              "sku": "BAG-SHP-01",
              "brand": { "@type": "Brand", "name": "AtolyeDeri" },
              "aggregateRating": { "ratingValue": "4.7", "reviewCount": 32 },
              "additionalProperty": [
                { "name": "Materyal", "value": "Hakiki Deri" }
              ],
              "hasVariant": [
                {
                  "offers": {
                    "price": "1499.90",
                    "priceCurrency": "TRY",
                    "availability": "https://schema.org/InStock"
                  }
                }
              ]
            }
          </script>
        </head>
        <body>
          <del class="price">2.199,00 TL</del>
          <p class="installment">3x 499 TL taksit</p>
          <dl><dt>Genişlik</dt><dd>28 cm</dd></dl>
          <p>Ücretsiz kargo ve 14 gün koşulsuz iade.</p>
        </body>
      </html>
    `);

    const prod = extractProductFromDocument(doc, 'https://atolyederi.com/products/deri-el-cantasi');
    const extras = extractPageExtrasFromDocument(
      doc,
      'https://atolyederi.com/products/deri-el-cantasi',
    );

    expect(prod.product.title).toBe('Deri El Çantası Siyah');
    expect(prod.product.brand).toBe('AtolyeDeri');
    expect(prod.product.description).not.toContain('<p>');
    expect(prod.product.attributes['Materyal']).toBe('Hakiki Deri');
    expect(prod.product.dimensions['Genişlik']).toBe('28 cm');

    expect(extras.platformLabel).toBe('Shopify');
    expect(extras.priceTry).toBeCloseTo(1499.9);
    expect(extras.sku).toBe('BAG-SHP-01');
    expect(extras.inStock).toBe(true);
    expect(extras.rating).toBeCloseTo(4.7);
    expect(extras.reviewCount).toBe(32);
    expect(extras.hasReturnPolicy).toBe(true);
    expect(extras.hasShippingInfo).toBe(true);
    expect(extras.dataSources).toContain('JSON-LD');
  });

  it('ignores crossed-out old price and detects WooCommerce & Ticimax accurately', () => {
    const wooDoc = makeDoc(`
      <html>
        <head><meta name="generator" content="WooCommerce 9.0" /></head>
        <body class="woocommerce">
          <h1 class="product_title">Ahşap Kahve Değirmeni</h1>
          <div class="price">
            <del><span class="woocommerce-Price-amount">1.200,00 TL</span></del>
            <ins><span class="woocommerce-Price-amount">899,50 TL</span></ins>
          </div>
          <table class="woocommerce-product-attributes">
            <tr><th>Malzeme</th><td>Paslanmaz Çelik</td></tr>
          </table>
        </body>
      </html>
    `);
    const wooExtras = extractPageExtrasFromDocument(wooDoc, 'https://kahvecim.com/urun/degirmen');
    const wooProd = extractProductFromDocument(wooDoc, 'https://kahvecim.com/urun/degirmen');
    expect(wooExtras.platformLabel).toBe('WooCommerce');
    expect(wooExtras.priceTry).toBeCloseTo(899.5);
    expect(wooProd.product.attributes['Malzeme']).toBe('Paslanmaz Çelik');

    const ticimaxDoc = makeDoc(`
      <html>
        <head><script src="https://static.ticimax.cloud/scripts/ticimax.js"></script></head>
        <body>
          <div class="ProductName"><h1>Pamuklu Nevresim Takımı Çift Kişilik</h1></div>
          <span class="spanFiyat">1.650,00 TL</span>
          <div id="divTabOzellikler">Çift kişilik nevresim 200x220 cm, %100 pamuk saten.</div>
        </body>
      </html>
    `);
    const ticiExtras = extractPageExtrasFromDocument(
      ticimaxDoc,
      'https://evtekstili.com/pamuklu-nevresim',
    );
    expect(ticiExtras.platformLabel).toBe('Ticimax');
    expect(ticiExtras.priceTry).toBeCloseTo(1650);
  });

  it('finds all product gallery photos on DeFacto-style OpenGraph-only custom stores using srcset and SKU prefix', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <meta property="og:title" content="Relax Fit Erkek Mont" />
          <meta property="og:image" content="https://dfcdn.defacto.com.tr/7/D1234AX_24AU_BK27_01_01.jpg" />
          <meta property="product:price:amount" content="1799.99" />
        </head>
        <body>
          <h1>Relax Fit Erkek Mont</h1>
          <div class="custom-unknown-gallery-v4">
            <img src="//dfcdn.defacto.com.tr/7/D1234AX_24AU_BK27_01_01.jpg" width="900" height="1200" />
            <img data-srcset="//dfcdn.defacto.com.tr/7/D1234AX_24AU_BK27_02_01.jpg 900w, //dfcdn.defacto.com.tr/6/D1234AX_24AU_BK27_02_01.jpg 400w" />
            <img data-src="//dfcdn.defacto.com.tr/7/D1234AX_24AU_BK27_03_01.jpg" />
            <img data-src="//dfcdn.defacto.com.tr/7/D1234AX_24AU_BK27_04_01.jpg" />
          </div>
          <div class="similar-products">
            <img src="//dfcdn.defacto.com.tr/7/Z9999AX_24AU_NV01_01_01.jpg" width="900" height="1200" />
          </div>
        </body>
      </html>
    `);

    const prod = extractProductFromDocument(doc, 'https://www.defacto.com.tr/relax-fit-mont-1234');
    const extras = extractPageExtrasFromDocument(
      doc,
      'https://www.defacto.com.tr/relax-fit-mont-1234',
    );

    expect(prod.product.images).toHaveLength(4);
    expect(extras.imageAudits).toHaveLength(4);
    expect(extras.imageAudits.some((i) => i.url.includes('Z9999AX'))).toBe(false);
    expect(extras.imageAudits[0]?.status).toBe('HD');
    expect(extras.priceTry).toBeCloseTo(1799.99);
  });

  it('extracts other sellers, similar products, and store-card prices sorted accurately', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "Oksijenli Leke Çıkarıcı 800 gr",
              "offers": [
                { "price": "640", "seller": { "name": "Resmi Mağaza" }, "url": "https://www.trendyol.com/m1" },
                { "price": "595", "seller": { "name": "Hızlı Market" }, "url": "https://www.trendyol.com/m2" }
              ]
            }
          </script>
        </head>
        <body>
          <h1>Oksijenli Leke Çıkarıcı 800 gr</h1>
          <section class="similar-products">
            <div class="p-card-wrppr">
              <a href="/urun-a">
                <span class="prdct-desc-cntnr-ttl">TemizEv</span>
                <span class="prdct-desc-cntnr-name">Toz Beyazlatıcı 1 kg</span>
                <span class="prc-box-dscntd">420,00 TL</span>
              </a>
            </div>
            <div class="p-card-wrppr">
              <a href="/urun-b">
                <span class="prdct-desc-cntnr-ttl">ParlakPro</span>
                <span class="prdct-desc-cntnr-name">Çok Amaçlı Leke Sökücü 750 gr</span>
                <span class="prc-box-dscntd">710,50 TL</span>
              </a>
            </div>
          </section>
        </body>
      </html>
    `);

    const extras = extractPageExtrasFromDocument(
      doc,
      'https://www.trendyol.com/my-rabbit/leke-cikarici-p-111',
    );
    expect(extras.otherSellers).toHaveLength(2);
    expect(extras.otherSellers[0]?.sellerName).toBe('Hızlı Market');
    expect(extras.otherSellers[0]?.priceTry).toBe(595);
    expect(extras.similarProducts).toHaveLength(2);
    expect(extras.similarProducts[0]?.brand).toBe('TemizEv');
    expect(extras.similarProducts[0]?.priceTry).toBe(420);
    expect(extras.similarProducts[1]?.priceTry).toBeCloseTo(710.5);

    const cards = extractStoreListingCardsFromDocument(
      doc,
      'https://www.trendyol.com/sr?q=leke+cikarici',
    );
    expect(cards.map((c) => c.priceTry)).toEqual([420, 710.5]);
  });

  it('extracts global Amazon US product with comma-thousand USD price, dynamic images, deduped thumbnails, stock, rating, and English trust signals', () => {
    const doc = makeDoc(`
      <html><body>
        <span id="productTitle">Portable Power Station 1024Wh LiFePO4</span>
        <a id="bylineInfo">Visit the Anker Store</a>
        <div id="feature-bullets">1024Wh solar generator, fast AC recharge in 58 minutes, 1800W output.</div>
        <div id="corePriceDisplay_desktop_feature_div">
          <span class="a-price"><span class="a-offscreen">$1,299.99</span></span>
        </div>
        <div id="availability"><span>In Stock</span></div>
        <span id="acrPopover" title="4.8 out of 5 stars"><span class="a-icon-alt">4.8 out of 5 stars</span></span>
        <span id="acrCustomerReviewText">1,245 ratings</span>
        <p>FREE delivery tomorrow. Free returns within 30 days.</p>
        <div id="imgTagWrapperId">
          <img
            id="landingImage"
            data-a-dynamic-image='{"https://m.media-amazon.com/images/I/71POWER._SL500_.jpg":[500,500],"https://m.media-amazon.com/images/I/71POWER._SL1500_.jpg":[1500,1500]}'
          />
        </div>
        <div id="altImages">
          <ul>
            <li class="imageThumbnail"><img src="https://m.media-amazon.com/images/I/71POWER._AC_US40_.jpg" width="40" height="40" /></li>
            <li class="imageThumbnail"><img src="https://m.media-amazon.com/images/I/81SIDE._AC_US40_.jpg" width="40" height="40" /></li>
            <li class="imageThumbnail"><img src="https://m.media-amazon.com/images/G/01/play-icon-overlay.png" width="40" height="40" /></li>
          </ul>
        </div>
        <div data-hook="review-body"><span>Charged my fridge and laptop during a storm with zero issues.</span></div>
        <div data-hook="review-body"><span>Helpful</span></div>
      </body></html>
    `);

    const url = 'https://www.amazon.com/dp/B0CL123456';
    const prod = extractProductFromDocument(doc, url);
    const extras = extractPageExtrasFromDocument(doc, url);

    expect(prod.marketplace).toBe('AMAZON_TR');
    expect(prod.product.externalId).toBe('B0CL123456');
    expect(prod.product.brand).toBe('Anker');
    expect(prod.product.images.map((i) => i.url)).toEqual([
      'https://m.media-amazon.com/images/I/71POWER._SL1500_.jpg',
      'https://m.media-amazon.com/images/I/81SIDE._SL1500_.jpg',
    ]);

    expect(extras.platformLabel).toBe('Amazon US');
    expect(extras.priceTry).toBeCloseTo(1299.99);
    expect(extras.currency).toBe('USD');
    expect(extras.inStock).toBe(true);
    expect(extras.rating).toBeCloseTo(4.8);
    expect(extras.reviewCount).toBe(1245);
    expect(extras.hasShippingInfo).toBe(true);
    expect(extras.hasReturnPolicy).toBe(true);
    expect(extras.imageAudits).toHaveLength(2);
    expect(extras.reviewsAndQuestions).toEqual([
      'Charged my fridge and laptop during a storm with zero issues.',
    ]);
  });

  it('extracts Etsy listing, upgraded deduped images, shop name, highlights, USD price, reviews, and search cards', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <meta property="og:site_name" content="Etsy" />
        </head>
        <body>
          <div data-buy-box-region="title">
            <a href="/shop/AnadoluCeramics">AnadoluCeramics</a>
          </div>
          <h1 data-buy-box-listing-title="true">Handmade Ceramic Coffee Mug 300 ml</h1>
          <div data-buy-box-region="price">
            <p class="wt-text-title-larger"><span class="currency-value">$34.50</span></p>
          </div>
          <ul data-product-details-highlights="true">
            <li>Materials: Stoneware Clay</li>
            <li>Capacity: 300 ml</li>
          </ul>
          <p data-product-details-description-text-content="true">
            Wheel-thrown stoneware mug crafted in small batches. Dishwasher safe and microwave friendly.
          </p>
          <p>Free shipping. Returns &amp; exchanges accepted within 14 days. Only 3 left in stock.</p>
          <div data-component="listing-page-image-carousel">
            <img data-src-zoom-image="https://i.etsystatic.com/111/r/il/aaa/il_fullxfull.9991_abcd.jpg" />
            <img src="https://i.etsystatic.com/111/r/il/aaa/il_794xN.9991_abcd.jpg" />
            <img src="https://i.etsystatic.com/111/r/il/bbb/il_570xN.9992_efgh.jpg" />
          </div>
          <div data-review-region="1">
            <p>Gorgeous glaze and sturdy handle, arrived safely wrapped.</p>
          </div>
          <div class="v2-listing-card" data-listing-id="222">
            <a href="/listing/222/espresso-cup">
              <h3 class="v2-listing-card__title">Minimalist Espresso Cup</h3>
              <p class="price">$29</p>
            </a>
          </div>
        </body>
      </html>
    `);

    const url = 'https://www.etsy.com/listing/123456789/handmade-ceramic-coffee-mug';
    const prod = extractProductFromDocument(doc, url);
    const extras = extractPageExtrasFromDocument(doc, url);
    const cards = extractStoreListingCardsFromDocument(doc, 'https://www.etsy.com/search?q=mug');

    expect(prod.marketplace).toBe('ETSY');
    expect(prod.product.externalId).toBe('123456789');
    expect(prod.product.brand).toBe('AnadoluCeramics');
    expect(prod.product.attributes['Materials']).toBe('Stoneware Clay');
    expect(prod.product.dimensions['Capacity']).toBe('300 ml');
    expect(prod.product.images.map((i) => i.url)).toEqual([
      'https://i.etsystatic.com/111/r/il/aaa/il_fullxfull.9991_abcd.jpg',
      'https://i.etsystatic.com/111/r/il/bbb/il_1588xN.9992_efgh.jpg',
    ]);

    expect(extras.platformLabel).toBe('Etsy');
    expect(extras.priceTry).toBeCloseTo(34.5);
    expect(extras.currency).toBe('USD');
    expect(extras.sku).toBe('123456789');
    expect(extras.inStock).toBe(true);
    expect(extras.hasShippingInfo).toBe(true);
    expect(extras.hasReturnPolicy).toBe(true);
    expect(extras.imageAudits).toHaveLength(2);
    expect(extras.reviewsAndQuestions).toContain(
      'Gorgeous glaze and sturdy handle, arrived safely wrapped.',
    );

    expect(cards.some((c) => c.title === 'Minimalist Espresso Cup' && c.priceTry === 29)).toBe(true);
  });

  it('marks upgraded Etsy il_1588xN / Amazon _SL1500_ URLs as HD even when DOM thumbnails are small, and picks longest Etsy description with parsed specs', () => {
    const doc = makeDoc(`
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@type": "Product",
              "name": "FLOWERS Handcrafted Candle",
              "description": "Hand-poured botanical soy wax candle crafted with dried flowers.\\nMaterials: Natural soy wax, cotton wick\\nBurn time: 40 hours\\nWeight: 220 g\\nScent: Lavender & Vanilla"
            }
          </script>
        </head>
        <body>
          <h1 data-buy-box-listing-title="true">FLOWERS Handcrafted Candle</h1>
          <div class="wt-content-toggle__body"><p>Short 64 char teaser text shown before expanding full description.</p></div>
          <div data-component="listing-page-image-carousel">
            <img src="https://i.etsystatic.com/555/r/il/aaa/il_570xN.1111_xxxx.jpg" width="570" height="570" />
            <img src="https://i.etsystatic.com/555/r/il/bbb/il_794xN.2222_yyyy.jpg" width="340" height="270" />
          </div>
        </body>
      </html>
    `);

    const url = 'https://www.etsy.com/listing/987654321/flowers-handcrafted-candle';
    const prod = extractProductFromDocument(doc, url);
    const extras = extractPageExtrasFromDocument(doc, url);

    expect(prod.product.description.length).toBeGreaterThan(100);
    expect(prod.product.attributes['Materials']).toContain('Natural soy wax');
    expect(prod.product.attributes['Burn time']).toBe('40 hours');
    expect(prod.product.dimensions['Weight']).toBe('220 g');
    expect(extras.imageAudits).toHaveLength(2);
    expect(extras.imageAudits.every((i) => i.status === 'HD')).toBe(true);
    expect(extras.imageAudits.some((i) => i.status === 'LOW_RES')).toBe(false);
  });

  it('extracts Hepsiburada /magaza/ storefront cards via product-link fallback when CSS classes change', () => {
    const doc = makeDoc(`
      <html><body>
        <main>
          <div class="hashed-grid-xyz">
            <div class="hashed-tile-abc">
              <a href="/steep-motor-temizleyici-500ml-p-HBCV000999" title="STEEP Motor Temizleyici 500 ml">
                <img src="https://productimages.hepsiburada.net/steep1.jpg" alt="STEEP Motor Temizleyici 500 ml" />
              </a>
              <span class="hashed-price">349,90 TL</span>
            </div>
            <div class="hashed-tile-def">
              <a href="/steep-jant-temizleyici-set-p-HBCV000888">
                <img src="https://productimages.hepsiburada.net/steep2.jpg" alt="STEEP Jant Temizleyici Set 750 ml" />
              </a>
              <span class="hashed-price">499,00 TL</span>
            </div>
          </div>
        </main>
      </body></html>
    `);

    const cards = extractStoreListingCardsFromDocument(
      doc,
      'https://www.hepsiburada.com/magaza/parcasepette-shop',
    );
    expect(cards).toHaveLength(2);
    expect(cards[0]?.title).toBe('STEEP Motor Temizleyici 500 ml');
    expect(cards[0]?.priceTry).toBeCloseTo(349.9);
    expect(cards[1]?.title).toBe('STEEP Jant Temizleyici Set 750 ml');
    expect(cards[1]?.priceTry).toBe(499);
  });
});
