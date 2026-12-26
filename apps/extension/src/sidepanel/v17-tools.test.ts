import { describe, expect, it } from 'vitest';
import {
  analyzeSearchOpportunity,
  buildImageShotChecklist,
  calculateCampaignDiscount,
  generateCustomerReplyLocal,
  removeCostProfile,
  upsertCostProfile,
} from './v17-tools';

describe('v1.7 growth tools', () => {
  it('analyzes search listing keywords, median price, and entry opportunity', () => {
    const report = analyzeSearchOpportunity([
      { marketplace: 'TRENDYOL', title: 'Paslanmaz Çelik Termos 500 ml Siyah', priceTry: 400, rating: 3.8, imageUrl: 'https://a/1.jpg' },
      { marketplace: 'TRENDYOL', title: 'Çelik Termos Vakumlu Bardak', priceTry: 500, rating: 4.0 },
      { marketplace: 'TRENDYOL', title: 'Outdoor Çelik Termos 1000 ml', priceTry: 600, rating: 4.7, imageUrl: 'https://a/3.jpg' },
      { marketplace: 'TRENDYOL', title: 'Termos Kılıflı Taşıma', priceTry: 700, rating: 4.1, imageUrl: 'https://a/4.jpg' },
    ]);
    expect(report.totalListings).toBe(4);
    expect(report.medianPrice).toBe(550);
    expect(report.lowRatingCount).toBe(3);
    expect(report.missingImageCount).toBe(1);
    expect(report.topKeywords[0]?.word).toBe('termos');
    expect(report.topKeywords[0]?.count).toBe(4);
    expect(report.opportunityScore).toBeGreaterThanOrEqual(65);
  });

  it('simulates campaign discount profit, loss badge, and required volume multiplier', () => {
    const res = calculateCampaignDiscount({
      salePrice: 500,
      discountPct: 20,
      unitCost: 220,
      commissionPct: 20,
      adSpendPct: 5,
      withholdingPct: 1,
      serviceFeeTry: 8.99,
      shippingCost: 60,
      vatPct: 20,
      baselineNetProfit: 90,
    });
    expect(res.discountedPrice).toBe(400);
    expect(res.newNetProfit).toBeLessThan(0);
    expect(res.status).toBe('LOSS');
    expect(res.requiredVolumeMultiplier).toBeNull();

    const safe = calculateCampaignDiscount({
      salePrice: 1000,
      discountPct: 10,
      unitCost: 250,
      commissionPct: 15,
      adSpendPct: 5,
      withholdingPct: 1,
      serviceFeeTry: 8.99,
      shippingCost: 60,
      vatPct: 20,
      baselineNetProfit: 350,
    });
    expect(safe.discountedPrice).toBe(900);
    expect(safe.status).toBe('SAFE');
    expect(safe.requiredVolumeMultiplier).toBeGreaterThan(1);
  });

  it('builds localized shot checklists and customer replies', () => {
    const shots = buildImageShotChecklist(2, 6, 'BAGS', 'tr');
    expect(shots.gapNote).toContain('4 adet daha fazla');
    expect(shots.shotIdeas).toHaveLength(3);

    const trReply = generateCustomerReplyLocal('Kalıbı dar mı?', 'Pamuklu Tişört', 'tr');
    expect(trReply).toContain('ölçü tablosu');
    const enReply = generateCustomerReplyLocal('When does it ship?', 'Ceramic Mug', 'en');
    expect(enReply).toContain('tracking');
  });

  it('saves, updates by name, and deletes cost profiles', () => {
    let list = upsertCostProfile([], {
      name: 'Çelik Termos 500ml',
      unitCost: 180,
      commissionPct: 20,
      shippingCost: 60,
      returnCost: 130,
      returnRatePct: 8,
      adSpendPct: 7,
      serviceFeeTry: 8.99,
      withholdingPct: 1,
      vatPct: 20,
      desiL: 20,
      desiW: 10,
      desiH: 10,
      desiKg: 0.4,
    });
    expect(list).toHaveLength(1);
    list = upsertCostProfile(list, { ...list[0]!, name: 'çelik termos 500ml', unitCost: 195 });
    expect(list).toHaveLength(1);
    expect(list[0]!.unitCost).toBe(195);
    list = removeCostProfile(list, list[0]!.id);
    expect(list).toHaveLength(0);
  });
});
