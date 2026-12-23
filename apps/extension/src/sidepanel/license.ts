export const DEFAULT_LICENSE_API_BASE = 'https://shoplens-ext.netlify.app';
export const SHOPLENS_PRICING_URL = 'https://shoplens-ext.netlify.app/#fiyatlandirma';
export const LICENSE_VERIFY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const FREE_DAILY_AUDIT_LIMIT = 5;

export const LICENSE_STORAGE_KEY = 'shoplensLicense';
export const DEVICE_ID_STORAGE_KEY = 'shoplensDeviceId';
export const DAILY_USAGE_STORAGE_KEY = 'dailyAuditUsage';

export type PaidLicensePlan = 'PRO' | 'TEAM';

export interface StoredLicenseState {
  code: string;
  plan: PaidLicensePlan;
  status: 'ACTIVE' | 'REVOKED';
  maxDevices: number;
  activeDevices: number;
  verifiedAt: string;
}

export interface DailyAuditUsage {
  date: string;
  count: number;
}

export type LicenseActionResult =
  | { ok: true; license: StoredLicenseState }
  | { ok: false; error: string; invalidated?: boolean };

const LICENSE_FORMAT_REGEX = /^SL-(PRO|TEAM)-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export function normalizeLicenseCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidLicenseCodeFormat(raw: string): boolean {
  return LICENSE_FORMAT_REGEX.test(normalizeLicenseCode(raw));
}

export function hasProAccess(license: StoredLicenseState | null | undefined): boolean {
  if (!license) return false;
  return license.status === 'ACTIVE' && (license.plan === 'PRO' || license.plan === 'TEAM');
}

export function getPlanDisplayLabel(license: StoredLicenseState | null | undefined): string {
  if (!hasProAccess(license)) return 'ÜCRETSİZ';
  return license!.plan === 'TEAM' ? 'EKİP' : 'PRO';
}

export function isLicenseCacheStale(
  license: StoredLicenseState | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!license || license.status !== 'ACTIVE') return false;
  const verifiedMs = Date.parse(license.verifiedAt);
  if (!Number.isFinite(verifiedMs)) return true;
  return nowMs - verifiedMs >= LICENSE_VERIFY_TTL_MS;
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getEffectiveDailyCount(
  usage: DailyAuditUsage | null | undefined,
  today: string = getTodayKey(),
): number {
  if (!usage || usage.date !== today) return 0;
  return Math.max(0, Math.floor(usage.count));
}

export function generateRandomDeviceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sl_dev_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `sl_dev_${rand}`;
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Chrome Tarayıcı';
  const ua = navigator.userAgent || '';
  let os = 'Masaüstü';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';
  else if (/CrOS/i.test(ua)) os = 'ChromeOS';
  return `Chrome (${os})`;
}

export async function getOrCreateDeviceId(): Promise<string> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const res = await chrome.storage.local.get([DEVICE_ID_STORAGE_KEY]);
    const existing = res?.[DEVICE_ID_STORAGE_KEY];
    if (typeof existing === 'string' && existing.trim().length >= 8) {
      return existing.trim();
    }
    const created = generateRandomDeviceId();
    await chrome.storage.local.set({ [DEVICE_ID_STORAGE_KEY]: created });
    return created;
  }
  return generateRandomDeviceId();
}

export async function saveStoredLicense(license: StoredLicenseState | null): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
  if (license) {
    await chrome.storage.local.set({ [LICENSE_STORAGE_KEY]: license });
  } else {
    await chrome.storage.local.remove([LICENSE_STORAGE_KEY]);
  }
}

export async function activateLicense(
  rawCode: string,
  deviceId: string,
  apiBase: string = DEFAULT_LICENSE_API_BASE,
  fetchImpl: typeof fetch = fetch,
): Promise<LicenseActionResult> {
  const code = normalizeLicenseCode(rawCode);
  if (!isValidLicenseCodeFormat(code)) {
    return {
      ok: false,
      error: 'Lisans formatı geçersiz. Örnek: SL-PRO-XXXX-XXXX veya SL-TEAM-XXXX-XXXX',
    };
  }

  try {
    const res = await fetchImpl(`${apiBase.replace(/\/$/, '')}/api/license/activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        deviceId,
        deviceLabel: getDeviceLabel(),
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      code?: string;
      plan?: PaidLicensePlan;
      status?: 'ACTIVE' | 'REVOKED';
      maxDevices?: number;
      activeDevices?: number;
      verifiedAt?: string;
      error?: string;
    } | null;

    if (!res.ok || !data?.ok || (data.plan !== 'PRO' && data.plan !== 'TEAM')) {
      return {
        ok: false,
        error: data?.error || `Lisans etkinleştirilemedi (HTTP ${res.status}).`,
      };
    }

    return {
      ok: true,
      license: {
        code: data.code || code,
        plan: data.plan,
        status: data.status === 'REVOKED' ? 'REVOKED' : 'ACTIVE',
        maxDevices: typeof data.maxDevices === 'number' ? data.maxDevices : data.plan === 'TEAM' ? 5 : 1,
        activeDevices: typeof data.activeDevices === 'number' ? data.activeDevices : 1,
        verifiedAt: data.verifiedAt || new Date().toISOString(),
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Lisans sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
    };
  }
}

export async function verifyLicense(
  license: StoredLicenseState,
  deviceId: string,
  apiBase: string = DEFAULT_LICENSE_API_BASE,
  fetchImpl: typeof fetch = fetch,
): Promise<LicenseActionResult> {
  try {
    const res = await fetchImpl(`${apiBase.replace(/\/$/, '')}/api/license/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: license.code,
        deviceId,
      }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      valid?: boolean;
      code?: string;
      plan?: PaidLicensePlan;
      status?: 'ACTIVE' | 'REVOKED';
      maxDevices?: number;
      activeDevices?: number;
      verifiedAt?: string;
      reason?: string;
      error?: string;
    } | null;

    if (res.status === 403 || res.status === 404) {
      return {
        ok: false,
        invalidated: true,
        error: data?.error || 'Lisansınız artık bu cihaz için geçerli değil.',
      };
    }

    if (!res.ok || !data?.ok || !data.valid) {
      return {
        ok: false,
        invalidated: false,
        error: data?.error || 'Lisans doğrulama servisi geçici olarak yanıt veremedi.',
      };
    }

    return {
      ok: true,
      license: {
        code: data.code || license.code,
        plan: data.plan === 'TEAM' ? 'TEAM' : 'PRO',
        status: 'ACTIVE',
        maxDevices: typeof data.maxDevices === 'number' ? data.maxDevices : license.maxDevices,
        activeDevices: typeof data.activeDevices === 'number' ? data.activeDevices : license.activeDevices,
        verifiedAt: data.verifiedAt || new Date().toISOString(),
      },
    };
  } catch {
    return {
      ok: false,
      invalidated: false,
      error: 'Sunucuya erişilemedi; mevcut lisans önbellekten kullanılıyor.',
    };
  }
}
