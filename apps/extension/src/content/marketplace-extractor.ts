import type { ExtensionIngestInput, MarketplaceType, ProductInput } from '@shoplens/shared';

export interface StoreCardSummary {
  title: string;
  brand?: string;
  priceTry?: number;
  rating?: number;
  productUrl?: string;
  imageUrl?: string;
  marketplace: MarketplaceType;
}

export interface OtherSellerOffer {
  sellerName: string;
  priceTry: number;
  rating?: number;
  url?: string;
}

export interface SimilarProductOffer {
  title: string;
  brand?: string;
  priceTry: number;
  url?: string;
}

export interface ImageResolutionAudit {
  url: string;
  width: number;
  height: number;
  status: 'HD' | 'LOW_RES' | 'UNKNOWN';
  note: string;
}

export interface PageExtrasPayload {
  pageUrl: string;
  platformLabel: string;
  dataSources: string[];
  priceTry: number | null;
  currency: string;
  sku?: string;
  inStock?: boolean;
  rating?: number;
  reviewCount?: number;
  hasReturnPolicy: boolean;
  hasShippingInfo: boolean;
  otherSellers: OtherSellerOffer[];
  similarProducts: SimilarProductOffer[];
  imageAudits: ImageResolutionAudit[];
  reviewsAndQuestions: string[];
}

const DIMENSION_KEY_REGEX =
  /(en|boy|yükseklik|derinlik|genişlik|ağırlık|hacim|kapasite|uzunluk|çap|ebat|ölçü|width|height|depth|length|weight|volume|capacity|diameter|size|dimension|\bcm\b|\bmm\b|\bkg\b|\bgr\b|\bg\b|\bml\b|\blt\b|\boz\b|\blb\b|\blbs\b|\binch(?:es)?\b|\bft\b)/i;

const AMAZON_HOST_REGEX =
  /(^|\.)amazon\.(com\.tr|com|de|co\.uk|fr|it|es|ca|nl|se|pl|com\.au|co\.jp|ae|sa|com\.be)$/i;

const ETSY_HOST_REGEX = /(^|\.)etsy\.com$/i;

function getAmazonPlatformLabel(host: string): string {
  if (host.endsWith('amazon.com.tr')) return 'Amazon TR';
  if (host.endsWith('amazon.co.uk')) return 'Amazon UK';
  if (host.endsWith('amazon.de')) return 'Amazon DE';
  if (host.endsWith('amazon.fr')) return 'Amazon FR';
  if (host.endsWith('amazon.it')) return 'Amazon IT';
  if (host.endsWith('amazon.es')) return 'Amazon ES';
  if (host.endsWith('amazon.ca')) return 'Amazon CA';
  if (host.endsWith('amazon.nl')) return 'Amazon NL';
  if (host.endsWith('amazon.com.au')) return 'Amazon AU';
  if (host.endsWith('amazon.co.jp')) return 'Amazon JP';
  if (host.endsWith('amazon.com')) return 'Amazon US';
  return 'Amazon';
}

function getDefaultCurrencyForHost(pageUrl: string): string {
  try {
    const host = new URL(pageUrl).hostname.toLowerCase();
    if (host.endsWith('amazon.com.tr')) return 'TRY';
    if (host.endsWith('amazon.co.uk')) return 'GBP';
    if (host.endsWith('amazon.ca')) return 'CAD';
    if (host.endsWith('amazon.com.au')) return 'AUD';
    if (host.endsWith('amazon.co.jp')) return 'JPY';
    if (/amazon\.(de|fr|it|es|nl|com\.be)$/i.test(host)) return 'EUR';
    if (host.endsWith('amazon.com')) return 'USD';
    if (ETSY_HOST_REGEX.test(host)) return 'USD';
  } catch {
    // Ignore
  }
  return 'TRY';
}

function detectCurrencyFromText(raw: string): string | null {
  if (!raw) return null;
  if (/(₺|\btl\b|\btry\b)/i.test(raw)) return 'TRY';
  if (/(\bca\$|\bcad\b)/i.test(raw)) return 'CAD';
  if (/(\bau\$|\baud\b)/i.test(raw)) return 'AUD';
  if (/(€|\beur\b)/i.test(raw)) return 'EUR';
  if (/(£|\bgbp\b)/i.test(raw)) return 'GBP';
  if (/(¥|\bjpy\b)/i.test(raw)) return 'JPY';
  if (/(\$|\busd\b)/i.test(raw)) return 'USD';
  return null;
}

export function detectMarketplaceFromUrl(rawUrl: string): MarketplaceType {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.endsWith('trendyol.com')) return 'TRENDYOL';
    if (host.endsWith('hepsiburada.com')) return 'HEPSIBURADA';
    if (host.endsWith('n11.com')) return 'N11';
    if (AMAZON_HOST_REGEX.test(host)) return 'AMAZON_TR';
    if (ETSY_HOST_REGEX.test(host)) return 'ETSY';
    return 'CUSTOM';
  } catch {
    return 'CUSTOM';
  }
}

export const MARKETPLACE_DISPLAY_LABELS: Record<MarketplaceType, string> = {
  TRENDYOL: 'Trendyol',
  HEPSIBURADA: 'Hepsiburada',
  N11: 'N11',
  AMAZON_TR: 'Amazon',
  ETSY: 'Etsy',
  CUSTOM: 'Özel Mağaza',
};

interface MarketplaceSelectorProfile {
  title: string[];
  description: string[];
  brand: string[];
  breadcrumb: string[];
  attributeRows: string[];
  images: string[];
  storeCards: string[];
  cardTitle: string[];
  cardBrand: string[];
}

