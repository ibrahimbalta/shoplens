import { describe, expect, it } from 'vitest';
import {
  buildComplaintPareto,
  calculateAdMetrics,
  calculateCashflowWorkingCapital,
  calculateStockReorder,
  checkRestrictedHealthClaims,
  comparePriceTiers,
} from './v18-tools';

describe('v1.8 mission-critical seller tools', () => {
  it('calculates break-even ROAS, ACOS, max CPC, and burning budget flag', () => {
    const res = calculateAdMetrics({
      salePrice: 1000,
      unitCost: 400,
      commissionPct: 20,
      withholdingPct: 1,
      serviceFeeTry: 10,
      shippingCost: 60,
      vatPct: 20,
      currentAdSpendPct: 25,
      conversionRatePct: 2,
    });
    // 1000 - 400 - 200 - 10 - 10 - 60 - 100(vat) = 220 -> ACOS 22%, ROAS 4.55
    expect(res.profitBeforeAdsTry).toBe(220);
    expect(res.breakEvenAcosPct).toBe(22);
    expect(res.breakEvenRoas).toBe(4.55);
    expect(res.maxCpcTry).toBe(4.4);
    expect(res.isBurningAdBudget).toBe(true);
  });

  it('compares shipping tier (barem) price jumps accurately', () => {
    const cmp = comparePriceTiers({
      priceA: 199,
      shippingA: 45,
      priceB: 215,
      shippingB: 75, // barem jumped +30 TL while price only went +16 TL!
      unitCost: 80,
      commissionPct: 20,
      adSpendPct: 5,
      withholdingPct: 1,
      serviceFeeTry: 8.99,
      vatPct: 10,
    });
    expect(cmp.profitB).toBeLessThan(cmp.profitA);
    expect(cmp.betterOption).toBe('A');
  });

  it('detects TR & EN restricted medical and absolute promise claims', () => {
    const tr = checkRestrictedHealthClaims('Egzama ve sedef hastalığı tedavi eder, kesin çözüm!');
    expect(tr.map((m) => m.phrase)).toContain('tedavi eder');
    expect(tr.map((m) => m.phrase)).toContain('kesin çözüm');

    const en = checkRestrictedHealthClaims('Clinically proven miracle cure — FDA approved');
    expect(en.map((m) => m.phrase)).toContain('fda approved');
    expect(en.map((m) => m.phrase)).toContain('clinically proven');

    expect(checkRestrictedHealthClaims('100% cotton towel 50x90 cm soft weave')).toHaveLength(0);
  });

  it('computes cashflow working capital tied up in marketplace payouts', () => {
    const cf = calculateCashflowWorkingCapital({
      monthlyUnits: 300,
      payoutDays: 21,
      unitCost: 150,
      shippingCost: 50,
      salePrice: 500,
      netProfitPerSale: 80,
    });
    expect(cf.monthlyCostOutlayTry).toBe(60000);
    expect(cf.capitalLockedTry).toBe(42000); // 60000 / 30 * 21
    expect(cf.monthlyRevenueTry).toBe(150000);
    expect(cf.monthlyNetProfitTry).toBe(24000);
  });

  it('ranks complaint Pareto percentages across TR and EN reviews', () => {
    const stats = buildComplaintPareto([
      'Çok küçük geldi, beden uymadı',
      'Arrived broken and cracked in shipping',
      'Kırık geldi paket çok zayıftı',
      'Renk görseldeki gibi değil',
    ]);
    expect(stats[0]?.id).toBe('damage');
    expect(stats[0]?.count).toBe(2);
    expect(stats.reduce((s, b) => s + b.pct, 0)).toBeGreaterThanOrEqual(98);
  });

  it('predicts stockout days, reorder urgency, and suggested order quantity', () => {
    const crit = calculateStockReorder({
      currentStock: 40,
      dailySales: 5,
      leadTimeDays: 10,
      safetyDays: 7,
    });
    expect(crit.daysUntilStockout).toBe(8);
    expect(crit.reorderInDays).toBe(-9);
    expect(crit.urgency).toBe('CRITICAL');
    expect(crit.suggestedOrderQty).toBe(195); // (10+30+7)*5 - 40
  });
});
