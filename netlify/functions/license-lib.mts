import { getStore } from '@netlify/blobs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export type LicensePlan = 'PRO' | 'TEAM';
export type LicenseStatus = 'ACTIVE' | 'REVOKED';

export interface LicenseDevice {
  deviceId: string;
  label: string;
  activatedAt: string;
  lastSeenAt: string;
}

export interface LicenseRecord {
  code: string;
  plan: LicensePlan;
  maxDevices: number;
  status: LicenseStatus;
  buyerEmail: string;
  note: string;
  createdAt: string;
  updatedAt: string;
  devices: LicenseDevice[];
}

export const STORE_NAME = 'shoplens-licenses';
export const KEY_PREFIX = 'licenses/';
export const LICENSE_CODE_REGEX = /^SL-(PRO|TEAM)-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
export const LICENSE_CODE_RELAXED_REGEX = /^SL-(PRO|TEAM)-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function getLicenseStore() {
  return getStore({
    name: STORE_NAME,
    consistency: 'strong',
  });
}

export function licenseStorageKey(code: string): string {
  return `${KEY_PREFIX}${normalizeLicenseCode(code)}`;
}

export function normalizeLicenseCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function getMaxDevicesForPlan(plan: LicensePlan): number {
  return plan === 'TEAM' ? 5 : 1;
}

function randomChunk(length: number): string {
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i]! % CODE_ALPHABET.length];
  }
  return out;
}

export function generateLicenseCode(plan: LicensePlan): string {
  return `SL-${plan}-${randomChunk(4)}-${randomChunk(4)}`;
}

export function sanitizeShortText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export function getPublicCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowOrigin =
    origin.startsWith('chrome-extension://') ||
    origin === 'https://shoplens-ext.netlify.app' ||
    origin === 'http://localhost:3001'
      ? origin
      : 'https://shoplens-ext.netlify.app';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function getAdminCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowOrigin =
    origin === 'https://shoplens-ext.netlify.app' || origin === 'http://localhost:3001'
      ? origin
      : 'https://shoplens-ext.netlify.app';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
    'Access-Control-Max-Age': '3600',
    Vary: 'Origin',
  };
}

export function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

export function optionsResponse(corsHeaders: Record<string, string>): Response {
  return new Response(null, {
    status: 204,
    headers: corsHeaders,
  });
}

export async function parseJsonBody<T = Record<string, unknown>>(req: Request): Promise<T | null> {
  try {
    const parsed = (await req.json()) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function verifyAdminRequest(req: Request): {
  ok: boolean;
  status?: number;
  error?: string;
} {
  const configured = (Netlify.env.get('SHOPLENS_ADMIN_KEY') || '').trim();
  if (!configured) {
    return {
      ok: false,
      status: 503,
      error: 'Yönetici anahtarı (SHOPLENS_ADMIN_KEY) Netlify ortam değişkenlerinde tanımlı değil.',
    };
  }

  const provided = (req.headers.get('x-admin-key') || '').trim();
  if (!provided) {
    return {
      ok: false,
      status: 401,
      error: 'Yönetici anahtarı gerekli.',
    };
  }

  const hashA = createHash('sha256').update(configured).digest();
  const hashB = createHash('sha256').update(provided).digest();
  if (!timingSafeEqual(hashA, hashB)) {
    return {
      ok: false,
      status: 401,
      error: 'Geçersiz yönetici anahtarı.',
    };
  }

  return { ok: true };
}