const PROFILES: Record<MarketplaceType, MarketplaceSelectorProfile> = {
  TRENDYOL: {
    title: [
      'input[name="title"]',
      'input[name="productName"]',
      '[data-testid="product-title-input"]',
      'h1.pr-new-br',
      'h1[data-testid="product-title"]',
      'h1',
    ],
    description: [
      'textarea[name="description"]',
      '[data-testid="product-description-input"]',
      '[data-testid="product-description"]',
      '.detail-desc-list',
      '.product-description',
      '#product-description',
    ],
    brand: [
      'input[name="brand"]',
      '[data-testid="brand-input"]',
      '.product-brand-name-with-link',
      '.product-brand-name-without-link',
      'h1.pr-new-br a',
      'h1.pr-new-br span:first-child',
      'a[data-testid="brand-link"]',
      '[class*="brand-name"]',
    ],
    breadcrumb: [
      '.product-detail-breadcrumb a',
      '[data-testid="breadcrumb"] a',
      'nav[aria-label="breadcrumb"] a',
    ],
    attributeRows: [
      '[data-testid="attribute-row"]',
      '.detail-attr-item',
      '.product-attribute-row',
      'table.attributes-table tr',
    ],
    images: [
      '[data-testid="product-image"] img',
      '.product-slide img',
      '.gallery-container img',
      '.uploaded-image-preview img',
      'img[data-product-image]',
    ],
    storeCards: ['.p-card-wrppr', '[data-testid="product-card"]', '.product-card'],
    cardTitle: [
      '.prdct-desc-cntnr-name',
      '.product-desc-sub-text',
      '[data-testid="product-name"]',
      '.product-name',
    ],
    cardBrand: [
      '.prdct-desc-cntnr-ttl',
      '.prdct-desc-cntnr-ttl-w',
      '.product-brand',
      '[data-testid="product-brand"]',
      '[class*="brand"]',
    ],
  },
  HEPSIBURADA: {
    title: [
      'input[name="productName"]',
      'h1#product-name',
      'h1[data-test-id="title"]',
      'h1.product-name',
      'h1',
    ],
    description: [
      'textarea[name="description"]',
      '#productDescriptionContent',
      '[data-test-id="product-description"]',
      '.product-description-content',
    ],
    brand: [
      'input[name="brand"]',
      '[data-test-id="brand-name"]',
      'span.brand-name a',
      'a.brand-name',
    ],
    breadcrumb: ['.breadcrumbs a', 'nav[aria-label="breadcrumb"] a', '.breadcrumb a'],
    attributeRows: ['.data-list tr', '#productTechSpecContainer tr', '.spec-item'],
    images: [
      '.product-image-gallery img',
      '[data-test-id="product-image"] img',
      'picture img[src*="hepsiburada"]',
      'img.product-image',
    ],
    storeCards: [
      'li[class*="productListContent"]',
      '[data-test-id="product-card-item"]',
      '[data-test-id="product-card"]',
      '[data-test-id*="product-card"]',
      '[class*="productCard" i]',
      '[class*="product-card" i]',
      'article[class*="product" i]',
      '.moria-ProductCard',
    ],
    cardTitle: [
      '[data-test-id="product-card-name"]',
      '[data-test-id="title"]',
      'h3',
      'h2',
      'a[title]',
    ],
    cardBrand: ['[data-test-id="product-card-brand"]', '[class*="brand" i]'],
  },
  N11: {
    title: ['input[name="title"]', 'h1.proName', '.proNameHolder h1', 'h1'],
    description: [
      'textarea[name="description"]',
      '#unf-info',
      '.unf-p-detail',
      '.details-content',
      '.product-description',
    ],
    brand: ['input[name="brand"]', '.unf-p-brand a', '.brandName', '[itemprop="brand"]'],
    breadcrumb: ['#breadCrumb a', '.breadcrumb a', 'nav[aria-label="breadcrumb"] a'],
    attributeRows: [
      '.unf-prop-list-item',
      '.unf-prop-context .unf-prop-list li',
      '.feaItem',
      'table.product-features tr',
    ],
    images: [
      '.imgObj img',
      '.unf-p-img img',
      '.unf-p-img-slider img',
      '.unf-p-summary-img img',
      '[class*="proImg"] img',
      '.img-gallery img',
      '.product-gallery img',
    ],
    storeCards: ['li.column', '.pro'],
    cardTitle: ['h3.productName', '.productName'],
    cardBrand: ['.brand'],
  },
  AMAZON_TR: {
    title: ['#productTitle', '#title', 'input[name="item_name"]', 'h1'],
    description: [
      '#feature-bullets',
      '#productDescription',
      '#aplus_feature_div',
      '#aplus',
      '#bookDescription_feature_div',
      'textarea[name="product_description"]',
    ],
    brand: [
      '#bylineInfo',
      'tr.po-brand td.a-span9',
      '.po-brand .po-break-word',
      '[data-testid="brand"]',
      '#brand',
    ],
    breadcrumb: ['#wayfinding-breadcrumbs_feature_div a', '.a-breadcrumb a'],
    attributeRows: [
      '#productOverview_feature_div tr',
      '#productDetails_techSpec_section_1 tr',
      '#productDetails_detailBullets_sections1 tr',
      '#productDetails_feature_div tr',
      'table.a-normal tr',
      '#detailBullets_feature_div li',
    ],
    images: [
      '#imgTagWrapperId img',
      '#landingImage',
      '#main-image-container img',
      '#altImages li.imageThumbnail img',
      'img[data-old-hires]',
      'img[data-a-dynamic-image]',
    ],
    storeCards: [
      '.s-result-item[data-asin]:not([data-asin=""])',
      '[data-component-type="s-search-result"]',
    ],
    cardTitle: ['h2 span', 'h2 a span', '.a-size-base-plus', '.a-size-medium'],
    cardBrand: ['.s-line-clamp-1 span', 'h5 .a-size-base-plus'],
  },
  ETSY: {
    title: [
      'h1[data-buy-box-listing-title]',
      '#listing-page-cart h1',
      'h1.wt-text-body-01',
      'h1',
    ],
    description: [
      '[data-product-details-description-text-content]',
      '#wt-content-toggle-product-details-read-more',
      '[data-id="description-text"]',
      '#description-text',
      '.wt-content-toggle__body p',
    ],
    brand: [
      '[data-appears-component-name="shop_owner_info"] a[href*="/shop/"]',
      'a[href*="/shop/"][class*="wt-text-link"]',
      '.wt-display-inline-flex-xs a[href*="/shop/"]',
      '[data-buy-box-region="title"] a[href*="/shop/"]',
      'a[href*="/shop/"]',
    ],
    breadcrumb: [
      '[data-breadcrumb-list] a',
      '.wt-action-group a[href*="/c/"]',
      'nav[aria-label*="Breadcrumb" i] a',
    ],
    attributeRows: [
      '[data-product-details-highlights] li',
      '#product-details-content-toggle ul li',
      '.listing-page-attributes-table tr',
      '.wt-content-toggle__body ul li',
    ],
    images: [
      '[data-component="listing-page-image-carousel"] img',
      'ul[data-carousel-pane-list] img',
      '[data-carousel-pane] img',
      'img[data-src-zoom-image]',
      'img[src*="etsystatic.com/il_"]',
    ],
    storeCards: [
      '.v2-listing-card',
      '[data-listing-id]',
      '.wt-grid__item-xs-6',
      '[data-appears-component-name="search_results_list"] li',
    ],
    cardTitle: ['h3.v2-listing-card__title', '.v2-listing-card__title', 'h3', 'h2'],
    cardBrand: [
      '.v2-listing-card__shop p',
      '[data-appears-component-name="shop_name"]',
      '.wt-text-caption',
    ],
  },
  CUSTOM: {
    title: [
      'input[name="title"]',
      'input[name="productName"]',
      '[itemprop="name"]',
      '.ProductName h1',
      '#productName',
      '.product__title h1',
      '.product__title',
      'h1.product-title',
      'h1.product_title',
      '[data-testid="product-name"]',
      'h1',
    ],
    description: [
      'textarea[name="description"]',
      '[itemprop="description"]',
      '#divTabOzellikler',
      '#productDetailTab',
      '.product-detail-tab',
      '.product__description',
      '#tab-description',
      '.product-description',
      '.woocommerce-product-details__short-description',
      '#description',
      '.product-detail-description',
      '.product-info-description',
    ],
    brand: [
      '[itemprop="brand"]',
      '.ProductBrand a',
      '.product-brand',
      '.product-vendor',
      '.vendor',
      'meta[property="product:brand"]',
    ],
    breadcrumb: [
      'nav[aria-label="breadcrumb"] a',
      '.breadcrumb a',
      '.breadcrumbs a',
      '.Navigation a',
      '.woocommerce-breadcrumb a',
    ],
    attributeRows: [
      '.product-attributes tr',
      '.woocommerce-product-attributes tr',
      '.technical-specs tr',
      '.teknik-ozellikler tr',
      '.ProductDetails tr',
      '.spec-row',
      '.product-feature-row',
      '.product-properties li',
      '.urun-ozellikleri tr',
      '.urun-ozellikleri li',
    ],
    images: [
      '.product-gallery img',
      '.woocommerce-product-gallery img',
      '.ProductImage img',
      '.product__media img',
      '.product-media img',
      '[class*="product-image" i] img',
      '[class*="product-photo" i] img',
      '[class*="product-detail" i] [class*="gallery" i] img',
      '[class*="product-detail" i] [class*="slider" i] img',
      '[class*="product-detail" i] [class*="carousel" i] img',
      '[class*="gallery" i] img',
      '.swiper-slide img',
      '.product-slider img',
      '[data-testid*="product-image" i] img',
      '[itemprop="image"]',
      'main img',
      'article img',
    ],
    storeCards: [
      '.productItem',
      '.product-card',
      '.product-item',
      '.grid-product',
      'li.product',
      '[data-product-id]',
    ],
    cardTitle: ['.productName', '.product-title', '.product-name', 'h2', 'h3'],
    cardBrand: ['.productBrand', '.product-brand', '.vendor'],
  },
};

function readFirstValue(doc: Document, selectors: string[]): string {
  for (const sel of selectors) {
    try {
      const el = doc.querySelector(sel);
      if (!el) continue;
      if (el instanceof HTMLMetaElement) {
        const content = el.content?.trim();
        if (content) return content;
      }
      if (
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement
      ) {
        const val = el.value?.trim();
        if (val) return val;
      }
      const text = el.textContent?.replace(/\s+/g, ' ').trim();
      if (text) return text;
    } catch {
      // Ignore invalid selector
    }
  }
  return '';
}

export function detectStorePlatformLabel(doc: Document, pageUrl: string): string {
  const marketplace = detectMarketplaceFromUrl(pageUrl);
  if (marketplace === 'AMAZON_TR') {
    try {
      return getAmazonPlatformLabel(new URL(pageUrl).hostname.toLowerCase());
    } catch {
      return 'Amazon';
    }
  }
  if (marketplace !== 'CUSTOM') {
    return MARKETPLACE_DISPLAY_LABELS[marketplace];
  }

  const html = doc.documentElement?.innerHTML?.slice(0, 80_000) ?? '';
  const generator =
    doc.querySelector('meta[name="generator"]')?.getAttribute('content')?.toLowerCase() ?? '';
  const scriptsText = Array.from(doc.querySelectorAll('script[src], link[href]'))
    .slice(0, 60)
    .map((el) => (el.getAttribute('src') || el.getAttribute('href') || '').toLowerCase())
    .join(' ');

  if (
    scriptsText.includes('cdn.shopify.com') ||
    generator.includes('shopify') ||
    html.includes('Shopify.theme')
  ) {
    return 'Shopify';
  }
  if (
    generator.includes('woocommerce') ||
    doc.body?.className?.toLowerCase().includes('woocommerce') ||
    scriptsText.includes('woocommerce')
  ) {
    return 'WooCommerce';
  }
  if (
    scriptsText.includes('ikas') ||
    html.includes('__ikas') ||
    doc.querySelector('meta[name="ikas"]')
  ) {
    return 'ikas';
  }
  if (
    scriptsText.includes('ticimax') ||
    html.includes('ticimax') ||
    doc.querySelector('#divTabOzellikler, .ProductName')
  ) {
    return 'Ticimax';
  }
  if (scriptsText.includes('ideasoft') || html.includes('ideasoft')) {
    return 'IdeaSoft';
  }
  if (scriptsText.includes('tsoft') || scriptsText.includes('t-soft') || html.includes('tsoft')) {
    return 'T-Soft';
  }
  if (html.includes('route=product/product') || generator.includes('opencart')) {
    return 'OpenCart';
  }
  return 'Özel E-Ticaret';
}

