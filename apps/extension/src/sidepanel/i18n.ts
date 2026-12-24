import type { AuditCategory, ProductSector } from '@shoplens/shared';

export type UiLang = 'tr' | 'en';

export function tr(lang: UiLang, turkish: string, english: string): string {
  return lang === 'en' ? english : turkish;
}

export const PRODUCT_SECTOR_LABELS_EN: Record<ProductSector, string> = {
  ELECTRONICS: 'Electronics',
  COSMETICS: 'Cosmetics & Care',
  SHOES: 'Shoes',
  BAGS: 'Bags',
  WATCH_JEWELRY: 'Watches & Jewelry',
  PETSHOP: 'Pet Supplies',
  HOME_FURNITURE: 'Home & Furniture',
  APPAREL: 'Apparel',
  BABY_TOYS: 'Baby & Toys',
  FOOD_SUPPLEMENT: 'Food & Care / Cleaning',
  BOOKS_STATIONERY: 'Books & Stationery',
  AUTO_HARDWARE: 'Auto & Hardware',
  GENERAL: 'General E-Commerce',
};

export const AUDIT_CATEGORY_LABELS_EN: Record<AuditCategory, string> = {
  A_TITLE_DESC_CONSISTENCY: 'Title & Description Consistency',
  B_IMAGE_TEXT_CONSISTENCY: 'Image & Text Consistency',
  C_DIMENSION_TECH_MISMATCH: 'Dimension & Tech Spec Mismatch',
  D_VARIANT_ERROR: 'Variant Error',
  E_MISSING_ATTRIBUTES: 'Missing Product Attributes',
  F_MISLEADING_EXPECTATION: 'Misleading Expectation',
  G_CATEGORY_MISMATCH: 'Category Mismatch',
  H_DESCRIPTION_AMBIGUITY: 'Description Ambiguity',
  I_CONFLICTING_TECH_SPECS: 'Conflicting Tech Specs',
};

export function translateSectorLabel(
  lang: UiLang,
  sector: ProductSector | undefined,
  turkishLabel: string,
): string {
  if (lang === 'en' && sector && PRODUCT_SECTOR_LABELS_EN[sector]) {
    return PRODUCT_SECTOR_LABELS_EN[sector];
  }
  return turkishLabel;
}

export function translateAuditCategory(
  lang: UiLang,
  category: AuditCategory,
  turkishLabels: Record<AuditCategory, string>,
): string {
  if (lang === 'en') {
    return AUDIT_CATEGORY_LABELS_EN[category] || turkishLabels[category];
  }
  return turkishLabels[category];
}

export function translatePlanBadge(lang: UiLang, badge: string): string {
  if (lang !== 'en') return badge;
  if (badge === 'ÜCRETSİZ') return 'FREE';
  if (badge === 'EKİP') return 'TEAM';
  return badge;
}

export function translateCheckupStatus(
  lang: UiLang,
  status: 'ok' | 'warn' | 'fail',
): string {
  if (lang === 'en') {
    return status === 'ok' ? 'OK' : status === 'warn' ? 'IMPROVE' : 'MISSING';
  }
  return status === 'ok' ? 'TAMAM' : status === 'warn' ? 'GELİŞTİR' : 'EKSİK';
}

export function translateImageNote(lang: UiLang, note: string): string {
  if (lang !== 'en') return note;
  if (note.includes('HD kaynak URL doğrulandı')) {
    return 'HD source URL verified (small thumbnail shown on page)';
  }
  if (note.includes('Yüksek çözünürlük')) {
    return 'High resolution — ideal for mobile & zoom';
  }
  if (note.includes('Düşük çözünürlük')) {
    return 'Low resolution (< 800px) — may look blurry on mobile';
  }
  if (note.includes('Boyut henüz yüklenmedi')) {
    return 'Dimensions not loaded yet (enlarge photo to verify)';
  }
  return note;
}

export function translateModeNote(lang: UiLang, note: string): string {
  if (lang !== 'en') return note;
  if (note.startsWith('Anlık Yerel Denetim Modu')) {
    return 'Instant Local Audit Mode (works offline without a server).';
  }
  if (note.includes('ile AI denetimi ve SEO önerisi tamamlandı')) {
    return note
      .replace('— yoğunluk nedeniyle yedek model', '— fallback model used due to load')
      .replace('ile AI denetimi ve SEO önerisi tamamlandı.', 'AI audit & SEO suggestions completed.');
  }
  if (note.startsWith('Yerel modda tamamlandı (AI atlandı:')) {
    return note.replace('Yerel modda tamamlandı (AI atlandı:', 'Completed in local mode (AI skipped:');
  }
  if (note.includes('Bulut AI Engine ile denetlendi')) {
    return 'Audited and saved with ShopLens Cloud AI Engine.';
  }
  return note;
}
