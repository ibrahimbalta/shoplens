/**
 * Shopier ödeme ve ürün bağlantılarını tek yerden yönetin.
 * Kendi Shopier ürün linklerinizi aşağıya veya apps/web/.env.local dosyasına ekleyin:
 *   NEXT_PUBLIC_SHOPIER_PRO_URL=https://www.shopier.com/ShowProductNew/products.php?id=XXXXXXX
 *   NEXT_PUBLIC_SHOPIER_TEAM_URL=https://www.shopier.com/ShowProductNew/products.php?id=YYYYYYY
 *   NEXT_PUBLIC_SHOPIER_STORE_URL=https://www.shopier.com/magazaadiniz
 */
export const SHOPIER_CONFIG = {
  storeUrl: process.env.NEXT_PUBLIC_SHOPIER_STORE_URL || 'https://www.shopier.com/chirmo',
  proUrl: process.env.NEXT_PUBLIC_SHOPIER_PRO_URL || 'https://www.shopier.com/chirmo/54581263',
  teamUrl: process.env.NEXT_PUBLIC_SHOPIER_TEAM_URL || 'https://www.shopier.com/chirmo/54581386',
};

export function getShopierCheckoutUrl(plan: 'pro' | 'team'): {
  href: string;
  isConfigured: boolean;
} {
  const raw = plan === 'pro' ? SHOPIER_CONFIG.proUrl : SHOPIER_CONFIG.teamUrl;
  const trimmed = raw.trim();
  if (trimmed && /^https:\/\/(www\.)?shopier\.com\//i.test(trimmed)) {
    return { href: trimmed, isConfigured: true };
  }
  return {
    href: SHOPIER_CONFIG.storeUrl,
    isConfigured: false,
  };
}