function stripHtmlToText(raw: string): string {
  if (!raw) return '';
  if (!/<[a-z][\s\S]*>/i.test(raw) && !/&[a-z#0-9]+;/i.test(raw)) {
    return raw.replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  }
  try {
    const tmp = document.createElement('div');
    tmp.innerHTML = raw
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<(br|\/p|\/div|\/li|\/tr|\/h[1-6])[^>]*>/gi, '\n');
    return (tmp.textContent ?? '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
  } catch {
    return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function isProductLdType(typeVal: unknown): boolean {
  const types = Array.isArray(typeVal) ? typeVal : [typeVal];
  return types.some(
    (t) =>
      typeof t === 'string' &&
      (t === 'Product' || t === 'ProductGroup' || t === 'IndividualProduct'),
  );
}

function readJsonLdProduct(doc: Document): Record<string, unknown> | null {
  const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
  for (const s of scripts) {
    try {
      const parsed = JSON.parse(s.textContent ?? '');
      const stack: unknown[] = Array.isArray(parsed) ? [...parsed] : [parsed];
      while (stack.length > 0) {
        const node = stack.shift();
        if (!node || typeof node !== 'object') continue;
        const obj = node as Record<string, unknown>;
        if (isProductLdType(obj['@type'])) {
          return obj;
        }
        if (Array.isArray(obj['@graph'])) {
          stack.push(...obj['@graph']);
        }
        if (obj.mainEntity && typeof obj.mainEntity === 'object') {
          stack.push(obj.mainEntity);
        }
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }
  return null;
}

function readJsonLdBreadcrumb(doc: Document): string[] {
  const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
  for (const s of scripts) {
    try {
      const parsed = JSON.parse(s.textContent ?? '');
      const candidates = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];
      for (const item of candidates) {
        if (item && typeof item === 'object' && item['@type'] === 'BreadcrumbList') {
          const list = Array.isArray(item.itemListElement) ? item.itemListElement : [];
          const names = list
            .map((entry: { name?: unknown; item?: { name?: unknown } }) =>
              typeof entry?.name === 'string'
                ? entry.name.trim()
                : typeof entry?.item?.name === 'string'
                  ? entry.item.name.trim()
                  : '',
            )
            .filter((n: string) => n && n.toLowerCase() !== 'anasayfa' && n.toLowerCase() !== 'ana sayfa');
          if (names.length > 0) return names;
        }
      }
    } catch {
      // Ignore
    }
  }
  return [];
}

function isUsefulAttributePair(key: string, value: string): boolean {
  if (!key || !value) return false;
  if (key.length < 2 || key.length > 70 || value.length > 220) return false;
  if (/^https?:\/\//i.test(value)) return false;
  if (key.includes('\n')) return false;
  if (key.toLowerCase() === value.toLowerCase()) return false;
  return true;
}

const ENGLISH_SPEC_KEY_REGEX =
  /^(materials?|dimensions?|size|weight|capacity|volume|length|width|height|depth|diameter|color|colour|scent|fragrance|burn\s*time|brand|style|origin|made\s*in|made\s*by|care|instructions|packaging|quantity|pack|included|materyal|malzeme|boyut|ölçü|ağırlık|hacim|renk|koku|yanma\s*süresi|marka|menşei|kullanım|paket\s*içeriği)$/i;

function extractAttributes(
  doc: Document,
  rowSelectors: string[],
  jsonLd: Record<string, unknown> | null,
  fallbackText?: string,
): {
  attributes: Record<string, string>;
  dimensions: Record<string, string>;
  technicalDetails: Record<string, string>;
} {
  const attributes: Record<string, string> = {};
  const dimensions: Record<string, string> = {};
  const technicalDetails: Record<string, string> = {};

  const addPair = (rawKey: string, rawVal: string) => {
    const key = rawKey.replace(/[:：]\s*$/, '').replace(/\s+/g, ' ').trim();
    const value = rawVal.replace(/\s+/g, ' ').trim();
    if (!isUsefulAttributePair(key, value) || attributes[key]) return;
    attributes[key] = value;
    if (DIMENSION_KEY_REGEX.test(key) || DIMENSION_KEY_REGEX.test(value)) {
      dimensions[key] = value;
    } else {
      technicalDetails[key] = value;
    }
  };

  // 1. Explicit marketplace / custom store attribute rows
  for (const sel of rowSelectors) {
    try {
      const rows = Array.from(doc.querySelectorAll(sel));
      for (const row of rows) {
        const cells = row.querySelectorAll('span, td, th, label, input, select, p');
        if (cells.length >= 2) {
          const key = cells[0]?.textContent ?? '';
          const valEl = cells[1];
          const value =
            valEl instanceof HTMLInputElement || valEl instanceof HTMLSelectElement
              ? valEl.value
              : (valEl?.textContent ?? '');
          addPair(key, value);
          continue;
        }
        // Handle 2-child div rows (e.g. N11/Ticimax/ikas flex spec rows)
        if (row.children.length === 2) {
          addPair(row.children[0]?.textContent ?? '', row.children[1]?.textContent ?? '');
          continue;
        }
        // Handle single-line "Key: Value" bullets (e.g. <li>Materyal: %100 Pamuk</li>)
        const text = row.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        const colonMatch = text.match(/^([^:]{2,45}):\s*(.{1,160})$/);
        if (colonMatch) {
          addPair(colonMatch[1]!, colonMatch[2]!);
        }
      }
    } catch {
      // Ignore invalid selector
    }
  }

  // 2. Definition lists (<dl><dt>Key</dt><dd>Value</dd></dl>) used widely in Shopify/Woo/custom sites
  for (const dl of Array.from(doc.querySelectorAll('dl'))) {
    try {
      if (dl.closest('header, nav, footer')) continue;
    } catch {
      // Ignore
    }
    const dts = Array.from(dl.querySelectorAll(':scope > dt'));
    const dds = Array.from(dl.querySelectorAll(':scope > dd'));
    const count = Math.min(dts.length, dds.length);
    for (let i = 0; i < count; i++) {
      addPair(dts[i]?.textContent ?? '', dds[i]?.textContent ?? '');
    }
  }

  // 3. Schema.org additionalProperty (PropertyValue[])
  if (Array.isArray(jsonLd?.additionalProperty)) {
    for (const prop of jsonLd.additionalProperty) {
      if (!prop || typeof prop !== 'object') continue;
      const p = prop as { name?: unknown; value?: unknown };
      if (typeof p.name === 'string' && (typeof p.value === 'string' || typeof p.value === 'number')) {
        addPair(p.name, String(p.value));
      }
    }
  }

  // 4. Fallback: parse explicit spec "Key: Value" lines from description text (great for Etsy & custom stores)
  if (Object.keys(attributes).length < 2 && fallbackText) {
    for (const rawLine of fallbackText.split(/[\n•|]+/)) {
      const line = rawLine.replace(/^[*\-–—\s]+/, '').trim();
      const match = line.match(/^([A-Za-zÇĞİÖŞÜçğıöşü ]{2,28}):\s*(.{1,120})$/);
      if (!match) continue;
      const key = match[1]!.trim();
      const value = match[2]!.trim();
      if (ENGLISH_SPEC_KEY_REGEX.test(key) || DIMENSION_KEY_REGEX.test(key)) {
        addPair(key, value);
      }
      if (Object.keys(attributes).length >= 12) break;
    }
  }

  return { attributes, dimensions, technicalDetails };
}

function extractVariants(doc: Document): ProductInput['variants'] {
  const variants: ProductInput['variants'] = [];

  const variantRows = Array.from(
    doc.querySelectorAll('[data-testid="variant-row"], tr.variant-row'),
  );
  for (const row of variantRows) {
    const readCell = (attr: string) => {
      const el = row.querySelector(`[data-field="${attr}"], input[name*="${attr}"]`);
      if (!el) return undefined;
      if (el instanceof HTMLInputElement) return el.value.trim() || undefined;
      return el.textContent?.trim() || undefined;
    };

    const priceRaw = readCell('price');
    const stockRaw = readCell('stock');
    const price = priceRaw ? Number(priceRaw.replace(',', '.')) : undefined;
    const stock = stockRaw ? Number.parseInt(stockRaw, 10) : undefined;

    variants.push({
      sku: readCell('sku'),
      barcode: readCell('barcode'),
      color: readCell('color'),
      size: readCell('size'),
      price: Number.isFinite(price) ? price : undefined,
      stock: Number.isFinite(stock) ? stock : undefined,
    });
  }

  if (variants.length === 0) {
    const sizeEls = Array.from(
      doc.querySelectorAll(
        '.sp-itm, [data-testid="size-option"], .size-variant-item, [data-test-id="variant-size"], #variation_size_name li',
      ),
    );
    const activeColor = readFirstValue(doc, [
      '[data-testid="selected-color"]',
      '.selected-color-name',
      'input[name="color"]',
      '#variation_color_name .selection',
    ]);
    for (const el of sizeEls) {
      const size = el.textContent?.replace(/\s+/g, ' ').trim();
      if (size && size.length < 40) {
        variants.push({ color: activeColor || undefined, size });
      }
    }
  }

  return variants;
}

const NON_PRODUCT_CONTAINER_SELECTOR =
  'header, nav, footer, aside, [role="navigation"], [role="banner"], [class*="catMenu"], [class*="category-menu"], [class*="mega-menu"], [class*="megamenu"], [class*="navbar"], [class*="header"], [class*="footer"], [class*="similar"], [class*="recommend"], [class*="related"], [class*="suggestion"], [class*="campaign"], [class*="cross-sell"], [class*="crosssell"], [class*="upsell"], [class*="combined"], [class*="lookbook"]';

const NON_PRODUCT_URL_REGEX =
  /(logo|icon|sprite|badge|avatar|banner|flag|\.svg|1x1|pixel|cat_?menu|menu_?icon|category|header|footer|button|payment|cargo|bank|app-?store|google-?play|placeholder|spacer|blank\.|play-icon-overlay|video-slate|transparent-pixel|\/dus_)/i;

function normalizeImageUrl(raw: string | null | undefined, pageUrl?: string): string {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed || trimmed.startsWith('data:')) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  if (pageUrl && /^https?:\/\//i.test(pageUrl) && trimmed.startsWith('/')) {
    try {
      return new URL(trimmed, pageUrl).toString();
    } catch {
      return '';
    }
  }
  return '';
}

function pickLargestSrcsetUrl(srcset: string | null | undefined, pageUrl?: string): string {
  if (!srcset) return '';
  let bestUrl = '';
  let bestScore = -1;
  for (const part of srcset.split(',')) {
    const tokens = part.trim().split(/\s+/);
    const candidate = normalizeImageUrl(tokens[0], pageUrl);
    if (!candidate) continue;
    const descriptor = tokens[1] ?? '';
    const wMatch = descriptor.match(/^(\d+)w$/i);
    const xMatch = descriptor.match(/^([\d.]+)x$/i);
    const score = wMatch ? Number(wMatch[1]) : xMatch ? Number(xMatch[1]) * 1000 : 1;
    if (score > bestScore) {
      bestScore = score;
      bestUrl = candidate;
    }
  }
  return bestUrl;
}

function upgradeMarketplaceImageUrl(url: string): string {
  if (!url) return url;
  // Amazon CDN: upgrade tiny thumbnail variants (_AC_US40_, _SX38_, _SS40_, _SR38,50_, _SL300_) to _SL1500_
  if (/media-amazon\.com|ssl-images-amazon\.com|images-amazon\.com/i.test(url)) {
    return url.replace(
      /\._(?:AC_)?(?:US|UX|UY|SX|SY|SS|SR|SL)\d+(?:,\d+)?(?:_[A-Z0-9_]+)?_\.(jpe?g|png|webp)/i,
      '._SL1500_.$1',
    );
  }
  // Etsy CDN: upgrade small thumbnails (il_75x75, il_340x270, il_570xN, il_794xN) to il_1588xN (preserve il_fullxfull)
  if (/etsystatic\.com/i.test(url) && !/il_fullxfull/i.test(url)) {
    return url.replace(/\/il_(?:75x75|170x135|300x300|340x270|570xN|680x540|794xN)\./i, '/il_1588xN.');
  }
  return url;
}

function readDynamicAmazonImageUrl(img: Element): string {
  const raw = img.getAttribute('data-a-dynamic-image');
  if (!raw || !raw.trim().startsWith('{')) return '';
  try {
    const map = JSON.parse(raw) as Record<string, unknown>;
    let bestUrl = '';
    let bestArea = -1;
    for (const [url, dims] of Object.entries(map)) {
      if (!/^https?:\/\//i.test(url)) continue;
      let area = 0;
      if (Array.isArray(dims) && dims.length >= 2) {
        area = (Number(dims[0]) || 0) * (Number(dims[1]) || 0);
      }
      if (area > bestArea) {
        bestArea = area;
        bestUrl = url;
      }
    }
    return bestUrl;
  } catch {
    return '';
  }
}

function readBestImageUrl(img: Element, pageUrl?: string): string {
  const dynamicAmazon = readDynamicAmazonImageUrl(img);
  const directCandidates = [
    img.getAttribute('data-old-hires'),
    img.getAttribute('data-src-zoom-image'),
    dynamicAmazon || null,
    img.getAttribute('data-zoom-image'),
    img.getAttribute('data-hi-res-src'),
    img.getAttribute('data-large'),
    img.getAttribute('data-original'),
    img.getAttribute('data-image'),
    img.getAttribute('data-lazy'),
  ];
  for (const c of directCandidates) {
    const norm = normalizeImageUrl(c, pageUrl);
    if (norm) return upgradeMarketplaceImageUrl(norm);
  }

  const srcsetCandidates = [
    img.getAttribute('data-srcset'),
    img.getAttribute('srcset'),
    img.parentElement?.tagName?.toLowerCase() === 'picture'
      ? img.parentElement.querySelector('source')?.getAttribute('data-srcset')
      : null,
    img.parentElement?.tagName?.toLowerCase() === 'picture'
      ? img.parentElement.querySelector('source')?.getAttribute('srcset')
      : null,
  ];
  for (const ss of srcsetCandidates) {
    const best = pickLargestSrcsetUrl(ss, pageUrl);
    if (best) return upgradeMarketplaceImageUrl(best);
  }

  for (const c of [img.getAttribute('data-src'), img.getAttribute('src')]) {
    const norm = normalizeImageUrl(c, pageUrl);
    if (norm) return upgradeMarketplaceImageUrl(norm);
  }
  return '';
}

function canonicalImageKey(url: string): string {
  try {
    const u = new URL(url);
    let path = u.pathname.replace(/\/(\d{2,4})[_x](\d{2,4})\//i, '/');
    // Deduplicate Amazon size suffixes (e.g. 71ABC._SX38_.jpg === 71ABC._SL1500_.jpg)
    if (/media-amazon\.com|ssl-images-amazon\.com|images-amazon\.com/i.test(u.hostname)) {
      path = path.replace(/\._[^/]+_\.(jpe?g|png|webp|avif)$/i, '.$1');
    }
    // Deduplicate Etsy image sizes (e.g. il_794xN.12345_abcd.jpg === il_fullxfull.12345_abcd.jpg)
    if (/etsystatic\.com/i.test(u.hostname)) {
      path = path.replace(/\/il_[^./]+\./i, '/il_.');
    }
    return `${u.hostname.toLowerCase()}${path}`;
  } catch {
    return url.split('?')[0] ?? url;
  }
}

function getOgProductCodePrefix(ogUrl: string): string | null {
  try {
    const file = new URL(ogUrl).pathname.split('/').pop() ?? '';
    // e.g. "D1234AX_24AU_BK27_01_01.jpg" -> "d1234ax_24au_bk27" or "prod-12345_1.jpg" -> "prod-12345"
    const m = file.match(/^([a-z0-9-]{5,}?)(?:[_-](?:0?\d|[a-z]{1,2}\d?))*\.(?:jpe?g|png|webp|avif)/i);
    if (m?.[1] && m[1].length >= 6) {
      return m[1].toLowerCase();
    }
    const baseParts = file.replace(/\.[^.]+$/, '').split(/[_-]/);
    if (baseParts.length >= 3) {
      const prefix = baseParts.slice(0, -2).join('_').toLowerCase();
      if (prefix.length >= 6) return prefix;
    }
    return null;
  } catch {
    return null;
  }
}

function getImageDimensions(img: Element): { w: number; h: number } {
  const htmlImg = img as HTMLImageElement;
  const w = htmlImg.naturalWidth || htmlImg.width || Number(img.getAttribute('width') || 0);
  const h = htmlImg.naturalHeight || htmlImg.height || Number(img.getAttribute('height') || 0);
  return { w: Number.isFinite(w) ? w : 0, h: Number.isFinite(h) ? h : 0 };
}

function isNonProductChromeImage(img: Element, src: string): boolean {
  if (!src || !/^https?:\/\//i.test(src)) return true;
  if (NON_PRODUCT_URL_REGEX.test(src)) return true;
  try {
    if (img.closest(NON_PRODUCT_CONTAINER_SELECTOR)) return true;
  } catch {
    // Ignore selector edge cases in minimal DOM implementations
  }
  // N11 & marketplace tiny thumbnail resize paths like /a1/140_140/ or /160x160/
  const resizeMatch = src.match(/\/(\d{2,3})[_x](\d{2,3})\//i);
  if (resizeMatch) {
    const rw = Number(resizeMatch[1]);
    const rh = Number(resizeMatch[2]);
    if (rw < 220 && rh < 220) return true;
  }
  return false;
}

function getJsonLdImageUrls(jsonLd: Record<string, unknown> | null, pageUrl?: string): string[] {
  if (!jsonLd?.image) return [];
  const rawList = Array.isArray(jsonLd.image) ? jsonLd.image : [jsonLd.image];
  const result: string[] = [];
  for (const item of rawList) {
    const raw = typeof item === 'string' ? item : (item as { url?: string })?.url;
    const norm = normalizeImageUrl(raw, pageUrl);
    if (norm) result.push(norm);
  }
  return result;
}

function collectUnifiedProductImageUrls(
  doc: Document,
  pageUrl: string,
  selectors: string[],
  jsonLd: Record<string, unknown> | null,
  limit = 12,
): { urls: string[]; domDimsByKey: Map<string, { w: number; h: number }> } {
  const byKey = new Map<string, string>();
  const domDimsByKey = new Map<string, { w: number; h: number }>();

  const addUrl = (url: string) => {
    if (!url || !/^https?:\/\//i.test(url) || NON_PRODUCT_URL_REGEX.test(url)) return;
    const key = canonicalImageKey(url);
    if (!byKey.has(key)) byKey.set(key, url);
  };

  for (const img of Array.from(doc.querySelectorAll('img'))) {
    const src = readBestImageUrl(img, pageUrl);
    if (!src || isNonProductChromeImage(img, src)) continue;
    const dims = getImageDimensions(img);
    if (dims.w > 0 && dims.h > 0) {
      const key = canonicalImageKey(src);
      const prev = domDimsByKey.get(key);
      if (!prev || dims.w * dims.h > prev.w * prev.h) {
        domDimsByKey.set(key, dims);
      }
    }
  }

  // 1. Official gallery selectors
  for (const sel of selectors) {
    try {
      for (const img of Array.from(doc.querySelectorAll(sel))) {
        const src = readBestImageUrl(img, pageUrl);
        if (isNonProductChromeImage(img, src)) continue;
        const { w, h } = getImageDimensions(img);
        const isUpgradedMarketplaceUrl =
          /media-amazon\.com.*_SL1500_|etsystatic\.com\/.*\/il_(?:1588xN|fullxfull)\./i.test(src);
        if (!isUpgradedMarketplaceUrl && w > 0 && h > 0 && w < 220 && h < 220) continue;
        addUrl(src);
        if (byKey.size >= limit) break;
      }
    } catch {
      // Ignore invalid selector
    }
    if (byKey.size >= limit) break;
  }

  // 2. JSON-LD Product.image URLs
  if (byKey.size < 2) {
    for (const url of getJsonLdImageUrls(jsonLd, pageUrl)) {
      addUrl(url);
      if (byKey.size >= limit) break;
    }
  }

  // 3. OpenGraph main image + same-product-prefix / same-host sibling gallery scan
  const ogImg = normalizeImageUrl(
    doc.querySelector('meta[property="og:image"]')?.getAttribute('content'),
    pageUrl,
  );
  if (byKey.size < 2 && ogImg) {
    addUrl(ogImg);
    let ogHost = '';
    try {
      ogHost = new URL(ogImg).hostname.toLowerCase();
    } catch {
      ogHost = '';
    }
    const prefix = getOgProductCodePrefix(ogImg);

    if (prefix) {
      // Exact same product SKU/code images (excludes "Benzer Ürünler" even on same CDN!)
      for (const img of Array.from(doc.querySelectorAll('img'))) {
        const src = readBestImageUrl(img, pageUrl);
        if (isNonProductChromeImage(img, src)) continue;
        if (src.toLowerCase().includes(prefix)) {
          addUrl(src);
          if (byKey.size >= limit) break;
        }
      }
    }

    // If still < 2, allow large (>= 260px) images on the same CDN host outside nav/footer/similar
    if (byKey.size < 2 && ogHost) {
      for (const img of Array.from(doc.querySelectorAll('main img, article img, img'))) {
        const src = readBestImageUrl(img, pageUrl);
        if (isNonProductChromeImage(img, src)) continue;
        try {
          if (new URL(src).hostname.toLowerCase() !== ogHost) continue;
        } catch {
          continue;
        }
        const { w, h } = getImageDimensions(img);
        if (w >= 260 || h >= 260 || (w === 0 && h === 0)) {
          addUrl(src);
          if (byKey.size >= limit) break;
        }
      }
    }
  }

  // 4. Strict large-image fallback if still < 2
  if (byKey.size < 2) {
    for (const img of Array.from(doc.querySelectorAll('main img, article img, [class*="product" i] img, img'))) {
      const src = readBestImageUrl(img, pageUrl);
      if (isNonProductChromeImage(img, src)) continue;
      const { w, h } = getImageDimensions(img);
      if (w >= 300 || h >= 300) {
        addUrl(src);
        if (byKey.size >= limit) break;
      }
    }
  }

  return { urls: Array.from(byKey.values()).slice(0, limit), domDimsByKey };
}

function extractImages(
  doc: Document,
  pageUrl: string,
  selectors: string[],
  jsonLd: Record<string, unknown> | null,
): ProductInput['images'] {
  const { urls } = collectUnifiedProductImageUrls(doc, pageUrl, selectors, jsonLd, 12);
  return urls.map((url, idx) => ({ url, position: idx }));
}

/**
 * CSS sınıf adları değişse bile sayfadaki "Ürün Bilgileri / Ürün Özellikleri / Açıklama"
 * başlıklarından gerçek açıklama metnini ve teknik özellikleri semantik olarak çıkarır.
 */
function extractSemanticDescriptionFallback(doc: Document): string {
  const headings = Array.from(doc.querySelectorAll('h2, h3, h4, section header, [role="tab"]'));
  const parts: string[] = [];

  for (const h of headings) {
    const label = h.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (!/(ürün\s*bilgi|ürün\s*açıklama|ürün\s*özellik|teknik\s*özellik|açıklama|detaylar|description|item\s*details|highlights|product\s*details|about\s*this\s*item)/i.test(label)) {
      continue;
    }
    const container = h.nextElementSibling || h.parentElement;
    if (!container) continue;
    const text = container.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    if (text.length >= 40 && text.length <= 4000) {
      parts.push(text);
    }
    if (parts.join(' ').length >= 800) break;
  }

  return parts.join('\n').slice(0, 3500).trim();
}

export function extractStoreListingCardsFromDocument(
  doc: Document,
  pageUrl: string,
): StoreCardSummary[] {
  const marketplace = detectMarketplaceFromUrl(pageUrl);
  const profile = PROFILES[marketplace];
  const origin = (() => {
    try {
      return new URL(pageUrl).origin;
    } catch {
      return '';
    }
  })();

  const cards: Element[] = [];
  for (const sel of profile.storeCards) {
    const found = Array.from(doc.querySelectorAll(sel));
    if (found.length > 0) {
      cards.push(...found);
      break;
    }
  }

  const results: StoreCardSummary[] = [];
  const seenUrls = new Set<string>();

  for (const card of cards.slice(0, 60)) {
    let title = '';
    let titleEl: Element | null = null;
    for (const tSel of profile.cardTitle) {
      const el = card.querySelector(tSel);
      const txt = (el?.getAttribute('title') || el?.textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && txt.length >= 4) {
        title = txt;
        titleEl = el;
        break;
      }
    }
    if (!title) {
      const anchor = card.matches('a') ? card : card.querySelector('a');
      const fallbackTitle =
        anchor?.getAttribute('title') ||
        anchor?.getAttribute('aria-label') ||
        card.querySelector('img')?.getAttribute('alt') ||
        '';
      title = fallbackTitle.replace(/\s+/g, ' ').trim();
    }
    if (!title || title.length < 4) continue;

    let brand: string | undefined;
    for (const bSel of profile.cardBrand) {
      const txt = card.querySelector(bSel)?.textContent?.replace(/\s+/g, ' ').trim();
      if (txt && txt.length < 60 && txt !== title) {
        brand = txt;
        break;
      }
    }

    // Fallback 1: sibling element right before title (e.g. Trendyol's new bold brand span + verified tick)
    if (!brand && titleEl?.previousElementSibling) {
      const prevText = titleEl.previousElementSibling.textContent?.replace(/\s+/g, ' ').trim();
      if (prevText && prevText.length >= 2 && prevText.length <= 50) {
        brand = prevText;
      }
    }

    // Fallback 2: check anchor title or img alt prefix ("Brand Name Product Title")
    if (!brand) {
      const imgAlt = card.querySelector('img')?.getAttribute('alt')?.trim() ?? '';
      if (imgAlt && imgAlt.toLowerCase().endsWith(title.toLowerCase().slice(0, 20))) {
        const prefix = imgAlt.slice(0, imgAlt.length - title.length).trim();
        if (prefix.length >= 2 && prefix.length <= 50) {
          brand = prefix;
        }
      }
    }

    // Extract visible rating if present (e.g. "4.3" or "4,3")
    let rating: number | undefined;
    const ratingElText =
      card
        .querySelector('.rating-score, [class*="rating-score"], [class*="rating"], .ratings-container')
        ?.textContent?.trim() ?? '';
    const ratingMatch =
      ratingElText.match(/\b([1-5][.,]\d)\b/) ||
      card.textContent?.match(/\b([1-5][.,]\d)\s*\(\d+\)/);
    if (ratingMatch) {
      const parsedRating = Number(ratingMatch[1]!.replace(',', '.'));
      if (Number.isFinite(parsedRating) && parsedRating >= 1 && parsedRating <= 5) {
        rating = parsedRating;
      }
    }

    // Extract visible current sale price if present (ignore crossed-out old prices / installments)
    let priceTry: number | undefined;
    const cardPriceSelectors = [
      '.prc-box-dscntd',
      '.price-item',
      '[data-test-id="price-current-price"]',
      '.newPrice ins',
      '.a-price .a-offscreen',
      '.woocommerce-Price-amount',
      '.product-price',
      '[class*="price" i]',
    ];
    for (const pSel of cardPriceSelectors) {
      for (const pEl of Array.from(card.querySelectorAll(pSel))) {
        try {
          if (pEl.closest('del, s, strike, [class*="old" i], [class*="installment" i], [class*="taksit" i], [class*="discount" i]')) {
            continue;
          }
        } catch {
          // Ignore
        }
        const rawP = pEl.getAttribute('content') || pEl.textContent || '';
        if (!/(tl|₺|\$|€|£|\busd\b|\beur\b|\bgbp\b|\d+[.,]\d{2})/i.test(rawP) || /(%|taksit|per\s+month|\/mo\b)/i.test(rawP)) continue;
        const parsedP = parseTurkishPrice(rawP);
        if (parsedP !== null) {
          priceTry = parsedP;
          break;
        }
      }
      if (priceTry !== undefined) break;
    }

    const href = card.querySelector('a')?.getAttribute('href') || undefined;
    const imgSrc =
      card.querySelector('img')?.getAttribute('src') ||
      card.querySelector('img')?.getAttribute('data-src') ||
      undefined;

    const resolvedUrl = href
      ? href.startsWith('http')
        ? href
        : origin
          ? `${origin}${href.startsWith('/') ? '' : '/'}${href}`
          : undefined
      : undefined;

    if (resolvedUrl) {
      const dedupeKey = resolvedUrl.split('?')[0]!.toLowerCase();
      if (seenUrls.has(dedupeKey)) continue;
      seenUrls.add(dedupeKey);
    }

    results.push({
      title,
      brand,
      priceTry,
      rating,
      marketplace,
      productUrl: resolvedUrl,
      imageUrl: imgSrc && /^https?:\/\//i.test(imgSrc) ? imgSrc : undefined,
    });
  }

  // Fallback: when storefront uses custom/hashed CSS classes (e.g. Hepsiburada /magaza/ new layouts),
  // scan direct product links outside header/nav/footer.
  if (results.length === 0) {
    const linkSelectorByMarketplace: Record<MarketplaceType, string> = {
      HEPSIBURADA: 'a[href*="-p-HB"], a[href*="-pm-HB"]',
      TRENDYOL: 'a[href*="-p-"]',
      N11: 'a[href*="/urun/"]',
      AMAZON_TR: 'a[href*="/dp/"], a[href*="/gp/product/"]',
      ETSY: 'a[href*="/listing/"]',
      CUSTOM: 'a[href*="/urun/"], a[href*="/product/"], a[href*="/products/"]',
    };
    const fallbackSel = linkSelectorByMarketplace[marketplace];
    for (const anchor of Array.from(doc.querySelectorAll(fallbackSel))) {
      if (results.length >= 60) break;
      try {
        if (anchor.closest('header, nav, footer')) continue;
      } catch {
        // Ignore
      }
      const rawHref = anchor.getAttribute('href') || '';
      const resolvedUrl = resolveAbsoluteUrl(rawHref, pageUrl);
      if (!resolvedUrl) continue;
      const dedupeKey = resolvedUrl.split('?')[0]!.toLowerCase();
      if (seenUrls.has(dedupeKey)) continue;

      const cardRoot = anchor.closest('li, article, [data-asin], [data-listing-id], div') || anchor;
      const rawTitle = (
        anchor.getAttribute('title') ||
        anchor.getAttribute('aria-label') ||
        cardRoot.querySelector('h2, h3, [data-test-id*="name"], [class*="title" i], [class*="name" i]')?.textContent ||
        anchor.querySelector('img')?.getAttribute('alt') ||
        anchor.textContent ||
        ''
      )
        .replace(/\s+/g, ' ')
        .trim();
      if (!rawTitle || rawTitle.length < 4 || rawTitle.length > 220) continue;

      const price = readCleanPriceFromContainer(cardRoot) ?? undefined;
      const img = anchor.querySelector('img') || cardRoot.querySelector('img');
      const imgSrc = img ? readBestImageUrl(img, pageUrl) : '';

      seenUrls.add(dedupeKey);
      results.push({
        title: rawTitle,
        priceTry: price,
        marketplace,
        productUrl: resolvedUrl,
        imageUrl: imgSrc && /^https?:\/\//i.test(imgSrc) ? imgSrc : undefined,
      });
    }
  }

  return results;
}

/**
 * Çoklu pazaryeri (Trendyol, Hepsiburada, N11, Amazon TR ve Özel E-Ticaret Siteleri)
 * için dayanıklı, salt-okunur DOM çıkarıcısı.
 */
export function extractProductFromDocument(
  doc: Document,
  pageUrl: string,
): ExtensionIngestInput {
  const marketplace = detectMarketplaceFromUrl(pageUrl);
  const profile = PROFILES[marketplace];
  const warnings: string[] = [];
  const jsonLd = readJsonLdProduct(doc);

  let title = readFirstValue(doc, profile.title);
  if (
    (!title || title.length < 4 || /^(anasayfa|ana sayfa|mağaza|home)$/i.test(title)) &&
    typeof jsonLd?.name === 'string'
  ) {
    title = stripHtmlToText(jsonLd.name);
  }
  if (!title) {
    const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim();
    if (ogTitle) title = stripHtmlToText(ogTitle);
  }
  if (!title) {
    warnings.push('Ürün başlığı sayfadan okunamadı. Lütfen yan panelden manuel olarak girin.');
  }

  let description = readFirstValue(doc, profile.description);
  const needsLongerDesc =
    description.length < 180 || marketplace === 'ETSY' || marketplace === 'AMAZON_TR';
  if (needsLongerDesc && typeof jsonLd?.description === 'string') {
    const ldDesc = stripHtmlToText(jsonLd.description);
    if (ldDesc.length > description.length) {
      description = ldDesc;
    }
  }
  if (needsLongerDesc) {
    const semanticDesc = extractSemanticDescriptionFallback(doc);
    if (semanticDesc.length > description.length) {
      description = semanticDesc;
    }
  }
  if (description.length < 80) {
    const ogDesc =
      doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() ||
      doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim();
    if (ogDesc) {
      const cleanOg = stripHtmlToText(ogDesc);
      if (cleanOg.length > description.length) description = cleanOg;
    }
  }
  if (!description) {
    warnings.push('Ürün açıklaması sayfadan okunamadı veya boş.');
  }

  let brand = readFirstValue(doc, profile.brand);
  if (!brand && jsonLd?.brand) {
    const ldBrand =
      typeof jsonLd.brand === 'string'
        ? jsonLd.brand
        : (jsonLd.brand as { name?: string }).name;
    if (typeof ldBrand === 'string') brand = ldBrand.trim();
  }
  if (!brand) {
    const ogBrand =
      doc.querySelector('meta[property="product:brand"]')?.getAttribute('content')?.trim() ||
      doc.querySelector('meta[property="og:brand"]')?.getAttribute('content')?.trim();
    if (ogBrand) brand = ogBrand;
  }
  if (brand) {
    brand = brand
      .replace(/^(Marka|Brand|Marke|Marque|Marca|by)\s*:\s*/i, '')
      .replace(/^Visit the\s+/i, '')
      .replace(/\s+Store(?:\s+sayfasını\s+ziyaret\s+edin)?$/i, '')
      .replace(/^Besuche den\s+(.+?)-Store$/i, '$1')
      .replace(/^Visiter la boutique\s+/i, '')
      .replace(/\s+mağazasını\s+ziyaret\s+et$/i, '')
      .trim();
    if (/^etsy$/i.test(brand)) brand = '';
  }
  if (!brand) {
    warnings.push('Marka bilgisi tespit edilemedi.');
  }

  const domBreadcrumbItems = Array.from(doc.querySelectorAll(profile.breadcrumb.join(', ')))
    .map((a) => a.textContent?.trim())
    .filter((b): b is string => Boolean(b));
  const breadcrumbItems =
    domBreadcrumbItems.length > 0 ? domBreadcrumbItems : readJsonLdBreadcrumb(doc);

  const category =
    readFirstValue(doc, ['input[name="category"]', '[data-testid="category-input"]']) ||
    (breadcrumbItems.length > 0 ? breadcrumbItems.join(' > ') : '');

  const { attributes, dimensions, technicalDetails } = extractAttributes(
    doc,
    profile.attributeRows,
    jsonLd,
    description,
  );
  const variants = extractVariants(doc);
  const images = extractImages(doc, pageUrl, profile.images, jsonLd);

  if (images.length === 0) {
    warnings.push('Ürün görselleri sayfadan okunamadı.');
  }

  const externalIdMatch =
    pageUrl.match(/-p-(\d+)/i) ||
    pageUrl.match(/-p-([A-Z0-9]+)/i) ||
    pageUrl.match(/\/dp\/([A-Z0-9]{10})/i) ||
    pageUrl.match(/\/gp\/product\/([A-Z0-9]{10})/i) ||
    pageUrl.match(/etsy\.com\/(?:[a-z]{2}\/)?listing\/(\d+)/i) ||
    pageUrl.match(/products\/(\d+)/i);

  return {
    pageUrl: /^https?:\/\//i.test(pageUrl) ? pageUrl : 'https://www.trendyol.com/',
    marketplace,
    extractedAt: new Date().toISOString(),
    extractionWarnings: warnings,
    product: {
      externalId: externalIdMatch?.[1],
      marketplace,
      title: title || 'Başlık Okunamadı',
      description,
      brand: brand || undefined,
      category: category || undefined,
      attributes,
      dimensions,
      technicalDetails,
      variants,
      images,
    },
  };
}

function parseTurkishPrice(raw: string): number | null {
  const match = raw.match(/\d[\d.,]*/);
  const cleaned = match?.[0]?.trim() ?? '';
  if (!cleaned) return null;

  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma !== -1 && lastDot !== -1) {
    if (lastDot > lastComma) {
      // US/UK format: "1,299.99" -> "1299.99"
      normalized = cleaned.replace(/,/g, '');
    } else {
      // TR/EU format: "1.299,90" -> "1299.90"
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    }
  } else if (lastComma !== -1) {
    // Only comma: "1,299" -> "1299" (thousand sep) vs "29,99" -> "29.99" (decimal)
    if (/^\d{1,3}(?:,\d{3})+$/.test(cleaned)) {
      normalized = cleaned.replace(/,/g, '');
    } else {
      normalized = cleaned.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    // Only dot: "2.699" -> "2699" (TR thousand sep) vs "29.99" -> "29.99" (decimal)
    if (/^\d{1,3}(?:\.\d{3})+$/.test(cleaned)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const num = Number(normalized);
  return Number.isFinite(num) && num > 0 && num < 10_000_000 ? num : null;
}

const REVIEW_NOISE_REGEX =
  /^(faydalı|beğen|yanıtla|şikayet|filtrele|sırala|tüm\s+yorum|yorum\s+yap|değerlendir|devamını|daha\s+fazla|sepete|satıcıya\s+sor|giriş\s+yap|üye\s+ol|tarihe\s+göre|önerilen|puan|doğrulanmış|fotoğraflı|helpful|report|read\s+more|see\s+more|show\s+more|verified\s+purchase|reviewed\s+in|reply|share|add\s+to\s+cart|sign\s+in)/i;

function isCleanReviewText(raw: string): boolean {
  const txt = raw.replace(/\s+/g, ' ').trim();
  if (txt.length < 12 || txt.length > 600) return false;
  if (REVIEW_NOISE_REGEX.test(txt)) return false;
  if (/^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$/.test(txt)) return false;
  if (/^[\d.,\s★*]+$/.test(txt)) return false;
  return true;
}

function getJsonLdReviews(jsonLd: Record<string, unknown> | null): string[] {
  if (!jsonLd?.review) return [];
  const list = Array.isArray(jsonLd.review) ? jsonLd.review : [jsonLd.review];
  const out: string[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const body =
      typeof obj.reviewBody === 'string'
        ? obj.reviewBody
        : typeof obj.description === 'string'
          ? obj.description
          : '';
    const cleaned = body.replace(/\s+/g, ' ').trim();
    if (isCleanReviewText(cleaned)) {
      out.push(cleaned);
    }
    if (out.length >= 25) break;
  }
  return out;
}

function extractSemanticReviewsFallback(doc: Document): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const containers = Array.from(
    doc.querySelectorAll(
      '[id*="review" i], [id*="comment" i], [id*="yorum" i], [id*="qna" i], [id*="question" i], [id*="soru" i], [class*="review" i], [class*="comment" i], [class*="yorum" i], [class*="qna" i]',
    ),
  );

  for (const container of containers.slice(0, 60)) {
    try {
      if (container.closest('header, nav, footer')) continue;
    } catch {
      // Ignore
    }
    const candidates = Array.from(container.querySelectorAll('p, li, span, div'));
    for (const el of candidates) {
      // Skip wrapper divs containing many nested elements to avoid grabbing whole cards
      if (el.children.length > 2) continue;
      const txt = el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      if (txt.length < 20 || txt.length > 480) continue;
      if (!isCleanReviewText(txt) || seen.has(txt)) continue;
      // Prefer real Turkish/English sentences (contain spaces and at least 3 words)
      if (txt.split(/\s+/).length < 3) continue;
      seen.add(txt);
      results.push(txt);
      if (results.length >= 25) return results;
    }
  }

  // Also check headings like "Yorumlar", "Değerlendirmeler", "Soru & Cevap"
  if (results.length < 3) {
    const headings = Array.from(doc.querySelectorAll('h2, h3, h4, [role="tab"]'));
    for (const h of headings) {
      const label = h.textContent?.replace(/\s+/g, ' ').trim() ?? '';
      if (
        !/(yorumlar|değerlendirme|müşteri\s*soru|soru\s*(&|ve)?\s*cevap|customer\s*review|reviews|q\s*&\s*a)/i.test(
          label,
        )
      ) {
        continue;
      }
      const section = h.closest('section') || h.nextElementSibling || h.parentElement;
      if (!section) continue;
      for (const el of Array.from(section.querySelectorAll('p, li'))) {
        const txt = el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        if (txt.length < 18 || txt.length > 480 || seen.has(txt)) continue;
        if (!isCleanReviewText(txt) || txt.split(/\s+/).length < 3) continue;
        seen.add(txt);
        results.push(txt);
        if (results.length >= 25) return results;
      }
    }
  }

  return results;
}

const SKIP_PRICE_ANCESTOR_SELECTOR =
  'del, s, strike, [class*="old-price" i], [class*="oldPrice" i], [class*="original" i], [class*="compare" i], [class*="installment" i], [class*="taksit" i], [class*="discount" i], [class*="indirim" i], [class*="line-through" i], [class*="strikethrough" i]';

function getFirstOffer(jsonLd: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!jsonLd) return null;
  if (jsonLd.offers) {
    const first = Array.isArray(jsonLd.offers) ? jsonLd.offers[0] : jsonLd.offers;
    if (first && typeof first === 'object') return first as Record<string, unknown>;
  }
  // ProductGroup hasVariant[0].offers
  if (Array.isArray(jsonLd.hasVariant) && jsonLd.hasVariant[0] && typeof jsonLd.hasVariant[0] === 'object') {
    const v = jsonLd.hasVariant[0] as Record<string, unknown>;
    if (v.offers) {
      const first = Array.isArray(v.offers) ? v.offers[0] : v.offers;
      if (first && typeof first === 'object') return first as Record<string, unknown>;
    }
  }
  return null;
}

/**
 * Aktif ürün sayfasından platform, fiyat (TL), stok, SKU, puan, veri kaynakları,
 * görsel çözünürlükleri ve görünür müşteri yorum/sorularını salt-okunur olarak toplar.
 */
function resolveAbsoluteUrl(href: string | null | undefined, pageUrl: string): string | undefined {
  if (!href) return undefined;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith('javascript:') || trimmed.startsWith('#')) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  try {
    return new URL(trimmed, pageUrl).toString();
  } catch {
    return undefined;
  }
}

function readCleanPriceFromContainer(el: Element): number | null {
  const candidates = el.querySelectorAll(
    '.prc-dsc, .prc-box-dscntd, .price-item, [data-test-id="price-current-price"], .newPrice ins, .a-price .a-offscreen, [class*="price" i], span, div, ins',
  );
  for (const node of Array.from(candidates)) {
    if (node.children.length > 2) continue;
    try {
      if (node.closest(SKIP_PRICE_ANCESTOR_SELECTOR)) continue;
    } catch {
      // Ignore
    }
    const raw = node.getAttribute('content') || node.textContent || '';
    if (!/(tl|₺|\$|€|£|\busd\b|\beur\b|\bgbp\b|\d+[.,]\d{2})/i.test(raw) || /(%|taksit|ay\s*x|\bx\b\s*\d|per\s+month|\/mo\b)/i.test(raw)) continue;
    const parsed = parseTurkishPrice(raw);
    if (parsed !== null) return parsed;
  }
  return null;
}

/**
 * Aynı ürünü satan diğer mağazaları (Diğer Satıcılar) salt-okunur çıkarır.
 * (Trendyol, Hepsiburada, N11, Amazon TR ve JSON-LD çoklu Offer listeleri)
 */
export function extractOtherSellersFromDocument(
  doc: Document,
  pageUrl: string,
  jsonLd: Record<string, unknown> | null,
): OtherSellerOffer[] {
  const results: OtherSellerOffer[] = [];
  const seen = new Set<string>();

  const pushSeller = (nameRaw: string, price: number | null, rating?: number, url?: string) => {
    const sellerName = nameRaw.replace(/\s+/g, ' ').replace(/^satıcı\s*:\s*/i, '').trim();
    if (!sellerName || sellerName.length < 2 || sellerName.length > 70) return;
    if (price === null || price <= 0) return;
    const key = `${sellerName.toLowerCase()}-${price.toFixed(2)}`;
    if (seen.has(key)) return;
    seen.add(key);
    results.push({ sellerName, priceTry: price, rating, url });
  };

  // 1. JSON-LD multiple Offer objects with seller.name
  if (Array.isArray(jsonLd?.offers)) {
    for (const o of jsonLd.offers) {
      if (!o || typeof o !== 'object') continue;
      const offer = o as {
        price?: string | number;
        url?: string;
        seller?: string | { name?: string };
      };
      const sellerName =
        typeof offer.seller === 'string'
          ? offer.seller
          : typeof offer.seller?.name === 'string'
            ? offer.seller.name
            : '';
      const price = offer.price !== undefined ? parseTurkishPrice(String(offer.price)) : null;
      if (sellerName && price !== null) {
        pushSeller(sellerName, price, undefined, resolveAbsoluteUrl(offer.url, pageUrl));
      }
    }
  }

  // 2. Marketplace "Ürünün Diğer Satıcıları" DOM blocks
  const sellerItemSelectors = [
    // Trendyol
    '.other-merchants .pr-mb-m-c',
    '.other-merchants .merchant-box',
    '[data-testid="other-seller"]',
    '[class*="other-merchant" i] [class*="item" i]',
    '[class*="other-merchant" i] [class*="card" i]',
    '[class*="merchant-list" i] > div',
    // Hepsiburada
    '.other-merchants-list tr',
    '[data-test-id="other-merchant-item"]',
    '.marketplace-list li',
    // N11
    '.unf-p-seller-list .unf-p-seller-item',
    '.seller-list li',
    '[class*="other-seller" i]',
    // Amazon (TR & Global)
    '#aod-offer-list .a-section',
    '#moreBuyingChoices_feature_div .a-box',
    '[class*="mbc-offer"]',
    '#aod-offer',
  ];

  for (const sel of sellerItemSelectors) {
    try {
      for (const item of Array.from(doc.querySelectorAll(sel))) {
        const nameEl = item.querySelector(
          '[class*="merchant-name" i], .seller-name-text, .seller-name, [data-test-id="merchant-name"], a[href*="/magaza/"], a[href*="/satici/"], strong, a',
        );
        const name = nameEl?.textContent?.trim() ?? '';
        const price = readCleanPriceFromContainer(item);
        const rText =
          item.querySelector('[class*="rating" i], [class*="score" i], .slr-rtng')?.textContent ??
          '';
        const rMatch = rText.match(/\b([1-9](?:[.,]\d)?)\b/);
        const rating = rMatch ? Number(rMatch[1]!.replace(',', '.')) : undefined;
        const href = item.querySelector('a')?.getAttribute('href');
        pushSeller(
          name,
          price,
          rating && rating > 0 && rating <= 10 ? rating : undefined,
          resolveAbsoluteUrl(href, pageUrl),
        );
        if (results.length >= 15) break;
      }
    } catch {
      // Ignore
    }
    if (results.length >= 15) break;
  }

  return results.sort((a, b) => a.priceTry - b.priceTry);
}

/**
 * Sayfada zaten görünür olan "Benzer Ürünler / Bunları da Beğenebilirsiniz"
 * kartlarından fiyat ve marka/mağaza bilgilerini salt-okunur çıkarır.
 */
export function extractSimilarProductsFromDocument(
  doc: Document,
  pageUrl: string,
  currentTitle?: string,
): SimilarProductOffer[] {
  const results: SimilarProductOffer[] = [];
  const seen = new Set<string>();
  const currentNorm = (currentTitle ?? '').toLowerCase().trim();

  const containerSelectors = [
    '[class*="similar" i]',
    '[class*="recommend" i]',
    '[class*="related" i]',
    '[class*="cross-sell" i]',
    '[class*="suggestion" i]',
    '[data-testid*="similar" i]',
    '[data-testid*="recommend" i]',
    '[id*="similar" i]',
    '[id*="recommend" i]',
    // Amazon carousels & sponsored similar listings
    '[id*="sp_detail" i]',
    '[class*="p13n-sc-" i]',
    '#anonCarousel',
    // Etsy "More from this shop" / "You may also like"
    '[data-appears-component-name*="similar" i]',
    '[data-appears-component-name*="also_like" i]',
    '[data-appears-component-name*="more_from_shop" i]',
  ];

  const cardSelectors =
    '.p-card-wrppr, [data-testid="product-card"], .product-card, li.column, .pro, [data-test-id="product-card-item"], .product-item, .swiper-slide, article, .v2-listing-card, [data-listing-id], li[class*="a-carousel-card"], div[data-asin]';

  const scanCard = (card: Element) => {
    const titleEl = card.querySelector(
      '.prdct-desc-cntnr-name, .product-desc-sub-text, [data-testid="product-name"], .product-name, [data-test-id="product-card-name"], h3.productName, .productName, .product-title, .v2-listing-card__title, .sp_detail_title, h2, h3, a[title]',
    );
    const title = (titleEl?.getAttribute('title') || titleEl?.textContent || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!title || title.length < 6 || title.length > 180) return;
    if (currentNorm && title.toLowerCase() === currentNorm) return;

    const price = readCleanPriceFromContainer(card);
    if (price === null || price <= 0) return;

    const brandEl = card.querySelector(
      '.prdct-desc-cntnr-ttl, .product-brand, [data-testid="product-brand"], [data-test-id="product-card-brand"], [class*="brand" i]',
    );
    const brandText = brandEl?.textContent?.replace(/\s+/g, ' ').trim();
    const brand =
      brandText && brandText.length >= 2 && brandText.length <= 50 && brandText !== title
        ? brandText
        : undefined;

    const key = title.toLowerCase().slice(0, 48);
    if (seen.has(key)) return;
    seen.add(key);

    const href = card.querySelector('a')?.getAttribute('href');
    results.push({
      title,
      brand,
      priceTry: price,
      url: resolveAbsoluteUrl(href, pageUrl),
    });
  };

  for (const cSel of containerSelectors) {
    try {
      for (const container of Array.from(doc.querySelectorAll(cSel))) {
        for (const card of Array.from(container.querySelectorAll(cardSelectors))) {
          scanCard(card);
          if (results.length >= 20) return results.sort((a, b) => a.priceTry - b.priceTry);
        }
      }
    } catch {
      // Ignore
    }
  }

  return results.sort((a, b) => a.priceTry - b.priceTry);
}

export function extractPageExtrasFromDocument(
  doc: Document,
  pageUrl: string,
): PageExtrasPayload {
  const jsonLd = readJsonLdProduct(doc);
  const platformLabel = detectStorePlatformLabel(doc, pageUrl);
  const dataSources: string[] = [];
  if (jsonLd) dataSources.push('JSON-LD');
  if (doc.querySelector('meta[property="og:title"], meta[property="og:image"]')) {
    dataSources.push('OpenGraph');
  }
  if (doc.querySelector('h1, table, dl')) dataSources.push('DOM');

  const firstOffer = getFirstOffer(jsonLd);
  let priceTry: number | null = null;
  let currency = getDefaultCurrencyForHost(pageUrl);

  // 1. Prefer machine-readable current sale price (avoids crossed-out old prices & installments!)
  if (firstOffer) {
    const rawOfferPrice = firstOffer.price ?? firstOffer.lowPrice;
    if (rawOfferPrice !== undefined) {
      priceTry = parseTurkishPrice(String(rawOfferPrice));
    }
    if (typeof firstOffer.priceCurrency === 'string' && firstOffer.priceCurrency.trim()) {
      currency = firstOffer.priceCurrency.trim().toUpperCase();
    }
  }

  // 2. OpenGraph product price meta (Shopify, ikas, Ticimax, WooCommerce, Etsy)
  if (priceTry === null) {
    const ogPrice =
      doc.querySelector('meta[property="product:price:amount"]')?.getAttribute('content') ||
      doc.querySelector('meta[property="og:price:amount"]')?.getAttribute('content');
    if (ogPrice) {
      priceTry = parseTurkishPrice(ogPrice);
    }
    const ogCurr =
      doc.querySelector('meta[property="product:price:currency"]')?.getAttribute('content') ||
      doc.querySelector('meta[property="og:price:currency"]')?.getAttribute('content');
    if (ogCurr?.trim()) currency = ogCurr.trim().toUpperCase();
  }

  // 3. DOM price selectors (skip crossed-out, discount %, and installment text)
  if (priceTry === null) {
    const priceSelectors = [
      // Trendyol, Hepsiburada, N11
      '.prc-dsc',
      '.prc-slg',
      '.product-price-container .prc-dsc',
      '[data-test-id="price-current-price"]',
      '.newPrice ins',
      // Amazon (TR & Global)
      '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen',
      '#corePrice_feature_div .a-price .a-offscreen',
      '#priceblock_dealprice',
      '#priceblock_ourprice',
      '.a-price .a-offscreen',
      // Etsy
      '[data-buy-box-region="price"] .wt-text-title-larger',
      '[data-buy-box-region="price"] .currency-value',
      '.wt-text-title-larger .currency-value',
      // WooCommerce / Ticimax / Custom
      '.price ins .woocommerce-Price-amount',
      '.woocommerce-Price-amount',
      '.spanFiyat',
      '.indirimliFiyat',
      '.product-price-new',
      '[itemprop="price"]',
      '.product-price',
      '.price',
    ];

    for (const sel of priceSelectors) {
      for (const el of Array.from(doc.querySelectorAll(sel))) {
        try {
          if (el.closest(SKIP_PRICE_ANCESTOR_SELECTOR)) continue;
        } catch {
          // Ignore
        }
        const raw = el.getAttribute('content') || el.textContent || '';
        if (/(%|taksit|ay\s*x|\bx\b\s*\d|per\s+month|\/mo\b)/i.test(raw)) continue;
        const parsed = parseTurkishPrice(raw);
        if (parsed !== null) {
          priceTry = parsed;
          const detectedCurr = detectCurrencyFromText(
            el.closest('[data-buy-box-region="price"]')?.textContent || raw,
          );
          if (detectedCurr) currency = detectedCurr;
          break;
        }
      }
      if (priceTry !== null) break;
    }
  }

  // Amazon split whole + fraction fallback when .a-offscreen is empty
  if (priceTry === null) {
    const whole = doc.querySelector('.a-price .a-price-whole')?.textContent?.replace(/[^\d]/g, '') ?? '';
    const frac = doc.querySelector('.a-price .a-price-fraction')?.textContent?.replace(/[^\d]/g, '') ?? '';
    if (whole) {
      const parsed = Number(frac ? `${whole}.${frac}` : whole);
      if (Number.isFinite(parsed) && parsed > 0) {
        priceTry = parsed;
        const sym = doc.querySelector('.a-price .a-price-symbol')?.textContent ?? '';
        const detectedCurr = detectCurrencyFromText(sym);
        if (detectedCurr) currency = detectedCurr;
      }
    }
  }

  // Extract SKU / ASIN / Listing ID / Stock / Rating / Trust signals for Product Check-Up
  const rawSku =
    (typeof jsonLd?.sku === 'string' && jsonLd.sku) ||
    (typeof jsonLd?.gtin13 === 'string' && jsonLd.gtin13) ||
    (typeof jsonLd?.mpn === 'string' && jsonLd.mpn) ||
    doc.querySelector('[itemprop="sku"]')?.getAttribute('content') ||
    doc.querySelector('[itemprop="sku"]')?.textContent ||
    doc.querySelector('input#ASIN')?.getAttribute('value') ||
    doc.querySelector('[data-asin]')?.getAttribute('data-asin') ||
    pageUrl.match(/\/dp\/([A-Z0-9]{10})/i)?.[1] ||
    pageUrl.match(/\/gp\/product\/([A-Z0-9]{10})/i)?.[1] ||
    pageUrl.match(/etsy\.com\/(?:[a-z]{2}\/)?listing\/(\d+)/i)?.[1] ||
    '';
  const sku = rawSku.trim().slice(0, 60) || undefined;

  let inStock: boolean | undefined;
  const avail = typeof firstOffer?.availability === 'string' ? firstOffer.availability : '';
  if (/InStock|LimitedAvailability|OnlineOnly/i.test(avail)) inStock = true;
  else if (/OutOfStock|SoldOut|Discontinued/i.test(avail)) inStock = false;
  if (inStock === undefined) {
    const availDom = (doc.querySelector('#availability')?.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (/(currently\s+unavailable|out\s+of\s+stock|sold\s+out|stokta\s+yok|tükendi|derzeit\s+nicht\s+verfügbar)/i.test(availDom)) {
      inStock = false;
    } else if (/(in\s+stock|stokta|auf\s+lager|only\s+\d+\s+left)/i.test(availDom)) {
      inStock = true;
    }
  }
  if (inStock === undefined && /etsy\.com/i.test(pageUrl)) {
    const etsyStock = doc.body?.textContent ?? '';
    if (/(sold\s+out|sorry,\s+this\s+item\s+is\s+sold\s+out)/i.test(etsyStock)) inStock = false;
    else if (/(only\s+\d+\s+(?:left|available)|in\s+stock|add\s+to\s+cart)/i.test(etsyStock)) inStock = true;
  }

  let rating: number | undefined;
  let reviewCount: number | undefined;
  const agg = jsonLd?.aggregateRating as { ratingValue?: unknown; reviewCount?: unknown; ratingCount?: unknown } | undefined;
  if (agg && typeof agg === 'object') {
    const rv = Number(String(agg.ratingValue ?? '').replace(',', '.'));
    if (Number.isFinite(rv) && rv >= 0 && rv <= 5) rating = rv;
    const rc = Number(agg.reviewCount ?? agg.ratingCount ?? NaN);
    if (Number.isFinite(rc) && rc >= 0) reviewCount = Math.round(rc);
  }
  // Amazon DOM rating / reviewCount fallback
  if (rating === undefined) {
    const acrText =
      doc.querySelector('#acrPopover')?.getAttribute('title') ||
      doc.querySelector('#acrPopover .a-icon-alt')?.textContent ||
      doc.querySelector('[data-hook="rating-out-of-text"]')?.textContent ||
      doc.querySelector('input[name="rating"]')?.getAttribute('value') ||
      '';
    const rvMatch = acrText.match(/\b([1-5](?:[.,]\d)?)\b/);
    if (rvMatch) {
      const rv = Number(rvMatch[1]!.replace(',', '.'));
      if (Number.isFinite(rv) && rv >= 1 && rv <= 5) rating = rv;
    }
  }
  if (reviewCount === undefined) {
    const rcText =
      doc.querySelector('#acrCustomerReviewText')?.textContent ||
      doc.querySelector('[data-hook="total-review-count"]')?.textContent ||
      '';
    const rcDigits = rcText.replace(/[^\d]/g, '');
    if (rcDigits) {
      const rc = Number(rcDigits);
      if (Number.isFinite(rc) && rc >= 0) reviewCount = rc;
    }
  }

  const bodyTextSample = (doc.body?.textContent ?? '').slice(0, 50_000).toLowerCase();
  const hasReturnPolicy =
    /(iade|değişim|cayma|garanti\s*süresi|koşulsuz\s*iade|free\s*return|returns?\s*(&|and)?\s*exchange|returns?\s*accepted|returnable|refund|money\s*back|rückgabe)/i.test(
      bodyTextSample,
    );
  const hasShippingInfo =
    /(kargo|teslimat|gönderim|aynı\s*gün\s*kargo|free\s*shipping|free\s*delivery|shipping|delivery|ships\s*from|dispatches\s*from|estimated\s*arrival|versand)/i.test(
      bodyTextSample,
    );

  // Image resolution audit — shares exact same unified collector as product.images so counts always match
  const marketplace = detectMarketplaceFromUrl(pageUrl);
  const profile = PROFILES[marketplace];
  const { urls: unifiedUrls, domDimsByKey } = collectUnifiedProductImageUrls(
    doc,
    pageUrl,
    profile.images,
    jsonLd,
    12,
  );
  const inferHdFromUrl = (url: string): boolean => {
    if (/etsystatic\.com\/.*\/il_(?:fullxfull|1588xN|1140xN)\./i.test(url)) return true;
    if (/(?:media-amazon\.com|ssl-images-amazon\.com|images-amazon\.com)\/.*\._SL(?:1000|1200|1500|2000)_/i.test(url)) {
      return true;
    }
    return false;
  };

  const imageAudits: ImageResolutionAudit[] = unifiedUrls.map((url) => {
    const dims = domDimsByKey.get(canonicalImageKey(url)) ?? { w: 0, h: 0 };
    const { w, h } = dims;
    const urlIsHd = inferHdFromUrl(url);
    let status: ImageResolutionAudit['status'] = 'UNKNOWN';
    let note = 'Boyut henüz yüklenmedi (görseli büyütünce netleşir)';
    if (w >= 800 || h >= 800) {
      status = 'HD';
      note = 'Yüksek çözünürlük — mobil ve yakınlaştırma için ideal';
    } else if (urlIsHd) {
      status = 'HD';
      note = 'HD kaynak URL doğrulandı (sayfada küçük önizleme gösteriliyor)';
      return { url, width: 0, height: 0, status, note };
    } else if (w > 0 && h > 0) {
      status = 'LOW_RES';
      note = 'Düşük çözünürlük (< 800px) — mobilde bulanık görünebilir';
    }
    return { url, width: w, height: h, status, note };
  });

  // Visible & structured reviews and customer questions (Trendyol, N11, Hepsiburada, Amazon TR, custom stores)
  const reviewSelectors = [
    // Trendyol
    '.comment-text',
    '.rnr-com-tx',
    '.rnr-com-w p',
    '.pr-rnr-com',
    '[class*="review-comment"]',
    '[class*="comment-text"]',
    '[data-testid*="comment-text"]',
    '[data-testid*="review-text"]',
    '.qna-item-question',
    '.qna-item',
    '[class*="question-text"]',
    '[class*="qna-item"]',
    // N11
    '.unf-p-rev-comment',
    '.commentBox p',
    '.commentContent',
    '.proComment',
    '.unf-p-qa-item',
    '.qa-item',
    '.proQuestion',
    '[class*="rev-comment"]',
    '[class*="comment-content"]',
    // Hepsiburada
    '[class*="hermes-ReviewCard"] span[itemprop="description"]',
    '[class*="ReviewCard-module"] span',
    '[class*="ReviewCard"] p',
    // Amazon (TR & Global)
    '[data-hook="review-body"] span',
    '[data-hook="review-body"]',
    '.review-text-content span',
    '.askTeaserQuestions span',
    // Etsy
    '[data-review-region] .wt-content-toggle--truncated-inline-multi p',
    '[data-review-region] p',
    '[data-testid="review-text"]',
    '[id^="review-preview-toggle-"]',
    // Schema.org & common store apps (Judge.me, Stamped, WooCommerce)
    '[itemprop="reviewBody"]',
    '.review-text',
    '.customer-review',
    '.comment-content',
    '.jdgm-rev__body',
    '.stamped-review-content-body',
    '.wcpr-review-content',
    '.comment_container .description',
  ];

  const reviewSet = new Set<string>();

  // 1. Explicit marketplace & app selectors
  for (const sel of reviewSelectors) {
    try {
      for (const el of Array.from(doc.querySelectorAll(sel))) {
        const txt = el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
        if (isCleanReviewText(txt)) {
          reviewSet.add(txt);
        }
        if (reviewSet.size >= 25) break;
      }
    } catch {
      // Ignore invalid selector in older DOM engines
    }
    if (reviewSet.size >= 25) break;
  }

  // 2. JSON-LD Product.review (works even before scrolling down or opening tabs!)
  if (reviewSet.size < 25) {
    for (const r of getJsonLdReviews(jsonLd)) {
      reviewSet.add(r);
      if (reviewSet.size >= 25) break;
    }
  }

  // 3. Semantic container/heading fallback when CSS class names changed
  if (reviewSet.size < 3) {
    for (const r of extractSemanticReviewsFallback(doc)) {
      reviewSet.add(r);
      if (reviewSet.size >= 25) break;
    }
  }

  return {
    pageUrl,
    platformLabel,
    dataSources,
    priceTry,
    currency,
    sku,
    inStock,
    rating,
    reviewCount,
    hasReturnPolicy,
    hasShippingInfo,
    otherSellers: extractOtherSellersFromDocument(doc, pageUrl, jsonLd),
    similarProducts: extractSimilarProductsFromDocument(
      doc,
      pageUrl,
      doc.querySelector('h1')?.textContent?.trim(),
    ),
    imageAudits,
    reviewsAndQuestions: Array.from(reviewSet),
  };
}
