import type { Config, Context } from '@netlify/functions';
import {
  KEY_PREFIX,
  LICENSE_CODE_RELAXED_REGEX,
  generateLicenseCode,
  getAdminCorsHeaders,
  getLicenseStore,
  getMaxDevicesForPlan,
  jsonResponse,
  licenseStorageKey,
  normalizeLicenseCode,
  optionsResponse,
  parseJsonBody,
  sanitizeShortText,
  verifyAdminRequest,
  type LicensePlan,
  type LicenseRecord,
} from './license-lib.mts';

interface AdminPostBody {
  action?: unknown;
  plan?: unknown;
  code?: unknown;
  buyerEmail?: unknown;
  note?: unknown;
  count?: unknown;
}

async function listAllLicenses(): Promise<LicenseRecord[]> {
  const store = getLicenseStore();
  const { blobs } = await store.list({ prefix: KEY_PREFIX });
  const records: LicenseRecord[] = [];

  const batchSize = 20;
  for (let i = 0; i < blobs.length; i += batchSize) {
    const slice = blobs.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map((b) => store.get(b.key, { type: 'json' }) as Promise<LicenseRecord | null>),
    );
    for (const r of results) {
      if (r && r.code) records.push(r);
    }
  }

  records.sort((a, b) => Date.parse(b.createdAt || '') - Date.parse(a.createdAt || ''));
  return records;
}

function buildStats(records: LicenseRecord[]) {
  let active = 0;
  let revoked = 0;
  let proCount = 0;
  let teamCount = 0;
  let totalDevices = 0;

  for (const r of records) {
    if (r.status === 'ACTIVE') active++;
    else revoked++;
    if (r.plan === 'TEAM') teamCount++;
    else proCount++;
    totalDevices += Array.isArray(r.devices) ? r.devices.length : 0;
  }

  return {
    total: records.length,
    active,
    revoked,
    proCount,
    teamCount,
    totalDevices,
  };
}

export default async (req: Request, _context: Context): Promise<Response> => {
  const cors = getAdminCorsHeaders(req);

  if (req.method === 'OPTIONS') {
    return optionsResponse(cors);
  }

  const auth = verifyAdminRequest(req);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status ?? 401, cors);
  }

  try {
    if (req.method === 'GET') {
      const licenses = await listAllLicenses();
      return jsonResponse(
        {
          ok: true,
          stats: buildStats(licenses),
          licenses,
        },
        200,
        cors,
      );
    }

    if (req.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Desteklenmeyen HTTP yöntemi.' }, 405, cors);
    }

    const body = await parseJsonBody<AdminPostBody>(req);
    if (!body) {
      return jsonResponse({ ok: false, error: 'Geçersiz istek gövdesi.' }, 400, cors);
    }

    const action = typeof body.action === 'string' ? body.action.trim() : '';
    const store = getLicenseStore();
    const now = new Date().toISOString();

    if (action === 'create') {
      const plan: LicensePlan = body.plan === 'TEAM' ? 'TEAM' : 'PRO';
      const rawCount = typeof body.count === 'number' ? Math.floor(body.count) : 1;
      const count = Math.min(10, Math.max(1, Number.isFinite(rawCount) ? rawCount : 1));
      const buyerEmail = sanitizeShortText(body.buyerEmail, 120);
      const note = sanitizeShortText(body.note, 200);
      const maxDevices = getMaxDevicesForPlan(plan);

      const created: LicenseRecord[] = [];
      for (let i = 0; i < count; i++) {
        let code = '';
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = generateLicenseCode(plan);
          const existing = await store.get(licenseStorageKey(candidate), { type: 'json' });
          if (!existing) {
            code = candidate;
            break;
          }
        }
        if (!code) {
          return jsonResponse({ ok: false, error: 'Benzersiz kod üretilemedi.' }, 500, cors);
        }

        const record: LicenseRecord = {
          code,
          plan,
          maxDevices,
          status: 'ACTIVE',
          buyerEmail,
          note,
          createdAt: now,
          updatedAt: now,
          devices: [],
        };
        await store.setJSON(licenseStorageKey(code), record);
        created.push(record);
      }

      return jsonResponse({ ok: true, created }, 201, cors);
    }

    const code = normalizeLicenseCode(typeof body.code === 'string' ? body.code : '');
    if (!LICENSE_CODE_RELAXED_REGEX.test(code)) {
      return jsonResponse({ ok: false, error: 'Geçersiz lisans kodu.' }, 400, cors);
    }

    const key = licenseStorageKey(code);

    if (action === 'delete') {
      await store.delete(key);
      return jsonResponse({ ok: true, deleted: code }, 200, cors);
    }

    const record = (await store.get(key, { type: 'json' })) as LicenseRecord | null;
    if (!record) {
      return jsonResponse({ ok: false, error: 'Lisans bulunamadı.' }, 404, cors);
    }

    if (action === 'revoke') {
      record.status = 'REVOKED';
    } else if (action === 'restore') {
      record.status = 'ACTIVE';
    } else if (action === 'reset-devices') {
      record.devices = [];
    } else if (action === 'update-note') {
      record.buyerEmail = sanitizeShortText(body.buyerEmail, 120);
      record.note = sanitizeShortText(body.note, 200);
    } else {
      return jsonResponse({ ok: false, error: 'Bilinmeyen işlem.' }, 400, cors);
    }

    record.updatedAt = now;
    await store.setJSON(key, record);
    return jsonResponse({ ok: true, license: record }, 200, cors);
  } catch (err) {
    console.error('license-admin error:', err);
    return jsonResponse({ ok: false, error: 'Yönetici işlemi sırasında hata oluştu.' }, 500, cors);
  }
};

export const config: Config = {
  path: '/api/license/admin',
};
