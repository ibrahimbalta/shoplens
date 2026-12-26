'use client';

import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calculator,
  Check,
  ChevronDown,
  Copy,
  CreditCard,
  ExternalLink,
  GitCompare,
  History,
  Image as ImageIcon,
  MessageSquareText,
  ScanSearch,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
} from 'lucide-react';
import { getShopierCheckoutUrl } from '@/config/shopier';

export type WebLang = 'tr' | 'en';

type PreviewTab = 'audit' | 'profit' | 'reviews' | 'store' | 'compare';
type AuditSubTab = 'risk' | 'seo' | 'images';

export function ShopLensSidePanelPreview({ lang = 'tr' }: { lang?: WebLang }) {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<PreviewTab>('audit');
  const [subTab, setSubTab] = useState<AuditSubTab>('risk');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [salePrice, setSalePrice] = useState(699);
  const [unitCost, setUnitCost] = useState(280);
  const [commissionPct, setCommissionPct] = useState(21);
  const [shippingCost, setShippingCost] = useState(65);
  const [adSpendPct, setAdSpendPct] = useState(8);
  const [returnRatePct, setReturnRatePct] = useState(12);

  const commissionTl = (salePrice * commissionPct) / 100;
  const adSpendTl = (salePrice * adSpendPct) / 100;
  const withholdingTl = (salePrice * 1) / 100;
  const serviceFeeTl = 8.99;
  const grossProfit =
    salePrice - unitCost - commissionTl - adSpendTl - withholdingTl - serviceFeeTl - shippingCost;
  const returnLossPerOrder = (returnRatePct / 100) * 115;
  const netAfterReturns = grossProfit - returnLossPerOrder;

  const handleCopy = (text: string, key: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const faqSnippet = isEn
    ? 'FAQ: True-to-size fit for EU 40–44. 80% breathable cotton; wash inside out at 30°C. Package includes 3 pairs of black socks.'
    : 'Sık Sorulan Sorular: Ürün tam kalıp olup 40–44 numara aralığına uygundur. %80 pamuk içeriğe sahiptir; 30°C tersten yıkama önerilir. Paket içeriğinde 3 çift siyah çorap yer alır.';

  const seoTitle = isEn
    ? '3-Pack Cotton Crew Socks Black | Size 40-44 Breathable Daily Set'
    : "3'lü Pamuklu Erkek Çorap Seti Siyah | 40-44 Numara Nefes Alan Günlük";

  return (
    <div className="mx-auto w-full max-w-[440px] rounded-[24px] border border-zinc-300/90 bg-[#FAFAF9] shadow-[0_28px_60px_-24px_rgba(11,59,54,0.28)] overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-100 px-3.5 py-2 text-[11px] text-zinc-500">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
          <span className="ml-2 font-mono text-[10px] text-zinc-500">
            {isEn ? 'Chrome Side Panel' : 'Chrome Yan Paneli'}
          </span>
        </div>
        <span className="rounded-md bg-emerald-100/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-900">
          {isEn ? 'Live Preview' : 'Canlı Önizleme'}
        </span>
      </div>

      <div className="bg-[#0B3B36] text-white">
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-400/20 border border-emerald-300/30">
              <ScanSearch className="h-3.5 w-3.5 text-emerald-200" />
            </div>
            <span className="text-sm font-bold tracking-tight">ShopLens</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">
              v1.7
            </span>
            <span className="rounded bg-emerald-300 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0B3B36]">
              {isEn ? 'EN' : 'TR'}
            </span>
          </div>
          <div className="flex items-center gap-1 text-emerald-100/80">
            <span className="rounded-md p-1 bg-white/5" title={isEn ? 'History' : 'Geçmiş'}>
              <History className="h-3.5 w-3.5" />
            </span>
            <span className="rounded-md p-1 bg-white/5" title={isEn ? 'Settings' : 'Ayarlar'}>
              <Settings className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>

        <nav className="grid grid-cols-5 gap-1 px-2 py-1.5 bg-[#082E2A]">
          {(
            [
              { id: 'audit', label: isEn ? 'Product' : 'Ürün', icon: ScanSearch },
              { id: 'profit', label: isEn ? 'Profit' : 'Kâr', icon: Calculator },
              { id: 'reviews', label: isEn ? 'Reviews' : 'Yorum', icon: MessageSquareText },
              { id: 'store', label: isEn ? 'Store' : 'Mağaza', icon: Store },
              { id: 'compare', label: isEn ? 'Compare' : 'Kıyas', icon: GitCompare },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? 'bg-white text-[#0B3B36] shadow-xs' : 'text-emerald-100/85 hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-3.5 min-h-[385px] flex flex-col justify-between gap-3">
        {tab === 'audit' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-zinc-200 bg-white p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-zinc-400">
                  <span className="rounded bg-orange-100 px-1.5 py-0.5 font-semibold text-orange-800">
                    {isEn ? 'Etsy / Trendyol' : 'Trendyol'}
                  </span>
                  <span className="truncate">{isEn ? 'Apparel' : 'Giyim & Tekstil'}</span>
                </div>
                <div className="mt-1 text-xs font-bold text-zinc-900 line-clamp-1">
                  {isEn ? '3-Pack Cotton Crew Socks — Black' : "3'lü Pamuklu Erkek Çorap Seti — Siyah"}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-center font-mono">
                  <div className="text-xs font-bold text-amber-900">54</div>
                  <div className="text-[8px] font-sans text-amber-800">{isEn ? 'Quality' : 'Kalite'}</div>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-center font-mono">
                  <div className="text-xs font-bold text-emerald-900">86</div>
                  <div className="text-[8px] font-sans text-emerald-800">SEO</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-xl bg-zinc-200/70 p-1 text-[11px] font-semibold">
              {(
                [
                  { id: 'risk', label: isEn ? 'Issues (2)' : 'Hata (2)' },
                  { id: 'seo', label: isEn ? 'SEO & Tags' : 'SEO & Satış' },
                  { id: 'images', label: isEn ? 'Images (3)' : 'Görsel (3)' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSubTab(st.id)}
                  className={`rounded-lg py-1.5 transition-colors ${
                    subTab === st.id ? 'bg-white text-[#0B3B36] shadow-xs' : 'text-zinc-600'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {subTab === 'risk' && (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-rose-200 bg-white p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                      <AlertCircle className="h-3.5 w-3.5 text-rose-600 shrink-0" />
                      <span>{isEn ? 'Pack count mismatch' : 'Paket adedi çelişkisi'}</span>
                    </div>
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800">
                      {isEn ? 'Critical' : 'Kritik'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    {isEn ? (
                      <>
                        Title says <strong>3-Pack</strong>, description says <strong>2 pcs</strong>.
                        Direct missing-item return risk.
                      </>
                    ) : (
                      <>
                        Başlıkta <strong>3&apos;lü</strong>, açıklamada <strong>2 adet</strong>{' '}
                        yazıyor. Doğrudan eksik ürün iadesi riski.
                      </>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        isEn
                          ? 'Package includes 3 pairs of black cotton crew socks.'
                          : 'Paket içeriğinde 3 çift siyah pamuklu çorap bulunur.',
                        'fix1',
                      )
                    }
                    className="w-full flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-900 hover:bg-emerald-100"
                  >
                    <span className="truncate">
                      {isEn ? 'Copy ready-to-paste fix' : 'Düzeltme metnini kopyala'}
                    </span>
                    {copiedKey === 'fix1' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                    )}
                  </button>
                </div>

                <div className="rounded-xl border border-amber-200 bg-white p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                      <span>{isEn ? 'Missing size chart / range' : 'Numara ve cm ölçüsü eksik'}</span>
                    </div>
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-900">
                      {isEn ? 'High' : 'Yüksek'}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 leading-relaxed">
                    {isEn
                      ? '"Fits all sizes" creates sizing uncertainty. Add exact range (e.g., 40–44).'
                      : '“Her bedene uyar” ifadesi beden belirsizliği yaratır. Net aralık (ör. 40–44) ekleyin.'}
                  </p>
                </div>
              </div>
            )}

            {subTab === 'seo' && (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-emerald-900">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      {isEn ? 'SEO Score Simulator: 50 → 86' : 'Skor Simülatörü: 50 → 86'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(seoTitle, 'seo')}
                      className="inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 border border-emerald-200"
                    >
                      {copiedKey === 'seo' ? (
                        <Check className="h-3 w-3 text-emerald-700" />
                      ) : (
                        <Copy className="h-3 w-3 text-emerald-700" />
                      )}
                      <span>{isEn ? 'Copy' : 'Kopyala'}</span>
                    </button>
                  </div>
                  <p className="text-xs font-bold text-zinc-900 leading-snug">{seoTitle}</p>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white p-3 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    {isEn ? 'SEO Checklist (5/6)' : 'SEO Kontrol Listesi (5/6)'}
                  </div>
                  {(isEn
                    ? [
                        { ok: true, label: 'Ideal title length (64 chars)' },
                        { ok: true, label: 'Pack count & material keywords present' },
                        { ok: true, label: 'Conversion + anti-return copy ready' },
                        { ok: false, label: 'Add care/washing temp to description' },
                      ]
                    : [
                        { ok: true, label: 'Başlık uzunluğu ideal (67 karakter)' },
                        { ok: true, label: 'Adet & materyal anahtar kelimeleri var' },
                        { ok: true, label: 'Satış odaklı + iade önleyici açıklama hazır' },
                        { ok: false, label: 'Bakım/yıkama derecesini açıklamaya ekleyin' },
                      ]
                  ).map((item) => (
                    <div key={item.label} className="flex items-center gap-2 text-[11px] text-zinc-700">
                      <span
                        className={`h-4 w-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          item.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.ok ? '✓' : '!'}
                      </span>
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {subTab === 'images' && (
              <div className="space-y-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="inline-flex items-center gap-1 font-bold text-[#0B3B36]">
                      <Sparkles className="h-3 w-3 text-amber-600" />
                      {isEn ? 'Vision AI (Color & Label OCR)' : 'Vision AI (Renk & Etiket OCR)'}
                    </span>
                    <span className="rounded bg-rose-200 px-1.5 py-0.5 text-[9px] font-bold text-rose-950">
                      {isEn ? 'MISMATCH' : 'ÇELİŞKİ'}
                    </span>
                  </div>
                  <p className="text-[10px] text-zinc-700 leading-snug">
                    {isEn ? (
                      <>
                        Title states <strong>500 ml</strong>, but Photo #2 label shows{' '}
                        <strong>420 ml</strong> — please verify.
                      </>
                    ) : (
                      <>
                        Başlıkta <strong>500 ml</strong> yazıyor ancak Görsel #2 kutu etiketinde{' '}
                        <strong>420 ml</strong> görünüyor — doğrulayın.
                      </>
                    )}
                  </p>
                </div>
                {(isEn
                  ? [
                      { name: 'Main Photo (Cover)', res: '1200 × 1800 px', ok: true, note: 'Zoom Ready' },
                      { name: 'Photo #2 (Box Label)', res: '1000 × 1500 px', ok: true, note: 'HD Quality' },
                      { name: 'Photo #3 (Bundle)', res: '480 × 600 px', ok: false, note: 'Low Res' },
                    ]
                  : [
                      { name: 'Ana Görsel (Kapak)', res: '1200 × 1800 px', ok: true, note: 'Zoom uyumlu' },
                      { name: '2. Görsel (Kutu Detay)', res: '1000 × 1500 px', ok: true, note: 'Yüksek kalite' },
                      { name: '3. Görsel (Paket)', res: '480 × 600 px', ok: false, note: 'Düşük çözünürlük' },
                    ]
                ).map((img) => (
                  <div
                    key={img.name}
                    className={`flex items-center justify-between rounded-xl border p-2 bg-white ${
                      img.ok ? 'border-zinc-200' : 'border-amber-300 bg-amber-50/40'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                        <ImageIcon className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="text-[10.5px] font-bold text-zinc-900">{img.name}</div>
                        <div className="font-mono text-[9.5px] text-zinc-500">{img.res}</div>
                      </div>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[9.5px] font-semibold ${
                        img.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {img.note}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'profit' && (
          <div className="space-y-3">
            <div className="text-xs font-bold text-zinc-900">
              {isEn
                ? 'Live Net Profit, Desi & Return Loss'
                : 'Canlı Net Kâr, Desi & İade Zararı Simülatörü'}
            </div>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-zinc-200 bg-white p-3 text-xs">
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {isEn ? 'Sale Price (TL)' : 'Satış Fiyatı (TL)'}
                </span>
                <input
                  type="number"
                  value={salePrice}
                  onChange={(e) => setSalePrice(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-zinc-300 px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {isEn ? 'Unit Cost (TL)' : 'Alış Maliyeti (TL)'}
                </span>
                <input
                  type="number"
                  value={unitCost}
                  onChange={(e) => setUnitCost(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-zinc-300 px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {isEn ? 'Commission (%)' : 'Komisyon (%)'}
                </span>
                <input
                  type="number"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-zinc-300 px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {isEn ? 'Shipping / Desi (TL)' : 'Gidiş Kargo (TL)'}
                </span>
                <input
                  type="number"
                  value={shippingCost}
                  onChange={(e) => setShippingCost(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-zinc-300 px-2 py-1 font-mono text-xs"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[10px] font-semibold text-zinc-500">
                  {isEn ? 'Ad Spend (%)' : 'Reklam (%)'}
                </span>
                <input
                  type="number"
                  value={adSpendPct}
                  onChange={(e) => setAdSpendPct(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-zinc-300 px-2 py-1 font-mono text-xs"
                />
              </label>
              <div className="flex flex-col justify-end rounded-lg bg-zinc-50 border border-zinc-200 px-2 py-1 text-[9.5px] text-zinc-500">
                <span>
                  {isEn ? 'Service:' : 'Hizmet:'} <strong>8.99 TL</strong>
                </span>
                <span>
                  {isEn ? 'Withholding:' : 'Stopaj:'} <strong>1%</strong>
                </span>
              </div>
              <label className="col-span-2 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-500">
                  <span>{isEn ? 'Est. Return Rate' : 'Tahmini İade Oranı'}</span>
                  <span className="font-mono text-rose-700">{returnRatePct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={returnRatePct}
                  onChange={(e) => setReturnRatePct(Number(e.target.value))}
                  className="w-full accent-[#0B3B36]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-[10px] font-semibold text-emerald-800">
                  {isEn ? 'Net Profit After Returns' : 'İade Sonrası Net Kâr'}
                </div>
                <div
                  className={`mt-1 font-mono text-lg font-extrabold ${
                    netAfterReturns >= 0 ? 'text-emerald-950' : 'text-rose-700'
                  }`}
                >
                  {netAfterReturns.toFixed(0)} TL
                </div>
                <div className="text-[10px] text-emerald-700">
                  {isEn ? 'per order' : 'sipariş başına'}
                </div>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                <div className="text-[10px] font-semibold text-rose-800">
                  {isEn ? 'Monthly Return Loss' : 'Aylık İade Erimesi'}
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-rose-900">
                  -{(returnLossPerOrder * 100).toFixed(0)} TL
                </div>
                <div className="text-[10px] text-rose-700">
                  {isEn ? 'per 100 orders' : '100 siparişte'}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 py-1.5 px-1">
                <div className="font-mono text-sm font-extrabold text-emerald-900">14</div>
                <div className="text-[9px] font-semibold text-emerald-800">
                  {isEn ? 'Positive' : 'Olumlu'}
                </div>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50 py-1.5 px-1">
                <div className="font-mono text-sm font-extrabold text-rose-900">3</div>
                <div className="text-[9px] font-semibold text-rose-800">
                  {isEn ? 'Complaints' : 'Şikâyet'}
                </div>
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50 py-1.5 px-1">
                <div className="font-mono text-sm font-extrabold text-sky-900">5</div>
                <div className="text-[9px] font-semibold text-sky-800">
                  {isEn ? 'Questions' : 'Soru'}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-2.5 py-2 text-[10px] text-emerald-950 leading-snug">
              <strong className="text-emerald-900 block mb-0.5">
                {isEn ? 'What Buyers Love:' : 'En Sevilen Yön:'}
              </strong>
              {isEn
                ? '“Strong magnets, great colors, and sturdy packaging.”'
                : '“Mıknatısları gayet güçlü, renkleri ve boyutu çok güzel.”'}
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-2.5 space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                {isEn ? 'Ready-to-Paste Listing FAQ' : 'İlana Yapıştırılacak Hazır Metin'}
              </div>
              <p className="text-[10px] text-zinc-700 leading-relaxed">{faqSnippet}</p>
              <button
                type="button"
                onClick={() => handleCopy(faqSnippet, 'faq')}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0B3B36] py-1.5 text-[10px] font-semibold text-white hover:bg-[#082c28]"
              >
                {copiedKey === 'faq' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Copied!' : 'Kopyalandı!'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>{isEn ? 'Copy FAQ Block' : 'Hazır Metni Kopyala'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {tab === 'store' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-900">
                {isEn ? 'Store Risk Scan (Sample)' : 'Mağaza Risk Tarama (Örnek)'}
              </span>
              <span className="font-mono text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                {isEn ? '60 items scanned' : '60 ürün tarandı'}
              </span>
            </div>
            {(isEn
              ? [
                  {
                    brand: "BABYDEN'S",
                    title: 'Newborn 3-Piece Cotton Set',
                    rating: '3.9',
                    score: 68,
                    warn: 'Low rating (< 4.2★) + missing size',
                  },
                  {
                    brand: 'Xenon Smart',
                    title: 'Cordless Hand Vacuum 120W',
                    rating: '4.4',
                    score: 82,
                    warn: 'Missing runtime in title',
                  },
                  {
                    brand: "BABYDEN'S",
                    title: '5-Piece Hospital Set 100% Cotton',
                    rating: '4.8',
                    score: 94,
                    warn: null,
                  },
                ]
              : [
                  {
                    brand: "BABYDEN'S",
                    title: 'Yenidoğan 3’lü Pamuklu Takım',
                    rating: '3.9',
                    score: 68,
                    warn: 'Düşük puan (< 4.2★) + eksik ölçü',
                  },
                  {
                    brand: 'Xenon Smart',
                    title: 'Kablosuz El Süpürgesi 120W',
                    rating: '4.4',
                    score: 82,
                    warn: 'Başlıkta çalışma süresi yok',
                  },
                  {
                    brand: "BABYDEN'S",
                    title: "5'li Hastane Çıkışı %100 Pamuk",
                    rating: '4.8',
                    score: 94,
                    warn: null,
                  },
                ]
            ).map((card) => (
              <div key={card.title} className="rounded-xl border border-zinc-200 bg-white p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className="font-bold text-zinc-500 uppercase">{card.brand}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-600 font-mono font-semibold">
                        <Star className="h-2.5 w-2.5 fill-amber-500" />
                        {card.rating}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-900 truncate mt-0.5">
                      {card.title}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      card.score >= 90
                        ? 'bg-emerald-100 text-emerald-900'
                        : card.score >= 75
                          ? 'bg-sky-100 text-sky-900'
                          : 'bg-rose-100 text-rose-900'
                    }`}
                  >
                    {card.score}/100
                  </span>
                </div>
                {card.warn && (
                  <div className="mt-1.5 rounded bg-amber-50 px-2 py-1 text-[10px] text-amber-900">
                    {card.warn}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'compare' && (
          <div className="space-y-3">
            <div className="text-xs font-bold text-zinc-900">
              {isEn ? 'Side-by-Side Listing Compare' : 'Yan Yana Rakip Karşılaştırması'}
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden text-[11px]">
              <div className="grid grid-cols-3 bg-zinc-50 border-b border-zinc-200 font-bold text-zinc-700 p-2">
                <span>{isEn ? 'Metric' : 'Metrik'}</span>
                <span className="text-center text-[#0B3B36]">{isEn ? 'Yours' : 'Sizin Ürün'}</span>
                <span className="text-center text-zinc-500">{isEn ? 'Competitor' : 'Rakip'}</span>
              </div>
              {(isEn
                ? [
                    { label: 'Quality Score', a: '54 / 100', b: '91 / 100', win: 'b' },
                    { label: 'SEO Score', a: '86 / 100', b: '72 / 100', win: 'a' },
                    { label: 'Price', a: '$29', b: '$34', win: 'a' },
                    { label: 'Images', a: '3 pcs', b: '7 pcs', win: 'b' },
                    { label: 'Description', a: '140 ch.', b: '680 ch.', win: 'b' },
                  ]
                : [
                    { label: 'Kalite Puanı', a: '54 / 100', b: '91 / 100', win: 'b' },
                    { label: 'SEO Puanı', a: '86 / 100', b: '72 / 100', win: 'a' },
                    { label: 'Fiyat', a: '699 TL', b: '749 TL', win: 'a' },
                    { label: 'Görsel Sayısı', a: '3 adet', b: '7 adet', win: 'b' },
                    { label: 'Açıklama', a: '140 kar.', b: '680 kar.', win: 'b' },
                  ]
              ).map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-3 border-b last:border-b-0 border-zinc-100 p-2 items-center"
                >
                  <span className="text-zinc-600">{row.label}</span>
                  <span
                    className={`text-center font-mono font-bold ${
                      row.win === 'a' ? 'text-emerald-700' : 'text-zinc-500'
                    }`}
                  >
                    {row.a}
                  </span>
                  <span
                    className={`text-center font-mono font-bold ${
                      row.win === 'b' ? 'text-emerald-700' : 'text-zinc-500'
                    }`}
                  >
                    {row.b}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 p-2.5 text-[10px] text-sky-900">
              <TrendingUp className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isEn
                  ? 'You win on price & SEO; add 5+ photos to surpass this competitor.'
                  : 'Fiyat ve SEO avantajınız var; görsel sayısını 5+ yaparak öne geçebilirsiniz.'}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-zinc-200 pt-2 text-[9px] text-zinc-500">
          <span>{isEn ? 'Read-only · No server required' : 'Salt-okunur · Sunucu gerektirmez'}</span>
          <span className="font-mono text-emerald-800">Chrome MV3</span>
        </div>
      </div>
    </div>
  );
}

function getPricingPlans(lang: WebLang) {
  const isEn = lang === 'en';
  return [
    {
      code: 'FREE' as const,
      name: isEn ? 'Starter (Free)' : 'Başlangıç (Ücretsiz)',
      price: isEn ? '0 TL' : '0 TL',
      unit: isEn ? 'free forever' : 'süresiz ücretsiz',
      badge: isEn ? 'Try Free' : 'Denemek İçin',
      subtitle: isEn
        ? 'Install the extension and test core tools instantly without creating an account.'
        : 'Eklentiyi kurun; temel araçları hesap açmadan anında test edin.',
      limits: isEn ? '1 browser · 5 audits/day · Local engine' : '1 tarayıcı · Günde 5 denetim · Yerel motor',
      features: isEn
        ? [
            'Core title & description consistency check (12 categories)',
            'Profit, commission, desi & return loss calculator',
            'Image resolution auditor',
            'Etsy 13 tags, Amazon 5 bullets & A6 care card',
            'Last 20 local audit history entries',
          ]
        : [
            'Temel başlık & açıklama tutarlılık kontrolü (12 kategori)',
            'Kâr, komisyon, desi & iade zararı hesaplayıcı',
            'Görsel çözünürlük denetçisi',
            'Etsy 13 etiket, Amazon 5 bullet & A6 bakım kartı',
            'Son 20 yerel denetim geçmişi',
          ],
      cta: isEn ? 'Add to Chrome Free' : "Chrome'a Ücretsiz Ekle",
      href: 'https://chromewebstore.google.com/detail/koafmpccjjlhhjekbifoagpjhggkognf',
      external: true,
      shopierNote: null as string | null,
    },
    {
      code: 'PRO' as const,
      name: 'ShopLens Pro',
      price: '499 TL',
      unit: isEn ? 'one-time payment' : 'tek seferlik ödeme',
      highlighted: true,
      badge: isEn ? 'Most Popular' : 'En Çok Tercih Edilen',
      subtitle: isEn
        ? 'Full toolkit for solo sellers across TR & global marketplaces + BYOK AI.'
        : 'Tek satıcı ve mağaza sahipleri için tüm v1.6 modülleri + BYOK AI desteği.',
      limits: isEn
        ? '1 computer · Lifetime v1.x updates'
        : '1 bilgisayar · Ömür boyu v1.x güncellemeleri',
      features: isEn
        ? [
            'Unlimited Product Check-Up, SEO Score Simulator & Market Prices',
            'Etsy IP/trademark pre-check, 13 tags, mobile 40/160-char snippet',
            'Printable A6 anti-return package insert card generator',
            'Desi & shipping estimator + reverse pricing (USD/EUR FX)',
            'Competitor Price Watchlist with automatic % change tracking',
            'Gemini / OpenAI Vision AI (color & box/label OCR check)',
            'Store Scan, Market & Check-Up Excel (CSV) + Branded PDF exports',
          ]
        : [
            'Sınırsız Ürün Check-Up, SEO Skor Simülatörü & Piyasa Fiyatları',
            'Etsy Telif (IP) ön kontrolü, 13 etiket & ilk 40/160 krk önizleme',
            'Kutu içi A6 iade önleyici bakım kartı üretici (Yazdır / PDF)',
            'Desi & Kargo maliyeti hesabı + ters kâr (USD/EUR kur)',
            'Rakip Fiyat Takip Listesi (Watchlist) & fiyat değişim uyarısı',
            'Gemini / OpenAI Vision AI (renk & kutu/etiket OCR kontrolü)',
            'Mağaza, Piyasa & Check-Up raporlarını Excel (CSV) & PDF indir',
          ],
      cta: isEn ? 'Buy on Shopier — 499 TL' : 'Shopier ile Satın Al — 499 TL',
      href: getShopierCheckoutUrl('pro').href,
      external: true,
      shopierNote: isEn
        ? 'Shopier 3D Secure checkout · One-time license'
        : 'Shopier 3D Secure ile güvenli ödeme · Tek seferlik lisans',
    },
    {
      code: 'TEAM' as const,
      name: isEn ? 'Agency & Team' : 'Ajans & Ekip Paketi',
      price: '1.299 TL',
      unit: isEn ? 'one-time payment' : 'tek seferlik ödeme',
      badge: isEn ? '5 Computers' : '5 Bilgisayar Lisansı',
      subtitle: isEn
        ? 'Built for agencies, consultants, and teams managing multiple stores.'
        : 'Birden fazla mağaza yöneten ekipler, danışmanlar ve e-ticaret ajansları için.',
      limits: isEn
        ? '5 computers · Priority setup support'
        : '5 bilgisayar · Öncelikli kurulum desteği',
      features: isEn
        ? [
            'All ShopLens Pro v1.6 features + BYOK AI included',
            'Sequential Batch URL Audit (up to 20 URLs + single CSV export)',
            'Use independently on 5 separate computers',
            'White-label branded PDF client reports',
            'AI “How to Beat Competitor?” strategy recommendations',
            'Priority support for onboarding & updates',
          ]
        : [
            'ShopLens Pro’daki tüm v1.6 modülleri ve BYOK AI özellikleri',
            'URL Listesi Toplu Denetim (20 linke kadar sıralı tarama + CSV)',
            '5 ayrı bilgisayarda bağımsız lisans kullanımı',
            'Markalı (White-Label) PDF müşteri raporu çıktısı',
            'AI "Rakibi Nasıl Geçerim?" strateji önerileri',
            'Güncelleme ve kurulumda öncelikli destek',
          ],
      cta: isEn ? 'Buy on Shopier — 1,299 TL' : 'Shopier ile Satın Al — 1.299 TL',
      href: getShopierCheckoutUrl('team').href,
      external: true,
      shopierNote: isEn
        ? 'Shopier 3D Secure checkout · 5-device license'
        : 'Shopier 3D Secure ile güvenli ödeme · 5 lisans teslimi',
    },
  ];
}

export function PricingSection({ lang = 'tr' }: { lang?: WebLang }) {
  const isEn = lang === 'en';
  const [avgReturnCost, setAvgReturnCost] = useState(180);
  const returnsForPro = Math.max(1, Math.ceil(499 / avgReturnCost));
  const returnsForTeam = Math.max(1, Math.ceil(1299 / avgReturnCost));
  const plans = getPricingPlans(lang);

  return (
    <section id="fiyatlandirma" className="py-24 border-t border-zinc-200/80 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-emerald-800 font-semibold">
              {isEn ? 'Pricing & Purchase' : 'Fiyatlandırma & Satın Alma'}
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111318]">
              {isEn
                ? 'Pay once. No monthly subscriptions.'
                : 'Tek seferlik ödeyin, aylık abonelik olmadan kullanın.'}
            </h2>
            <p className="mt-2 text-sm text-zinc-600">
              {isEn ? (
                <>
                  ShopLens is a standalone Chrome extension. Checkout is secured by{' '}
                  <strong className="text-zinc-900">Shopier</strong> 3D Secure with credit or debit
                  cards.
                </>
              ) : (
                <>
                  ShopLens bağımsız bir Chrome eklentisidir. Ödemeleriniz{' '}
                  <strong className="text-zinc-900">Shopier</strong> güvencesiyle 3D Secure
                  üzerinden kredi veya banka kartıyla tamamlanır.
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Shopier 3D Secure
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700">
              <CreditCard className="h-4 w-4 text-zinc-600" />
              {isEn ? 'Card Installments' : 'Tüm Kartlara Taksit'}
            </span>
          </div>
        </div>

        {/* Interactive ROI / Payback Calculator */}
        <div className="mt-10 rounded-2xl border border-emerald-200 bg-gradient-to-r from-[#F2FAF7] via-white to-[#FFF9F0] p-5 sm:p-6 grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>{isEn ? 'PAYBACK CALCULATOR' : 'KENDİNİ AMORTİ HESABI'}</span>
            </div>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#111318]">
              {isEn ? (
                <>
                  499 TL one-time — pays for itself after preventing just{' '}
                  <span className="text-[#0B6E5B] underline decoration-emerald-400 underline-offset-4">
                    {returnsForPro} unnecessary returns.
                  </span>
                </>
              ) : (
                <>
                  499 TL tek seferlik — sadece{' '}
                  <span className="text-[#0B6E5B] underline decoration-emerald-400 underline-offset-4">
                    {returnsForPro} gereksiz iadeyi
                  </span>{' '}
                  önleseniz kendini çıkarır.
                </>
              )}
            </h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {isEn
                ? 'Slide your average cost per return (round-trip shipping, packaging, handling) to see how quickly ShopLens pays off (illustrative example).'
                : "Gidiş-dönüş kargo, paketleme ve operasyon zamanı dahil ortalama 1 iade maliyetinizi kaydırarak ShopLens'in kaç siparişte amorti ettiğini görün (örnek hesaplama)."}
            </p>
          </div>
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
              <span>{isEn ? 'Avg. cost per return:' : 'Ortalama 1 iade maliyeti:'}</span>
              <span className="font-mono text-[#0B3B36] bg-emerald-100 px-2 py-0.5 rounded">
                {avgReturnCost} TL
              </span>
            </div>
            <input
              type="range"
              min={100}
              max={350}
              step={10}
              value={avgReturnCost}
              onChange={(e) => setAvgReturnCost(Number(e.target.value))}
              className="w-full accent-[#0B3B36]"
            />
            <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
              <div className="rounded-xl border border-emerald-200 bg-white py-2 px-2">
                <div className="text-zinc-500 font-medium">Pro (499 TL)</div>
                <div className="font-mono text-sm font-extrabold text-[#0B3B36]">
                  {isEn ? `${returnsForPro} returns` : `${returnsForPro} iadede amorti`}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-white py-2 px-2">
                <div className="text-zinc-500 font-medium">
                  {isEn ? 'Team (1,299 TL)' : 'Ekip (1.299 TL)'}
                </div>
                <div className="font-mono text-sm font-extrabold text-amber-900">
                  {isEn ? `${returnsForTeam} returns` : `${returnsForTeam} iadede amorti`}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 grid lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.code}
              className={`rounded-3xl border p-7 flex flex-col justify-between transition-shadow ${
                plan.highlighted
                  ? 'border-[#0B3B36] bg-[#0B3B36] text-white shadow-xl'
                  : 'border-zinc-200/90 bg-[#FAFAF9] text-[#111318]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                      plan.highlighted
                        ? 'bg-emerald-400/20 border border-emerald-300/30 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {plan.badge}
                  </span>
                </div>
                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    plan.highlighted ? 'text-emerald-100/80' : 'text-zinc-600'
                  }`}
                >
                  {plan.subtitle}
                </p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                  <span
                    className={`text-xs ${plan.highlighted ? 'text-emerald-200/80' : 'text-zinc-500'}`}
                  >
                    {plan.unit}
                  </span>
                </div>
                <div
                  className={`mt-2 font-mono text-[11px] ${
                    plan.highlighted ? 'text-emerald-300' : 'text-zinc-600'
                  }`}
                >
                  {plan.limits}
                </div>

                <ul className="mt-6 space-y-2.5 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          plan.highlighted ? 'text-emerald-300' : 'text-emerald-700'
                        }`}
                      />
                      <span className={plan.highlighted ? 'text-emerald-50' : 'text-zinc-700'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 space-y-2">
                <a
                  href={plan.href}
                  target={plan.external ? '_blank' : undefined}
                  rel={plan.external ? 'noopener noreferrer' : undefined}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-center text-xs font-bold transition-colors ${
                    plan.highlighted
                      ? 'bg-white text-[#0B3B36] hover:bg-emerald-50'
                      : plan.external
                        ? 'bg-[#0B3B36] text-white hover:bg-[#082c28]'
                        : 'bg-[#111318] text-white hover:bg-zinc-800'
                  }`}
                >
                  <span>{plan.cta}</span>
                  {plan.external && <ExternalLink className="h-3.5 w-3.5" />}
                </a>
                {plan.shopierNote && (
                  <p
                    className={`text-center text-[10px] leading-snug ${
                      plan.highlighted ? 'text-emerald-200/80' : 'text-zinc-500'
                    }`}
                  >
                    {plan.shopierNote}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const FAQS_TR = [
  {
    q: 'Kendi OpenAI veya Google Gemini API anahtarımı girerek yapay zekâ kullanabilir miyim?',
    a: 'Evet. Ayarlar (⚙) sekmesinde "Kendi AI" modunu seçip kendi Google Gemini (AIza...) veya OpenAI (sk-...) anahtarınızı girebilirsiniz. İstekler doğrudan tarayıcınızdan seçtiğiniz sağlayıcıya gönderilir; ürün hataları, SEO başlık/açıklama önerileri, Vision AI ve yorum özetleri yapay zekâ ile güçlendirilir.',
  },
  {
    q: 'API anahtarı girmeden de eklenti çalışır mı?',
    a: 'Kesinlikle. ShopLens kurulduğu saniye hiçbir API anahtarı, hesap veya sunucu gerektirmeden %100 yerel modda çalışır. AI anahtarı tamamen isteğe bağlıdır; hata veya kota limiti olursa eklenti otomatik olarak yerel kurallara geri döner.',
  },
  {
    q: 'Girdiğim API anahtarı ve ürün verilerim başka bir sunucuya gönderiliyor mu?',
    a: 'Hayır. Yerel modda hiçbir veri cihazınızdan çıkmaz. Kendi AI modunda API anahtarınız yalnızca tarayıcınızdaki chrome.storage.local alanında saklanır ve sadece seçtiğiniz sağlayıcıya (Google Gemini veya OpenAI) doğrudan iletilir.',
  },
  {
    q: 'ShopLens Trendyol, Etsy veya e-ticaret sitemdeki ürünleri benden habersiz değiştirir mi?',
    a: 'Asla. Eklenti tamamen salt-okunur (read-only) çalışır; Etsy hesabınıza/API’nize bağlanmaz, otomatik işlem yapmaz. Tespit ettiği çelişkileri, telif/marka (IP) ön uyarılarını, SEO başlık önerilerini, A6 bakım kartını ve hazır SSS paragraflarını yalnızca Chrome yan panelinde gösterir. Toplu denetimde Etsy Güvenli Mod varsayılan olarak aktiftir.',
  },
  {
    q: 'Hangi pazaryerleri ve özel e-ticaret altyapılarında çalışır?',
    a: 'Trendyol, Hepsiburada, N11, Amazon (TR & Global) ve Etsy’de hem ürün sayfalarında hem de mağaza listelerinde otomatik çalışır. Buna ek olarak ikas, Ticimax, IdeaSoft, T-Soft, Shopify, WooCommerce ve JSON-LD / OpenGraph kullanan diğer tüm e-ticaret sitelerinde tek tıkla veri okur.',
  },
  {
    q: '0–100 Kalite ve SEO puanları kesin satış veya iade garantisi verir mi?',
    a: 'Hayır. Kalite puanı ilanınızdaki bilgi tutarlılığını ve alıcı karar alanlarının eksiksizliğini; SEO puanı ise başlık uzunluğu, anahtar kelime ve açıklama kalitesini şeffaf kurallarla ölçer. Kâr ve desi hesaplayıcı da girdiğiniz maliyetlere göre tahmini simülasyon yapar.',
  },
];

const FAQS_EN = [
  {
    q: 'Can I use my own OpenAI or Google Gemini API key?',
    a: 'Yes. Select "BYOK AI" in Settings (⚙) and enter your Google Gemini (AIza...) or OpenAI (sk-...) key. Requests go directly from your browser to the provider you chose — enhancing error detection, SEO copy, Vision AI OCR, and review summaries.',
  },
  {
    q: 'Does ShopLens work without an API key?',
    a: 'Absolutely. ShopLens works 100% locally out of the box with zero API keys or accounts required. AI is completely optional and falls back to deterministic local rules automatically if a quota or network error occurs.',
  },
  {
    q: 'Are my API key or product data sent to any third-party server?',
    a: 'No. In Local Mode nothing leaves your browser. In BYOK mode your key is stored strictly in chrome.storage.local and sent directly only to Google Gemini or OpenAI.',
  },
  {
    q: 'Will ShopLens edit my Trendyol, Etsy, Amazon, or store listings automatically?',
    a: 'Never. ShopLens is 100% read-only and never accesses your Etsy account, cookies, or API. Every IP/trademark pre-check warning, SEO title, FAQ block, and A6 care card is shown inside the side panel — and Batch URL Audit includes Etsy Safe Mode by default.',
  },
  {
    q: 'Which marketplaces and custom store platforms are supported?',
    a: 'Trendyol, Hepsiburada, N11, Amazon (TR & Global), and Etsy — on both product pages and store listings. It also works on Shopify, WooCommerce, ikas, Ticimax, IdeaSoft, and any store using JSON-LD / OpenGraph.',
  },
  {
    q: 'Do Quality and SEO scores guarantee sales or zero returns?',
    a: 'No. Scores transparently evaluate listing completeness, cross-field consistency, and SEO structure. Profit, desi, and payback calculators are interactive estimates based on the values you enter.',
  },
];

export function FaqSection({ lang = 'tr' }: { lang?: WebLang }) {
  const isEn = lang === 'en';
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const items = isEn ? FAQS_EN : FAQS_TR;

  return (
    <section id="sss" className="py-24 border-t border-zinc-200/80 bg-[#FAFAF9]">
      <div className="max-w-3xl mx-auto px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-emerald-800 font-semibold">
          {isEn ? 'Frequently Asked Questions' : 'Sık Sorulan Sorular'}
        </p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-[-0.025em] text-[#111318]">
          {isEn ? 'Everything to know before you install' : 'Kurmadan önce bilmek isteyecekleriniz'}
        </h2>

        <div className="mt-10 divide-y divide-zinc-200 border-y border-zinc-200">
          {items.map((item, idx) => {
            const open = openIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(open ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-semibold text-[#111318]">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <p className="mt-3 text-sm text-zinc-600 leading-relaxed pr-8">{item.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
