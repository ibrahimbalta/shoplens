'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';

type LicensePlan = 'PRO' | 'TEAM';
type LicenseStatus = 'ACTIVE' | 'REVOKED';

interface LicenseDevice {
  deviceId: string;
  label: string;
  activatedAt: string;
  lastSeenAt: string;
}

interface LicenseRecord {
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

interface LicenseStats {
  total: number;
  active: number;
  revoked: number;
  proCount: number;
  teamCount: number;
  totalDevices: number;
}

const SESSION_KEY = 'shoplens_admin_key_session';
const API_ENDPOINT = '/api/license/admin';

function formatTrDate(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '—';
  return new Date(ts).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminLicensesPage() {
  const [adminKeyInput, setAdminKeyInput] = useState('');
  const [activeAdminKey, setActiveAdminKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [licenses, setLicenses] = useState<LicenseRecord[]>([]);
  const [stats, setStats] = useState<LicenseStats | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'REVOKED'>('ALL');

  // Create form
  const [newPlan, setNewPlan] = useState<LicensePlan>('PRO');
  const [newCount, setNewCount] = useState<number>(1);
  const [newBuyerEmail, setNewBuyerEmail] = useState('');
  const [newNote, setNewNote] = useState('');
  const [creating, setCreating] = useState(false);
  const [lastCreated, setLastCreated] = useState<LicenseRecord[]>([]);

  const fetchLicenses = useCallback(async (key: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'GET',
        headers: {
          'X-Admin-Key': key,
        },
        cache: 'no-store',
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        stats?: LicenseStats;
        licenses?: LicenseRecord[];
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || `Giriş başarısız (HTTP ${res.status}).`);
        if (res.status === 401) {
          sessionStorage.removeItem(SESSION_KEY);
          setActiveAdminKey(null);
        }
        return false;
      }

      setStats(data.stats ?? null);
      setLicenses(Array.isArray(data.licenses) ? data.licenses : []);
      return true;
    } catch {
      setError('Sunucuya bağlanılamadı. Lütfen tekrar deneyin.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (saved && saved.trim()) {
        setActiveAdminKey(saved);
        void fetchLicenses(saved);
      }
    } catch {
      // sessionStorage unavailable
    }
  }, [fetchLicenses]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = adminKeyInput.trim();
    if (!cleaned) return;
    const ok = await fetchLicenses(cleaned);
    if (ok) {
      setActiveAdminKey(cleaned);
      setAdminKeyInput('');
      try {
        sessionStorage.setItem(SESSION_KEY, cleaned);
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  function handleLogout() {
    setActiveAdminKey(null);
    setLicenses([]);
    setStats(null);
    setLastCreated([]);
    setNotice(null);
    setError(null);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  }

  function copyText(text: string, tag: string) {
    navigator.clipboard.writeText(text).catch(() => undefined);
    setCopiedCode(tag);
    setTimeout(() => setCopiedCode(null), 1600);
  }

  async function handleCreateLicense(e: React.FormEvent) {
    e.preventDefault();
    if (!activeAdminKey) return;
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Key': activeAdminKey,
        },
        body: JSON.stringify({
          action: 'create',
          plan: newPlan,
          count: newCount,
          buyerEmail: newBuyerEmail.trim(),
          note: newNote.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        created?: LicenseRecord[];
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Lisans oluşturulamadı.');
        return;
      }

      const created = Array.isArray(data.created) ? data.created : [];
      setLastCreated(created);
      setNewBuyerEmail('');
      setNewNote('');
      setNewCount(1);
      setNotice(`${created.length} adet yeni lisans kodu oluşturuldu.`);
      await fetchLicenses(activeAdminKey);
    } finally {
      setCreating(false);
    }
  }

  async function handleLicenseAction(
    code: string,
    action: 'revoke' | 'restore' | 'reset-devices' | 'delete',
  ) {
    if (!activeAdminKey) return;
    if (action === 'delete') {
      const confirmed = window.confirm(
        `${code} lisansını kalıcı olarak silmek istediğinize emin misiniz?`,
      );
      if (!confirmed) return;
    }

    setBusyCode(code);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(API_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Admin-Key': activeAdminKey,
        },
        body: JSON.stringify({ action, code }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !data?.ok) {
        setError(data?.error || 'İşlem başarısız oldu.');
        return;
      }

      const msgMap: Record<typeof action, string> = {
        revoke: `${code} iptal edildi.`,
        restore: `${code} yeniden aktif edildi.`,
        'reset-devices': `${code} cihaz kayıtları sıfırlandı.`,
        delete: `${code} silindi.`,
      };
      setNotice(msgMap[action]);
      await fetchLicenses(activeAdminKey);
    } finally {
      setBusyCode(null);
    }
  }

  const filteredLicenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return licenses.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.code.toLowerCase().includes(q) ||
        l.buyerEmail.toLowerCase().includes(q) ||
        l.note.toLowerCase().includes(q)
      );
    });
  }, [licenses, search, statusFilter]);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111318]">
      <header className="border-b border-zinc-200/80 bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-white">
                <ScanSearch className="h-4 w-4 text-emerald-300" />
              </div>
              <span className="text-[16px] font-extrabold tracking-tight text-[#111318]">
                ShopLens
              </span>
            </Link>
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-[#0B3B36]">
              Lisans Yönetimi
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-[#0B3B36]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Siteye Dön</span>
            </Link>
            {activeAdminKey && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Çıkış</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-6">
        {!activeAdminKey ? (
          <div className="max-w-md mx-auto mt-10 rounded-2xl border border-zinc-200 bg-white p-7 shadow-xs space-y-5">
            <div className="space-y-1.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B3B36] text-emerald-300">
                <KeyRound className="h-5 w-5" />
              </div>
              <h1 className="text-xl font-extrabold tracking-tight">Yönetici Girişi</h1>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Shopier alıcılarına lisans anahtarı üretmek, cihaz haklarını sıfırlamak ve aktif
                lisansları yönetmek için <code>SHOPLENS_ADMIN_KEY</code> anahtarınızı girin.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-zinc-700">Yönetici Anahtarı</span>
                <input
                  type="password"
                  value={adminKeyInput}
                  onChange={(e) => setAdminKeyInput(e.target.value)}
                  placeholder="SHOPLENS_ADMIN_KEY"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-zinc-300 px-3.5 py-2.5 text-sm font-mono focus:border-[#0B3B36] focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={loading || !adminKeyInput.trim()}
                className="w-full rounded-xl bg-[#0B3B36] py-2.5 text-sm font-semibold text-white hover:bg-[#082c28] disabled:opacity-50"
              >
                {loading ? 'Doğrulanıyor...' : 'Panele Gir'}
              </button>
            </form>
            <p className="text-[11px] text-zinc-400">
              Anahtar yalnızca bu tarayıcı sekmesinde (<code>sessionStorage</code>) tutulur; sekme
              kapatıldığında temizlenir.
            </p>
          </div>
        ) : (
          <>
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
                {error}
              </div>
            )}
            {notice && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
                ✓ {notice}
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Toplam Lisans', value: stats?.total ?? 0, tone: 'bg-white text-zinc-900' },
                { label: 'Aktif', value: stats?.active ?? 0, tone: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
                { label: 'İptal', value: stats?.revoked ?? 0, tone: 'bg-rose-50 text-rose-900 border-rose-200' },
                { label: 'Pro (1 Cihaz)', value: stats?.proCount ?? 0, tone: 'bg-white text-zinc-900' },
                { label: 'Ekip (5 Cihaz)', value: stats?.teamCount ?? 0, tone: 'bg-white text-zinc-900' },
                { label: 'Kayıtlı Cihaz', value: stats?.totalDevices ?? 0, tone: 'bg-[#0B3B36] text-white border-[#0B3B36]' },
              ].map((s) => (
                <div
                  key={s.label}
                  className={`rounded-xl border border-zinc-200 p-4 ${s.tone}`}
                >
                  <div className="text-[11px] font-medium opacity-75">{s.label}</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold">{s.value}</div>
                </div>
              ))}
            </div>

            {/* Create License */}
            <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[#111318]">Yeni Lisans Kodu Oluştur</h2>
                  <p className="text-xs text-zinc-500">
                    Shopier siparişi geldikten sonra alıcıya özel kod üretip tek tıkla kopyalayın.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchLicenses(activeAdminKey)}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>Yenile</span>
                </button>
              </div>

              <form
                onSubmit={handleCreateLicense}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <label className="md:col-span-3 space-y-1">
                  <span className="text-xs font-semibold text-zinc-700">Paket</span>
                  <select
                    value={newPlan}
                    onChange={(e) => setNewPlan(e.target.value as LicensePlan)}
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="PRO">ShopLens Pro (499 TL · 1 Cihaz)</option>
                    <option value="TEAM">Ajans &amp; Ekip (1.299 TL · 5 Cihaz)</option>
                  </select>
                </label>

                <label className="md:col-span-1 space-y-1">
                  <span className="text-xs font-semibold text-zinc-700">Adet</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newCount}
                    onChange={(e) => setNewCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm font-mono"
                  />
                </label>

                <label className="md:col-span-3 space-y-1">
                  <span className="text-xs font-semibold text-zinc-700">Alıcı E-posta (ops.)</span>
                  <input
                    type="email"
                    value={newBuyerEmail}
                    onChange={(e) => setNewBuyerEmail(e.target.value)}
                    placeholder="musteri@ornek.com"
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                  />
                </label>

                <label className="md:col-span-3 space-y-1">
                  <span className="text-xs font-semibold text-zinc-700">Sipariş / Not (ops.)</span>
                  <input
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Shopier #123456"
                    className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm"
                  />
                </label>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    disabled={creating}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B3B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#082c28] disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    <span>{creating ? 'Üretiliyor...' : 'Kod Üret'}</span>
                  </button>
                </div>
              </form>

              {lastCreated.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950">
                      Yeni Üretilen Kodlar ({lastCreated.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(
                          lastCreated.map((c) => c.code).join('\n'),
                          'all-created',
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-[#0B3B36] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      {copiedCode === 'all-created' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedCode === 'all-created' ? 'Kopyalandı' : 'Tümünü Kopyala'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lastCreated.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => copyText(c.code, `new-${c.code}`)}
                        className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#0B3B36] hover:bg-emerald-100"
                      >
                        <span>{c.code}</span>
                        {copiedCode === `new-${c.code}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-zinc-400" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* License List */}
            <section className="rounded-2xl border border-zinc-200 bg-white overflow-hidden">
              <div className="p-4 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-sm font-bold text-[#111318]">
                  Kayıtlı Lisanslar ({filteredLicenses.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Kod, e-posta veya not ara..."
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs w-56"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'REVOKED')
                    }
                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="ALL">Tümü</option>
                    <option value="ACTIVE">Aktif</option>
                    <option value="REVOKED">İptal</option>
                  </select>
                </div>
              </div>

              {filteredLicenses.length === 0 ? (
                <div className="p-10 text-center text-sm text-zinc-500">
                  {licenses.length === 0
                    ? 'Henüz oluşturulmuş lisans anahtarı yok. Yukarıdan ilk kodunuzu üretebilirsiniz.'
                    : 'Filtreyle eşleşen lisans bulunamadı.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-zinc-50 border-b border-zinc-200 text-[11px] uppercase text-zinc-500">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Lisans Kodu</th>
                        <th className="px-4 py-3 font-semibold">Paket</th>
                        <th className="px-4 py-3 font-semibold">Durum</th>
                        <th className="px-4 py-3 font-semibold">Cihaz</th>
                        <th className="px-4 py-3 font-semibold">Alıcı / Not</th>
                        <th className="px-4 py-3 font-semibold">Oluşturulma</th>
                        <th className="px-4 py-3 font-semibold text-right">İşlem</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {filteredLicenses.map((lic) => {
                        const isBusy = busyCode === lic.code;
                        return (
                          <tr key={lic.code} className="hover:bg-zinc-50/80">
                            <td className="px-4 py-3 font-mono font-bold text-[#0B3B36] whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => copyText(lic.code, lic.code)}
                                className="inline-flex items-center gap-1.5 hover:underline"
                                title="Kopyala"
                              >
                                <span>{lic.code}</span>
                                {copiedCode === lic.code ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3 w-3 text-zinc-400" />
                                )}
                              </button>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  lic.plan === 'TEAM'
                                    ? 'bg-sky-100 text-sky-900'
                                    : 'bg-emerald-100 text-emerald-900'
                                }`}
                              >
                                {lic.plan === 'TEAM' ? 'EKİP' : 'PRO'}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  lic.status === 'ACTIVE'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {lic.status === 'ACTIVE' ? (
                                  <>
                                    <ShieldCheck className="h-3 w-3" /> Aktif
                                  </>
                                ) : (
                                  <>
                                    <ShieldAlert className="h-3 w-3" /> İptal
                                  </>
                                )}
                              </span>
                            </td>
                            <td className="px-4 py-3 font-mono whitespace-nowrap">
                              {lic.devices.length}/{lic.maxDevices}
                            </td>
                            <td className="px-4 py-3 max-w-[240px]">
                              <div className="truncate font-medium text-zinc-900">
                                {lic.buyerEmail || '—'}
                              </div>
                              {lic.note && (
                                <div className="truncate text-[11px] text-zinc-500">{lic.note}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-zinc-500 whitespace-nowrap">
                              {formatTrDate(lic.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {lic.devices.length > 0 && (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void handleLicenseAction(lic.code, 'reset-devices')
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 disabled:opacity-50"
                                    title="Aktif cihaz kayıtlarını sıfırla"
                                  >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Sıfırla</span>
                                  </button>
                                )}
                                {lic.status === 'ACTIVE' ? (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleLicenseAction(lic.code, 'revoke')}
                                    className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                                  >
                                    İptal Et
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => void handleLicenseAction(lic.code, 'restore')}
                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                                  >
                                    Aktif Et
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleLicenseAction(lic.code, 'delete')}
                                  className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-500 hover:text-rose-700 hover:border-rose-200 disabled:opacity-50"
                                  title="Kalıcı olarak sil"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
