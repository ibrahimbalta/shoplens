import { describe, expect, it, vi } from 'vitest';
import {
  FREE_DAILY_AUDIT_LIMIT,
  LICENSE_VERIFY_TTL_MS,
  activateLicense,
  getEffectiveDailyCount,
  getPlanDisplayLabel,
  hasProAccess,
  isLicenseCacheStale,
  isValidLicenseCodeFormat,
  normalizeLicenseCode,
  verifyLicense,
  type StoredLicenseState,
} from './license';

const SAMPLE_PRO: StoredLicenseState = {
  code: 'SL-PRO-AB23-CD45',
  plan: 'PRO',
  status: 'ACTIVE',
  maxDevices: 1,
  activeDevices: 1,
  verifiedAt: new Date('2026-12-20T12:00:00Z').toISOString(),
};

describe('license helpers', () => {
  it('normalizes and validates license code format', () => {
    expect(normalizeLicenseCode('  sl-pro-ab23-cd45  ')).toBe('SL-PRO-AB23-CD45');
    expect(isValidLicenseCodeFormat('sl-pro-ab23-cd45')).toBe(true);
    expect(isValidLicenseCodeFormat('SL-TEAM-99XX-AA11')).toBe(true);
    expect(isValidLicenseCodeFormat('INVALID-CODE')).toBe(false);
    expect(isValidLicenseCodeFormat('SL-FREE-1234-5678')).toBe(false);
  });

  it('evaluates pro access and labels accurately', () => {
    expect(hasProAccess(null)).toBe(false);
    expect(getPlanDisplayLabel(null)).toBe('ÜCRETSİZ');
    expect(hasProAccess(SAMPLE_PRO)).toBe(true);
    expect(getPlanDisplayLabel(SAMPLE_PRO)).toBe('PRO');
    expect(hasProAccess({ ...SAMPLE_PRO, plan: 'TEAM', maxDevices: 5 })).toBe(true);
    expect(getPlanDisplayLabel({ ...SAMPLE_PRO, plan: 'TEAM', maxDevices: 5 })).toBe('EKİP');
    expect(hasProAccess({ ...SAMPLE_PRO, status: 'REVOKED' })).toBe(false);
    expect(getPlanDisplayLabel({ ...SAMPLE_PRO, status: 'REVOKED' })).toBe('ÜCRETSİZ');
  });

  it('checks 7-day verification TTL cache properly', () => {
    const verifiedAtMs = Date.parse(SAMPLE_PRO.verifiedAt);
    expect(isLicenseCacheStale(SAMPLE_PRO, verifiedAtMs + 1000)).toBe(false);
    expect(isLicenseCacheStale(SAMPLE_PRO, verifiedAtMs + LICENSE_VERIFY_TTL_MS - 1000)).toBe(false);
    expect(isLicenseCacheStale(SAMPLE_PRO, verifiedAtMs + LICENSE_VERIFY_TTL_MS)).toBe(true);
    expect(isLicenseCacheStale({ ...SAMPLE_PRO, verifiedAt: 'invalid' })).toBe(true);
  });

  it('resets daily free audit usage when date rolls over', () => {
    expect(FREE_DAILY_AUDIT_LIMIT).toBe(5);
    expect(getEffectiveDailyCount({ date: '2026-12-23', count: 3 }, '2026-12-23')).toBe(3);
    expect(getEffectiveDailyCount({ date: '2026-12-22', count: 5 }, '2026-12-23')).toBe(0);
    expect(getEffectiveDailyCount(null, '2026-12-23')).toBe(0);
  });

  it('activates a valid code via API', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          code: 'SL-PRO-AB23-CD45',
          plan: 'PRO',
          status: 'ACTIVE',
          maxDevices: 1,
          activeDevices: 1,
          verifiedAt: '2026-12-23T12:00:00Z',
        }),
        { status: 200 },
      ),
    );
    const res = await activateLicense(
      'sl-pro-ab23-cd45',
      'sl_dev_12345678',
      'https://example.test',
      mockFetch as unknown as typeof fetch,
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.license.plan).toBe('PRO');
      expect(res.license.activeDevices).toBe(1);
    }
  });

  it('rejects malformed code without hitting network', async () => {
    const mockFetch = vi.fn();
    const res = await activateLicense(
      'bad',
      'sl_dev_12345678',
      'https://example.test',
      mockFetch as unknown as typeof fetch,
    );
    expect(res.ok).toBe(false);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('invalidates cached license on 403 revoked response, keeps on network error', async () => {
    const revokedFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: false, valid: false, error: 'İptal edildi.' }), {
        status: 403,
      }),
    );
    const revokedRes = await verifyLicense(
      SAMPLE_PRO,
      'sl_dev_12345678',
      'https://example.test',
      revokedFetch as unknown as typeof fetch,
    );
    expect(revokedRes.ok).toBe(false);
    if (!revokedRes.ok) expect(revokedRes.invalidated).toBe(true);

    const offlineFetch = vi.fn().mockRejectedValue(new Error('network down'));
    const offlineRes = await verifyLicense(
      SAMPLE_PRO,
      'sl_dev_12345678',
      'https://example.test',
      offlineFetch as unknown as typeof fetch,
    );
    expect(offlineRes.ok).toBe(false);
    if (!offlineRes.ok) expect(offlineRes.invalidated).toBe(false);
  });
});
