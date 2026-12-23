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

interface ActivateBody {
  code?: unknown;
  deviceId?: unknown;
  deviceLabel?: unknown;
}

export default async (req: Request, _context: Context): Promise<Response> => {
  const cors = getPublicCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return optionsResponse(cors);
  }
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Yalnızca POST isteği desteklenir.' }, 405, cors);
  }

  const body = await parseJsonBody<ActivateBody>(req);
  if (!body) {
    return jsonResponse({ ok: false, error: 'Geçersiz istek gövdesi.' }, 400, cors);
  }

  const code = normalizeLicenseCode(typeof body.code === 'string' ? body.code : '');
  const deviceId = sanitizeShortText(body.deviceId, 128);
  const deviceLabel = sanitizeShortText(body.deviceLabel, 80) || 'Chrome Tarayıcı';

  if (!LICENSE_CODE_RELAXED_REGEX.test(code)) {
    return jsonResponse(
      {
        ok: false,
        code: 'INVALID_FORMAT',
        error: 'Lisans formatı geçersiz. Örnek: SL-PRO-XXXX-XXXX',
      },
      400,
      cors,
    );
  }

  if (deviceId.length < 8) {
    return jsonResponse(
      { ok: false, code: 'INVALID_DEVICE', error: 'Geçersiz cihaz kimliği.' },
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
          code: 'NOT_FOUND',
          error: 'Bu lisans anahtarı bulunamadı. Lütfen kodu kontrol edin.',
        },
        404,
        cors,
      );
    }

    if (record.status !== 'ACTIVE') {
      return jsonResponse(
        {
          ok: false,
          code: 'REVOKED',
          error: 'Bu lisans anahtarı iptal edilmiş.',
        },
        403,
        cors,
      );
    }

    const now = new Date().toISOString();
    const existing = record.devices.find((d) => d.deviceId === deviceId);

    if (existing) {
      existing.lastSeenAt = now;
      if (deviceLabel) existing.label = deviceLabel;
    } else {
      if (record.devices.length >= record.maxDevices) {
        return jsonResponse(
          {
            ok: false,
            code: 'DEVICE_LIMIT',
            activeDevices: record.devices.length,
            maxDevices: record.maxDevices,
            error: `Bu lisans cihaz limitine ulaştı (${record.devices.length}/${record.maxDevices}). Başka bilgisayara taşımak için destek kanalından cihaz sıfırlama isteyin.`,
          },
          403,
          cors,
        );
      }
      record.devices.push({
        deviceId,
        label: deviceLabel,
        activatedAt: now,
        lastSeenAt: now,
      });
    }

    record.updatedAt = now;
    await store.setJSON(key, record);

    return jsonResponse(
      {
        ok: true,
        code: record.code,
        plan: record.plan,
        status: record.status,
        maxDevices: record.maxDevices,
        activeDevices: record.devices.length,
        verifiedAt: now,
      },
      200,
      cors,
    );
  } catch (err) {
    console.error('license-activate error:', err);
    return jsonResponse(
      { ok: false, error: 'Lisans servisi şu an yanıt veremiyor. Lütfen biraz sonra tekrar deneyin.' },
      500,
      cors,
    );
  }
};

export const config: Config = {
  path: '/api/license/activate',
};
