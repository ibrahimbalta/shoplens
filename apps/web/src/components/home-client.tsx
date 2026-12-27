'use client';

import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Calculator,
  CheckCircle2,
  Chrome,
  FileText,
  Globe,
  Image as ImageIcon,
  KeyRound,
  Layers,
  ListChecks,
  Lock,
  MessageSquareText,
  Package,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import {
  FaqSection,
  PricingSection,
  ShopLensSidePanelPreview,
  type WebLang,
} from '@/components/landing-interactive';

const CHROME_STORE_URL =
  'https://chromewebstore.google.com/detail/koafmpccjjlhhjekbifoagpjhggkognf';

const PLATFORMS = [
  { name: 'Trendyol', tr: 'Pazaryeri + Mağaza', en: 'Marketplace + Store', tone: 'bg-orange-50 border-orange-200 text-orange-900' },
  { name: 'Hepsiburada', tr: 'Pazaryeri + Mağaza', en: 'Marketplace + Store', tone: 'bg-amber-50 border-amber-200 text-amber-900' },
  { name: 'N11', tr: 'Pazaryeri', en: 'Marketplace', tone: 'bg-rose-50 border-rose-200 text-rose-900' },
  { name: 'Amazon', tr: 'TR & Global', en: 'TR & Global', tone: 'bg-sky-50 border-sky-200 text-sky-900' },
  { name: 'Etsy', tr: 'Global / SEO', en: 'Global / SEO', tone: 'bg-orange-50 border-orange-300 text-orange-950' },
  { name: 'ikas', tr: 'Özel Mağaza', en: 'Custom Store', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { name: 'Ticimax', tr: 'Özel Mağaza', en: 'Custom Store', tone: 'bg-teal-50 border-teal-200 text-teal-900' },
  { name: 'IdeaSoft', tr: 'Özel Mağaza', en: 'Custom Store', tone: 'bg-cyan-50 border-cyan-200 text-cyan-900' },
  { name: 'Shopify', tr: 'Global', en: 'Global', tone: 'bg-lime-50 border-lime-200 text-lime-900' },
  { name: 'WooCommerce', tr: 'WordPress', en: 'WordPress', tone: 'bg-stone-100 border-stone-300 text-stone-800' },
];

export function HomeClient() {
  const [lang, setLang] = useState<WebLang>('tr');
  const isEn = lang === 'en';

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('shoplensWebLang');
      if (saved === 'en' || saved === 'tr') setLang(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('shoplensWebLang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  const toggleLang = () => setLang((prev) => (prev === 'tr' ? 'en' : 'tr'));

  const modules = [
    {
      icon: ScanSearch,
      badge: isEn ? 'Product • Check-Up' : 'Ürün • Check-Up & Hata',
      color: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
      title: isEn ? 'Product Check-Up & Anti-Return Audit' : 'Ürün Check-Up & İade Önleyici Denetim',
      desc: isEn
        ? '8-point product health score (%), cross-field contradiction detector, raw data check, and white-label PDF client reports or Excel/CSV export.'
        : '8 maddelik ürün sağlık skoru (%), yerel fiyat değişim hafızası, ham veri doğrulama ve markalı (White-Label) PDF müşteri raporu veya Excel/CSV çıktısı.',
    },
    {
      icon: Sparkles,
      badge: isEn ? 'SEO • Simulator' : 'Ürün • SEO & Simülatör',
      color: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
      title: isEn ? 'SEO Copy, Score Simulator & Global Kits' : 'SEO Skor Simülatörü & Etsy/Amazon Kiti',
      desc: isEn
        ? 'Preview exact before → after SEO scores for 3 high-CTR titles, plus platform-aware Etsy 13 tags (≤20 chars) and Amazon 5 bullets + 249-byte backend terms.'
        : '3 yeni başlıkta gerçek mevcut → yeni SEO puanını önceden görün. İlgili pazaryerinde otomatik açılan Etsy 13 etiket ve Amazon 5 bullet + backend terimleri.',
    },
    {
      icon: ImageIcon,
      badge: isEn ? 'Product • Vision AI' : 'Ürün • Vision AI',
      color: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
      title: isEn ? 'Image Resolution & Vision AI (OCR)' : 'Görsel Çözünürlük & Vision AI (OCR)',
      desc: isEn
        ? 'Checks pixel dimensions across your gallery and trusts HD CDN URLs. Connect Gemini/OpenAI to verify colors and read box labels against your title.'
        : 'Tüm ürün fotoğraflarının piksel boyutunu ölçer. Kendi Gemini/OpenAI anahtarınızla fotoğrafları inceleyip renk farkını ve etiket yazılarını (ml, gr, adet) başlıkla karşılaştırır.',
    },
    {
      icon: Calculator,
      badge: isEn ? 'Profit • Desi' : 'Kâr • Desi & Kur',
      color: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
      title: isEn ? 'Net Profit, Desi Shipping & Reverse Margin' : 'Net Kâr, Desi Kargo & Ters Fiyat Hesabı',
      desc: isEn
        ? 'Auto-converts USD/EUR prices to TRY, estimates shipping across 5 carrier desi presets, and deducts commission, ads, withholding tax, VAT, and returns.'
        : 'Fiyatı sayfadan çeker (USD/EUR otomatik TL çevirir). 5 kargo firmasıyla desi hesabı, reklam, hizmet bedeli, stopaj, KDV, hedef marj ve 1 iadenin sildiği siparişi hesaplar.',
    },
    {
      icon: MessageSquareText,
      badge: isEn ? 'Reviews • TR + EN' : 'Yorum • TR + EN',
      color: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
      title: isEn ? 'Bilingual Review & Q&A Miner' : 'Yorum Analizi (Olumlu / Şikâyet / Soru)',
      desc: isEn
        ? 'Classifies Turkish & English buyer reviews into Positive, Complaints, and Questions and generates a ready-to-paste FAQ block for your listing.'
        : 'Türkçe ve İngilizce müşteri yorumlarını Olumlu, Şikâyet ve Soru olarak ayırır; ürün açıklamasına yapıştırılacak hazır bilgilendirme metnini çıkarır.',
    },
    {
      icon: Store,
      badge: isEn ? 'Market • Store • Team' : 'Piyasa • Mağaza • Ekip',
      color: 'bg-teal-500/20 text-teal-200 border-teal-400/30',
      title: isEn ? 'Market Prices, Watchlist & Batch Audit' : 'Piyasa, Watchlist & Toplu URL Denetim',
      desc: isEn
        ? 'Min/Avg/Max competitor pricing, automatic Watchlist (% delta), 60+ card Store Scan, and Team-exclusive 20-URL sequential batch audit with CSV export.'
        : 'En düşük / ortalama / en yüksek rakip fiyatları, otomatik fiyat takibi (Watchlist), 60+ kart Mağaza Tarama ve Ekip paketine özel 20 link sıralı toplu denetim.',
    },
  ];

  const v16Highlights = [
    {
      icon: Package,
      title: isEn ? 'Desi, Barem & Campaign Sim' : 'Desi, Barem & Kampanya Sim.',
      desc: isEn
        ? '5 carrier desi presets, 2-price shipping tier compare, -5% to -30% discount profit test & saved cost profiles.'
        : '5 kargo desi profili, 2 fiyat barem kıyası, -%5…-%30 kampanya testi ve kayıtlı maliyet profilleri.',
    },
    {
      icon: Zap,
      title: isEn ? 'Break-Even ROAS / ACOS & CPC' : 'Başabaş ROAS / ACOS & CPC',
      desc: isEn
        ? 'Know the exact ROAS floor and max CPC before spending on ads — plus Price War alert below break-even.'
        : 'Reklam açmadan zarar sınırınızı görün; rakip başabaşınızın altındaysa Fiyat Savaşı uyarısı alın.',
    },
    {
      icon: ShieldAlert,
      title: isEn ? 'Etsy IP & Health Claim Guard' : 'Etsy Telif & Mevzuat Kontrolü',
      desc: isEn
        ? 'Flags risky trademarks, “inspired by / dupe” terms, and restricted medical/absolute claims (TR & EN).'
        : 'Riskli marka adları, “inspired by / dupe” ve yasaklı sağlık/kesin sonuç vaatlerini önceden uyarır.',
    },
    {
      icon: BookmarkCheck,
      title: isEn ? 'Search Gaps & Watchlist' : 'Fırsat Kelime & Watchlist',
      desc: isEn
        ? 'Median price, top repeating keywords & weak-rival score on search pages, plus 50-item rival price tracking.'
        : 'Arama sayfasında medyan fiyat, en çok geçen kelimeler ve fırsat skoru + 50 rakip fiyat takibi.',
    },
    {
      icon: FileText,
      title: isEn ? 'Cashflow, Stock & Pareto %' : 'Nakit Akışı, Stok & Pareto %',
      desc: isEn
        ? 'Locked payout capital, stockout reorder days, complaint Pareto %, instant buyer replies & A6 care cards.'
        : 'Vadedeki sermaye, stok tükenme günü, şikâyet Pareto %, hazır müşteri yanıtı ve A6 bakım kartı.',
    },
  ];

  const categories = isEn
    ? [
        'Electronics',
        'Cosmetics & Care',
        'Shoes',
        'Bags',
        'Watches & Jewelry',
        'Pet Supplies',
        'Home & Furniture',
        'Apparel',
        'Baby & Toys',
        'Food & Supplements',
        'Books & Stationery',
        'Auto & Hardware',
      ]
    : [
        'Elektronik',
        'Kozmetik & Bakım',
        'Ayakkabı',
        'Çanta',
        'Saat & Takı',
        'Petshop',
        'Ev & Mobilya',
        'Giyim & Tekstil',
        'Bebek & Oyuncak',
        'Gıda & Takviye',
        'Kitap & Kırtasiye',
        'Oto & Hırdavat',
      ];

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111318]">
      {/* Sticky Navigation with TR/EN Switcher */}
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a href="#ust" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-white shadow-xs">
              <ScanSearch className="h-4 w-4 text-emerald-300" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[16px] font-extrabold tracking-tight text-[#111318]">
                ShopLens
              </span>
              <span className="hidden sm:inline-flex rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] font-bold text-emerald-900">
                v1.8
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-zinc-600">
            <a href="#platformlar" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'Platforms' : 'Platformlar'}
            </a>
            <a href="#moduller" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'Modules' : 'Modüller'}
            </a>
            <a href="#yenilikler" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? "What's New" : 'Yenilikler'}
            </a>
            <a href="#kendi-ai" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'BYOK AI' : 'Kendi AI'}
            </a>
            <a href="#nasil-kurulur" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'Setup' : 'Kurulum'}
            </a>
            <a href="#fiyatlandirma" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'Pricing' : 'Fiyatlandırma'}
            </a>
            <a href="#sss" className="hover:text-[#0B3B36] transition-colors">
              {isEn ? 'FAQ' : 'SSS'}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={isEn ? 'Switch to Turkish' : 'Switch to English'}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs font-bold text-zinc-800 hover:border-[#0B3B36] hover:text-[#0B3B36] transition-colors"
            >
              <Globe className="h-3.5 w-3.5 text-emerald-700" />
              <span className="font-mono">{isEn ? 'TR' : 'EN'}</span>
            </button>
            <a
              href="#fiyatlandirma"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B36] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#082c28] transition-colors shadow-xs"
            >
              <Chrome className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{isEn ? 'Buy / Start' : 'Satın Al / Başla'}</span>
              <span className="sm:hidden">{isEn ? 'Buy' : 'Başla'}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="ust"
        className="relative overflow-hidden bg-gradient-to-br from-[#FBF6EE] via-[#FAFAF9] to-[#E6F4EF] pt-14 pb-20 lg:pt-20 lg:pb-24 border-b border-zinc-200/80"
      >
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-950 shadow-2xs">
              <Chrome className="h-3.5 w-3.5 text-emerald-700" />
              <span>
                {isEn
                  ? 'Standalone Chrome Extension (Manifest V3) · Local Mode + BYOK AI'
                  : 'Bağımsız Chrome Eklentisi (Manifest V3) · Yerel Mod + Kendi AI (BYOK)'}
              </span>
            </div>

            <h1 className="text-4xl sm:text-[50px] font-extrabold tracking-[-0.035em] text-[#111318] leading-[1.06]">
              {isEn ? (
                <>
                  One-click power on every store:{' '}
                  <span className="text-[#0B6E5B]">Catch flaws, rank higher, protect margin.</span>
                </>
              ) : (
                <>
                  Her e-ticaret sitesinde tek tıkla:{' '}
                  <span className="text-[#0B6E5B]">Hata yakala, SEO ile sat, kârını koru.</span>
                </>
              )}
            </h1>

            <p className="text-base text-zinc-700 leading-relaxed max-w-xl">
              {isEn ? (
                <>
                  <strong>ShopLens v1.8</strong> opens in your Chrome side panel on Trendyol,
                  Hepsiburada, N11, Amazon (TR &amp; Global), Etsy, Shopify, WooCommerce, and custom
                  stores. Catch return &amp; health-claim risks, simulate SEO &amp; campaign
                  discounts, compute Break-Even ROAS/ACOS, track rival prices, and plan stock &amp;
                  cashflow in seconds.
                </>
              ) : (
                <>
                  <strong>ShopLens v1.8</strong>; Trendyol, Hepsiburada, N11, Amazon (TR &amp;
                  Global), Etsy ve ikas, Ticimax, Shopify gibi tüm mağazalarda Chrome yan panelinizde
                  açılır. İade ve mevzuat risklerini yakalar, SEO &amp; kampanya simülasyonu yapar,
                  Başabaş ROAS/ACOS, desi, barem kıyası, nakit akışı ve stok tükenme gününü
                  saniyeler içinde hesaplar.
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B36] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#082c28] transition-colors"
              >
                <Chrome className="h-4 w-4" />
                <span>{isEn ? 'Add to Chrome — Free' : "Chrome'a Ekle — Ücretsiz"}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#moduller"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors"
              >
                <span>{isEn ? 'Explore All Modules' : 'Tüm Modülleri İncele'}</span>
              </a>
            </div>

            <div className="pt-5 border-t border-zinc-200/90 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-[#0B3B36]">
                  {isEn ? '5+ Tabs' : '5 Ana Sekme'}
                </div>
                <div className="text-[11px] text-zinc-600 mt-0.5">
                  {isEn ? 'Audit, Profit, Reviews, Store, Compare' : 'Ürün, Kâr, Yorum, Mağaza, Kıyas'}
                </div>
              </div>
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-amber-700">
                  {isEn ? '12 Sectors' : '12 Kategori'}
                </div>
                <div className="text-[11px] text-zinc-600 mt-0.5">
                  {isEn ? 'Sector-specific audit rules' : 'Özel alıcı karar kuralları'}
                </div>
              </div>
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-emerald-700">
                  {isEn ? 'TR / EN' : 'TR / EN'}
                </div>
                <div className="text-[11px] text-zinc-600 mt-0.5">
                  {isEn ? '100% read-only & local' : 'Salt-okunur & cihazda'}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ShopLensSidePanelPreview lang={lang} />
            <p className="mt-3 text-center text-[11px] text-zinc-500">
              {isEn ? (
                <>
                  Click <strong>Product, Profit, Reviews, Store, and Compare</strong> above to test
                  the interactive preview.
                </>
              ) : (
                <>
                  Yukarıdaki yan paneldeki <strong>Ürün, Kâr, Yorum, Mağaza ve Kıyas</strong>{' '}
                  sekmelerine tıklayarak eklentiyi canlı deneyebilirsiniz.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Supported Platforms Strip */}
      <section id="platformlar" className="py-12 bg-white border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-emerald-800 font-semibold">
                {isEn ? 'Universal Platform Support' : 'Evrensel Altyapı Desteği'}
              </p>
              <h2 className="text-lg font-bold text-[#111318]">
                {isEn
                  ? 'One extension for every major marketplace and custom store'
                  : 'Tek eklenti ile tüm pazaryerleri ve özel e-ticaret siteleriniz'}
              </h2>
            </div>
            <span className="text-xs text-zinc-500">
              {isEn
                ? '+ Any website using JSON-LD / OpenGraph'
                : '+ JSON-LD / OpenGraph kullanan diğer tüm web siteleri'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PLATFORMS.map((p) => (
              <div
                key={p.name}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${p.tone}`}
              >
                <span className="text-xs font-extrabold tracking-tight">{p.name}</span>
                <span className="text-[10px] opacity-80 truncate">{isEn ? p.en : p.tr}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* All Modules Grid */}
      <section id="moduller" className="py-24 bg-[#0B3B36] text-white">
        <div className="max-w-6xl mx-auto px-6 space-y-12">
          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/15 border border-emerald-400/30 px-2.5 py-1 font-mono text-[11px] text-emerald-200">
                <Layers className="h-3.5 w-3.5" />
                <span>{isEn ? 'SHOPLENS v1.8 MODULES' : 'SHOPLENS v1.8 MODÜLLERİ'}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-tight">
                {isEn
                  ? 'One seller cockpit instead of five separate tools.'
                  : 'Beş ayrı araç yerine, tarayıcınızda çalışan tek satıcı kokpiti.'}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-emerald-100/80 leading-relaxed">
              {isEn
                ? 'Stop juggling tabs, spreadsheets, and guesswork. ShopLens reads the product page you are viewing and puts every actionable metric right beside it.'
                : 'Sekmeler arasında dolaşmanıza, Excel formülleriyle uğraşmanıza veya rakip ürün verisini elle not almanıza gerek yok. ShopLens baktığınız sayfayı okur ve ihtiyacınız olan tüm metrikleri yan panelde sunar.'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {modules.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-6 space-y-4 hover:bg-white/[0.09] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${m.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-200/80">
                      {m.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{m.title}</h3>
                  <p className="text-xs text-emerald-50/80 leading-relaxed">{m.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#082E2A] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="text-sm font-bold text-white">
                {isEn
                  ? '12 Category-Specific Buyer Decision Rules'
                  : '12 Kategoriye Özel Alıcı Karar Kuralları'}
              </div>
              <div className="text-xs text-emerald-200/80">
                {isEn
                  ? 'Automatically checks the critical specs shoppers verify before buying'
                  : 'Her kategoride müşterinin satın almadan önce aradığı kritik bilgiler otomatik taranır'}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <span
                  key={cat}
                  className="rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-100"
                >
                  {cat}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* NEW in v1.8 Highlight Grid */}
      <section id="yenilikler" className="py-16 bg-white border-b border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-800 font-semibold">
                {isEn ? 'NEW IN v1.7 & v1.8' : 'v1.7 & v1.8 İLE EKLENENLER'}
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
                {isEn
                  ? 'Built for higher profit and faster daily workflows'
                  : 'Satış artıran ve zaman kazandıran en güncel eklenti araçları'}
              </h2>
            </div>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 font-mono text-[11px] font-bold text-emerald-900">
              {isEn ? 'Live on Chrome Web Store • 82/82 Verified' : "Chrome Web Store'da Yayında • 82/82 Doğrulandı"}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {v16Highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-zinc-200 bg-[#FAFAF9] p-5 space-y-2.5 hover:border-[#0B3B36] transition-colors"
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B3B36] text-emerald-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[#111318]">{item.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* BYOK Section */}
      <section
        id="kendi-ai"
        className="py-24 bg-gradient-to-br from-[#FBF6EE] via-[#FAFAF9] to-[#EBF6F2] border-b border-zinc-200/80"
      >
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 border border-amber-200 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-900">
              <KeyRound className="h-3.5 w-3.5" />
              <span>{isEn ? 'BRING YOUR OWN AI KEY (BYOK)' : 'KENDİ AI ANAHTARINI KULLAN (BYOK)'}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111318] leading-tight">
              {isEn ? (
                <>
                  Run key-free locally, or plug in your own{' '}
                  <span className="text-[#0B6E5B]">Gemini or OpenAI</span> key.
                </>
              ) : (
                <>
                  İster anahtarsız kullanın, ister kendi{' '}
                  <span className="text-[#0B6E5B]">Gemini veya OpenAI</span> anahtarınızı bağlayın.
                </>
              )}
            </h2>
            <p className="text-sm text-zinc-700 leading-relaxed">
              {isEn
                ? 'ShopLens works immediately with local rules. For deeper contextual insights, enter your own Google Gemini or OpenAI API key in Settings — requests go straight from your browser with zero middleman server.'
                : 'ShopLens varsayılan olarak hiçbir anahtar gerektirmeden yerel kurallarla çalışır. Daha derin analiz istediğinizde Ayarlar sekmesinden kendi Google Gemini veya OpenAI API anahtarınızı girin; istekler aracı sunucu olmadan doğrudan tarayıcınızdan sağlayıcıya gönderilir.'}
            </p>

            <div className="space-y-2.5 pt-1 text-sm text-zinc-800">
              {(isEn
                ? [
                    ['Product → Issues:', 'Contextual AI findings tagged alongside local deterministic rules'],
                    ['Product → SEO:', 'Tailored high-CTR titles, conversion copy, and keywords'],
                    ['Review Miner:', 'AI-assisted FAQ copy synthesized from real customer reviews'],
                    ['Vision AI (OCR):', 'Inspects actual photos for color mismatch & label numbers (ml/g/pcs)'],
                    ['Compare Strategy:', 'Actionable “How to Beat Competitor?” checklist'],
                    ['Privacy & Fallback:', 'Key stays in chrome.storage.local with automatic fallback on overload'],
                  ]
                : [
                    ['Ürün → Hata:', 'Yerel kurallara ek bağlamsal AI bulguları (AI rozetiyle)'],
                    ['Ürün → SEO & Satış:', 'Ürüne özel yüksek tıklamalı 3 başlık, açıklama ve anahtar kelimeler'],
                    ['Yorum Madencisi:', 'Gerçek müşteri yorum ve sorularından AI destekli SSS paragrafı'],
                    ['Görsel Vision AI (OCR):', 'Fotoğrafları okuyup renk farkını ve kutu/etiket yazılarını başlıkla kıyaslar'],
                    ['Rakip Kıyas Stratejisi:', '“Rakibi Nasıl Geçerim?” AI aksiyon listesi'],
                    ['Cihaz İçi Gizlilik:', 'Anahtarınız yalnızca chrome.storage.local içinde saklanır; 503 yoğunlukta yerel moda döner'],
                  ]
              ).map(([title, desc]) => (
                <div key={title} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>{title}</strong> {desc}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[440px] rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_20px_50px_-24px_rgba(11,59,54,0.22)] space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div>
                  <div className="text-sm font-bold text-[#111318]">
                    {isEn ? 'AI & Working Mode' : 'Yapay Zekâ & Çalışma Modu'}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {isEn ? 'ShopLens Settings (⚙) preview' : 'ShopLens Ayarlar (⚙) görünümü'}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                  <Sparkles className="h-3 w-3" />
                  BYOK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1 text-[11px] font-bold">
                <div className="rounded-md py-1.5 text-center text-zinc-500">
                  {isEn ? 'Local Mode' : 'Yerel Mod'}
                </div>
                <div className="rounded-md bg-[#0B3B36] py-1.5 text-center text-white shadow-2xs">
                  {isEn ? 'BYOK AI' : 'Kendi AI (BYOK)'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border-2 border-[#0B3B36] bg-emerald-50/70 p-2.5 text-center">
                  <div className="text-xs font-bold text-[#0B3B36]">Google Gemini</div>
                  <div className="font-mono text-[10px] text-emerald-800 mt-0.5">
                    gemini-2.5-flash
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-2.5 text-center">
                  <div className="text-xs font-bold text-zinc-700">OpenAI</div>
                  <div className="font-mono text-[10px] text-zinc-500 mt-0.5">gpt-4o-mini</div>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-500 flex items-center justify-between">
                <span>AIza••••••••••••••••••••</span>
                <span className="text-[10px] font-sans font-semibold text-emerald-700">
                  {isEn ? 'Stored locally' : 'Cihazda saklanır'}
                </span>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                {isEn
                  ? '✓ Google Gemini (gemini-2.5-flash) connected!'
                  : '✓ Google Gemini (gemini-2.5-flash) bağlantısı başarılı!'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scenarios Section */}
      <section id="senaryolar" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6 space-y-16">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-amber-800 font-semibold">
              {isEn ? 'Real-World Workflows' : 'Gerçek Kullanım Senaryoları'}
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111318]">
              {isEn
                ? 'How ShopLens upgrades your daily selling workflow'
                : 'ShopLens günlük satıcı iş akışınızda neleri değiştirir?'}
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-[#F2FAF7] to-white p-6 sm:p-10">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-emerald-200/60 shadow-md">
                <img
                  src="/images/warehouse-returns.jpg"
                  alt={isEn ? 'E-commerce return prevention quality check' : 'E-ticaret paketleme ve kalite kontrol'}
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#0B3B36]/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">
                    {isEn ? 'Return & Profit Protection' : 'İade & Kâr Koruması'}
                  </span>
                  <span className="font-mono text-emerald-300">
                    {isEn ? 'Product + Profit Tab' : 'Ürün + Kâr Sekmesi'}
                  </span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex rounded-lg bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
                {isEn ? 'Missing specs & hidden return loss' : 'Eksik bilgi & görünmeyen iade zararı'}
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                {isEn
                  ? 'Fix return-heavy listings & see true net profit instantly'
                  : 'İade yiyen ilanı düzeltin, gerçek kârınızı tek ekranda görün'}
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                {isEn
                  ? 'Unit mismatches, missing size ranges, and misleading claims cost you round-trip shipping every week. ShopLens catches conflicts, generates a printable A6 care card, and computes net profit after desi shipping and returns.'
                  : 'Ölçü birimi uyuşmazlığı, unutulan beden aralığı veya gerçek dışı vaatler her ay gidiş-dönüş kargo zararı üretir. ShopLens çelişkileri yakalar, kutu içi A6 bakım kartı üretir ve desi + iade sonrası gerçek net kârı hesaplar.'}
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#FFF9F0] to-white p-6 sm:p-10">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-4">
              <span className="inline-flex rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                {isEn ? 'Low CTR & blurry product photos' : 'Düşük tıklanma & zayıf görsel kalitesi'}
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                {isEn
                  ? 'Simulate higher SEO scores & convert more buyers'
                  : 'SEO puanını simüle edin, net görseller ve hazır SSS ile satın'}
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                {isEn
                  ? 'Preview exact score jumps across 3 new titles, copy platform-matched Etsy 13 tags or Amazon 5 bullets, catch low-res images, and turn real buyer reviews into ready-to-paste FAQ copy.'
                  : '3 yeni başlıkta gerçek puan artışını görün, ilgili pazaryerinde Etsy 13 etiket veya Amazon 5 bullet kopyalayın, düşük çözünürlüklü görselleri yakalayın ve müşteri sorularını hazır SSS paragrafına dönüştürün.'}
              </p>
            </div>
            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative overflow-hidden rounded-2xl border border-amber-200/70 shadow-md">
                <img
                  src="/images/product-photo-audit.jpg"
                  alt={isEn ? 'Product studio photography quality check' : 'Ürün stüdyo kalite kontrolü'}
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-amber-950/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">
                    {isEn ? 'SEO, Vision AI & Reviews' : 'SEO, Görsel & Yorum Analizi'}
                  </span>
                  <span className="font-mono text-amber-300">
                    {isEn ? 'SEO + Images + Reviews' : 'SEO + Görsel + Yorum'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-sky-200/80 bg-gradient-to-br from-[#F0F7FF] to-white p-6 sm:p-10">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 shadow-md">
                <img
                  src="/images/ecommerce-team.jpg"
                  alt={isEn ? 'E-commerce team auditing multiple listings' : 'E-ticaret ekibi toplu ürün analizi'}
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-slate-900/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">
                    {isEn ? 'Store Scan, Watchlist & Batch' : 'Mağaza, Watchlist & Toplu Denetim'}
                  </span>
                  <span className="font-mono text-sky-300">
                    {isEn ? 'Store + Compare Tab' : 'Mağaza + Kıyas Sekmesi'}
                  </span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex rounded-lg bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
                {isEn ? 'Built for growing teams & agencies' : 'Ekipler & ajanslar için toplu hız'}
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                {isEn
                  ? 'Scan 60+ store cards or batch-audit 20 URLs into one CSV'
                  : '60+ ürünü tarayın veya 20 linki topluca denetleyip Excel alın'}
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                {isEn
                  ? 'Teams can scan an entire storefront in seconds, track up to 50 competitor URLs in Watchlist, batch-audit 20 product links sequentially, and send white-label PDF reports directly to clients.'
                  : 'Ekipler tüm mağazayı saniyeler içinde tarayabilir, 50 rakip ürünü Watchlist ile takip edebilir, 20 ürün linkini arka planda sırayla denetleyip müşteriye markalı (White-Label) PDF rapor sunabilir.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Installation */}
      <section id="nasil-kurulur" className="py-24 bg-[#111827] text-white">
        <div className="max-w-6xl mx-auto px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/15 border border-emerald-400/30 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                <span>{isEn ? 'READY IN 30 SECONDS' : '30 SANİYEDE HAZIR'}</span>
              </div>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em]">
                {isEn
                  ? 'Start immediately — no account or API key required.'
                  : 'Hesap açmadan, API anahtarı girmeden hemen başlayın.'}
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
              <Lock className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>
                {isEn ? '100% read-only · Data stays on device' : '%100 salt-okunur · Veriler cihazınızda kalır'}
              </span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {(isEn
              ? [
                  {
                    step: '01',
                    title: 'Add from Chrome Web Store',
                    desc: 'Install in one click directly from the official Chrome Web Store listing — no zip or developer mode needed.',
                  },
                  {
                    step: '02',
                    title: 'Open Any Product or Store',
                    desc: 'Visit Trendyol, Hepsiburada, N11, Amazon (TR/Global), Etsy, Shopify, WooCommerce, or your custom store.',
                  },
                  {
                    step: '03',
                    title: 'Audit in One Click',
                    desc: 'Click the ShopLens icon to get return-risk checks, SEO scores, market pricing, desi profit math & A6 care cards.',
                  },
                ]
              : [
                  {
                    step: '01',
                    title: "Chrome Web Store'dan Ekle",
                    desc: 'Resmi Chrome Web Store sayfasından tek tıkla kurun — ZIP veya Geliştirici Modu gerekmez.',
                  },
                  {
                    step: '02',
                    title: 'Ürün veya Mağaza Aç',
                    desc: 'Trendyol, Hepsiburada, N11, Amazon (TR/Global), Etsy ya da kendi ikas/Ticimax/Shopify mağazanıza girin.',
                  },
                  {
                    step: '03',
                    title: 'Tek Tıkla Analiz Et',
                    desc: 'Araç çubuğundaki ShopLens ikonuna tıklayın. Check-Up, SEO, desi/kâr, piyasa fiyatları ve A6 bakım kartı yan panelde hazır.',
                  },
                ]
            ).map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 space-y-3"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/30 font-mono text-xs font-bold text-emerald-300">
                  {item.step}
                </span>
                <h3 className="text-lg font-bold text-white">{item.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Fast Demo Flow */}
      <section className="py-16 bg-[#F7F7F5] border-t border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-800 font-semibold">
                {isEn ? 'Results in 10 Seconds' : '10 Saniyede Sonuç'}
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
                {isEn
                  ? 'Open any listing, make it retail-ready in 4 steps'
                  : 'Tek tıkla ilanınızı açın, 4 adımda satışa hazırlayın'}
              </h2>
            </div>
            <span className="text-xs text-zinc-500">
              {isEn
                ? 'v1.8: ROAS/ACOS • Shipping Tiers • Price War • Compliance • Opportunity Scan • Cashflow & Stock'
                : 'v1.8: ROAS/ACOS • Barem • Fiyat Savaşı • Mevzuat • Fırsat Kelime • Nakit Akışı & Stok'}
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(isEn
              ? [
                  { n: '01', t: 'Check-Up & Flaws', d: 'Spots mismatched specs, missing tables, and low-resolution photos instantly.' },
                  { n: '02', t: 'SEO Score Simulator', d: 'Previews score jumps across 3 new titles plus Etsy 13 tags / Amazon 5 bullets.' },
                  { n: '03', t: 'Market & Watchlist', d: 'Extracts min–max competitor prices and tracks % changes over time.' },
                  { n: '04', t: 'Desi, Profit & A6 Card', d: 'Calculates net margin after shipping & returns and prints an A6 care card.' },
                ]
              : [
                  { n: '01', t: 'Check-Up & Hata', d: 'Çelişkili ölçü/materyal, eksik tablo ve düşük görsel çözünürlüğünü anında listeler.' },
                  { n: '02', t: 'SEO Skor Simülatörü', d: '3 yeni başlık ve Etsy 13 etiket / Amazon 5 bullet ile puanınızın kaça çıkacağını önceden gösterir.' },
                  { n: '03', t: 'Piyasa & Watchlist', d: 'Aynı/benzer ürünlerin en düşük–en yüksek fiyatını çeker, beğendiklerinizi fiyat takibine alır.' },
                  { n: '04', t: 'Desi, Kâr & A6 Kart', d: 'Desi/kargo, reklam ve iade sonrası net kârı hesaplar; kutu içi iade önleyici bakım kartını PDF basar.' },
                ]
            ).map((s) => (
              <div key={s.n} className="rounded-2xl border border-zinc-200 bg-white p-5 space-y-2">
                <span className="inline-flex rounded-md bg-[#0B3B36] px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                  {s.n}
                </span>
                <h3 className="text-sm font-bold text-[#111318]">{s.t}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <PricingSection lang={lang} />
      <FaqSection lang={lang} />

      {/* Bottom CTA */}
      <section className="py-16 bg-gradient-to-r from-[#0B3B36] via-[#0F4C46] to-[#111827] text-white">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isEn
                ? 'Start managing your store smarter today.'
                : 'Mağazanızı daha akıllı yönetmeye bugün başlayın.'}
            </h2>
            <p className="mt-1.5 text-sm text-emerald-100/80">
              {isEn
                ? 'ShopLens is free to try locally. Setup takes 30 seconds.'
                : 'ShopLens Chrome eklentisi yerel modda ücretsizdir. Kurulum 30 saniye sürer.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="#fiyatlandirma"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B3B36] hover:bg-emerald-50 transition-colors"
            >
              <Chrome className="h-4 w-4" />
              <span>{isEn ? 'See Pricing & Buy' : 'Fiyatları Gör & Satın Al'}</span>
            </a>
            <a
              href="#moduller"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <span>{isEn ? 'Explore Modules' : 'Modülleri İncele'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-200 bg-white py-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-white">
              <ScanSearch className="h-4 w-4 text-emerald-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#111318]">ShopLens</div>
              <div className="text-xs text-zinc-500">
                {isEn
                  ? 'Standalone E-Commerce Quality, SEO, Profit & Competitor Chrome Extension'
                  : 'Bağımsız E-Ticaret Kalite, SEO, Kâr & Rakip Analiz Chrome Eklentisi'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-zinc-600">
            <a href="#moduller" className="hover:text-[#0B3B36]">
              {isEn ? 'Modules' : 'Modüller'}
            </a>
            <a href="#yenilikler" className="hover:text-[#0B3B36]">
              {isEn ? "What's New" : 'Yenilikler'}
            </a>
            <a href="#kendi-ai" className="hover:text-[#0B3B36]">
              {isEn ? 'BYOK AI' : 'Kendi AI'}
            </a>
            <a href="#platformlar" className="hover:text-[#0B3B36]">
              {isEn ? 'Platforms' : 'Platformlar'}
            </a>
            <a href="#nasil-kurulur" className="hover:text-[#0B3B36]">
              {isEn ? 'Setup' : 'Kurulum'}
            </a>
            <a href="#fiyatlandirma" className="hover:text-[#0B3B36]">
              {isEn ? 'Pricing' : 'Fiyatlandırma'}
            </a>
            <a href="#sss" className="hover:text-[#0B3B36]">
              {isEn ? 'FAQ' : 'SSS'}
            </a>
            <a href="/gizlilik" className="hover:text-[#0B3B36]">
              {isEn ? 'Privacy Policy' : 'Gizlilik Politikası'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
