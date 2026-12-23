import type { Config, Context } from '@netlify/functions';
import {
  LICENSE_CODE_RELAXED_REGEX,
  getLicenseStore,
  getPublicCorsHeaders,
  jsonResponse,
  licenseStorageKey,
  normalizeLicenseCode,
  optionsResponse,
  parseJsonBody,
  sanitizeShortText,
  type LicenseRecord,
} from './license-lib.mts';

interface VerifyBody {
  code?: unknown;
  deviceId?: unknown;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export default async (req: Request, _context: Context): Promise<Response> => {
  const cors = getPublicCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return optionsResponse(cors);
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Yalnızca POST isteği desteklenir.' }, 405, cors);
  }

  const body = await parseJsonBody<VerifyBody>(req);
  if (!body) {
    return jsonResponse({ ok: false, valid: false, error: 'Geçersiz istek gövdesi.' }, 400, cors);
  }

  const code = normalizeLicenseCode(typeof body.code === 'string' ? body.code : '');
  const deviceId = sanitizeShortText(body.deviceId, 128);

  if (!LICENSE_CODE_RELAXED_REGEX.test(code) || deviceId.length < 8) {
    return jsonResponse(
      { ok: false, valid: false, error: 'Geçersiz lisans veya cihaz bilgisi.' },
      400,
      cors,
    );
  }

  try {
    const store = getLicenseStore();
    const key = licenseStorageKey(code);
    const record = (await store.get(key, { type: 'json' })) as LicenseRecord | null;

    if (!record) {
      return jsonResponse(
        {
          ok: false,
          valid: false,
          reason: 'NOT_FOUND',
          error: 'Lisans anahtarı bulunamadı.',
        },
        404,
        cors,
      );
    }

    if (record.status !== 'ACTIVE') {
      return jsonResponse(
        {
          ok: false,
          valid: false,
          reason: 'REVOKED',
          status: record.status,
          error: 'Bu lisans anahtarı iptal edilmiş.',
        },
        403,
        cors,
      );
    }

    const device = record.devices.find((d) => d.deviceId === deviceId);
    if (!device) {
      return jsonResponse(
        {
          ok: false,
          valid: false,
          reason: 'DEVICE_NOT_REGISTERED',
          error: 'Bu cihaz lisansınıza kayıtlı değil veya sıfırlandı. Lütfen lisansı yeniden aktif edin.',
        },
        403,
        cors,
      );
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const lastSeenMs = Date.parse(device.lastSeenAt || '');
    if (!Number.isFinite(lastSeenMs) || nowMs - lastSeenMs > ONE_DAY_MS) {
      device.lastSeenAt = nowIso;
      record.updatedAt = nowIso;
      await store.setJSON(key, record);
    }

    return jsonResponse(
      {
        ok: true,
        valid: true,
        code: record.code,
        plan: record.plan,
        status: record.status,
        maxDevices: record.maxDevices,
        activeDevices: record.devices.length,
        verifiedAt: nowIso,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error('license-verify error:', err);
    return jsonResponse(
      { ok: false, valid: false, error: 'Doğrulama servisi geçici olarak erişilemez.' },
      500,
      cors,
    );
  }
};

export const config: Config = {
  path: '/api/license/verify',
};
