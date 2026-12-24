import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Chrome,
  Image as ImageIcon,
  KeyRound,
  Layers,
  Lock,
  MessageSquareText,
  ScanSearch,
  Sparkles,
  Store,
  Zap,
} from 'lucide-react';
import {
  FaqSection,
  PricingSection,
  ShopLensSidePanelPreview,
} from '@/components/landing-interactive';

const PLATFORMS = [
  { name: 'Trendyol', tag: 'Pazaryeri + Mağaza', tone: 'bg-orange-50 border-orange-200 text-orange-900' },
  { name: 'Hepsiburada', tag: 'Pazaryeri + Mağaza', tone: 'bg-amber-50 border-amber-200 text-amber-900' },
  { name: 'N11', tag: 'Pazaryeri', tone: 'bg-rose-50 border-rose-200 text-rose-900' },
  { name: 'Amazon', tag: 'TR & Global', tone: 'bg-sky-50 border-sky-200 text-sky-900' },
  { name: 'Etsy', tag: 'Global / SEO', tone: 'bg-orange-50 border-orange-300 text-orange-950' },
  { name: 'ikas', tag: 'Özel Mağaza', tone: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { name: 'Ticimax', tag: 'Özel Mağaza', tone: 'bg-teal-50 border-teal-200 text-teal-900' },
  { name: 'IdeaSoft', tag: 'Özel Mağaza', tone: 'bg-cyan-50 border-cyan-200 text-cyan-900' },
  { name: 'Shopify', tag: 'Global', tone: 'bg-lime-50 border-lime-200 text-lime-900' },
  { name: 'WooCommerce', tag: 'WordPress', tone: 'bg-stone-100 border-stone-300 text-stone-800' },
];

const MODULES = [
  {
    icon: ScanSearch,
    badge: 'Ürün • Check-Up & Hata',
    color: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
    title: 'Ürün Check-Up & İade Önleyici Denetim',
    desc: '8 maddelik ürün sağlık skoru (%), yerel fiyat değişim hafızası, ham veri doğrulama ve çapraz alan çelişki dedektörü. Markalı (White-Label) PDF müşteri raporu veya Excel/CSV olarak tek tıkla indirir.',
  },
  {
    icon: Sparkles,
    badge: 'Ürün • SEO & Satış',
    color: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
    title: 'SEO & Satış Metni Motoru',
    desc: 'Ürüne özel 0–100 SEO puanı verir; 3 adet yüksek tıklanabilirlikli başlık ve gerçek teknik özellikleri kullanan satış odaklı + iade önleyici açıklama taslağı hazırlar.',
  },
  {
    icon: ImageIcon,
    badge: 'Ürün • Vision AI',
    color: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
    title: 'Görsel Çözünürlük & Vision AI (OCR)',
    desc: 'Tüm ürün fotoğraflarının piksel boyutunu ölçer. Kendi Gemini/OpenAI anahtarınızla fotoğrafları inceleyip renk farkını ve kutu/etiket yazılarını (ml, gr, adet) başlıkla karşılaştırır.',
  },
  {
    icon: Calculator,
    badge: 'Kâr Modülü',
    color: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
    title: 'Gerçek Net Kâr, Reklam & Stopaj',
    desc: 'Fiyatı sayfadan otomatik çeker. Alış, komisyon, reklam (%), hizmet bedeli, stopaj (%), KDV ve gidiş/iade kargoyu düşerek gerçek net kârı ve 1 iadenin sildiği siparişi hesaplar.',
  },
  {
    icon: MessageSquareText,
    badge: 'Yorum Modülü',
    color: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
    title: 'Yorum Analizi (Olumlu / Şikâyet / Soru)',
    desc: 'Sayfadaki müşteri yorum ve sorularını gerçek içeriklerine göre Olumlu, Şikâyet ve Soru olarak ayırır; açıklamaya yapıştırılacak hazır bilgilendirme metnini çıkarır.',
  },
  {
    icon: Store,
    badge: 'Piyasa • Mağaza • Excel',
    color: 'bg-teal-500/20 text-teal-200 border-teal-400/30',
    title: 'Piyasa Fiyatları, Etsy/Amazon & Excel',
    desc: 'En Düşük / Ortalama / En Yüksek rakip fiyatları, Etsy 13 etiket (≤20 krk), Amazon 5 bullet point + backend search terms, ters kâr hesabı (USD/EUR kur) ve TR/EN arayüz desteği.',
  },
];

const CATEGORIES = [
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

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111318]">
      {/* Sticky Minimal Navigation */}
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
                v1.6
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-zinc-600">
            <a href="#platformlar" className="hover:text-[#0B3B36] transition-colors">
              Platformlar
            </a>
            <a href="#moduller" className="hover:text-[#0B3B36] transition-colors">
              Modüller
            </a>
            <a href="#kendi-ai" className="hover:text-[#0B3B36] transition-colors">
              Kendi AI (BYOK)
            </a>
            <a href="#senaryolar" className="hover:text-[#0B3B36] transition-colors">
              Senaryolar
            </a>
            <a href="#nasil-kurulur" className="hover:text-[#0B3B36] transition-colors">
              Kurulum
            </a>
            <a href="#fiyatlandirma" className="hover:text-[#0B3B36] transition-colors">
              Fiyatlandırma
            </a>
            <a href="#sss" className="hover:text-[#0B3B36] transition-colors">
              SSS
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#fiyatlandirma"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B36] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#082c28] transition-colors shadow-xs"
            >
              <Chrome className="h-3.5 w-3.5" />
              <span>Satın Al / Başla</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section: Editorial Value Prop + Interactive ShopLens Side Panel Preview */}
      <section
        id="ust"
        className="relative overflow-hidden bg-gradient-to-br from-[#FBF6EE] via-[#FAFAF9] to-[#E6F4EF] pt-14 pb-20 lg:pt-20 lg:pb-24 border-b border-zinc-200/80"
      >
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/90 px-3.5 py-1.5 text-[11px] font-semibold text-emerald-950 shadow-2xs">
              <Chrome className="h-3.5 w-3.5 text-emerald-700" />
              <span>Bağımsız Chrome Eklentisi (Manifest V3) · Yerel Mod + Kendi AI (BYOK)</span>
            </div>

            <h1 className="text-4xl sm:text-[50px] font-extrabold tracking-[-0.035em] text-[#111318] leading-[1.06]">
              Her e-ticaret sitesinde tek tıkla:{' '}
              <span className="text-[#0B6E5B]">Hata yakala, SEO ile sat, kârını koru.</span>
            </h1>

            <p className="text-base text-zinc-700 leading-relaxed max-w-xl">
              <strong>ShopLens</strong>; Trendyol, Hepsiburada, N11, Amazon TR ve ikas, Ticimax,
              Shopify gibi tüm mağazalarda Chrome yan panelinizde açılır. İlan çelişkilerini
              düzeltir, satış odaklı başlık-açıklama yazar, yorumları SSS&apos;ye çevirir ve iade
              sonrası net kârınızı saniyeler içinde hesaplar.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#nasil-kurulur"
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B36] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-[#082c28] transition-colors"
              >
                <Chrome className="h-4 w-4" />
                <span>Ücretsiz Kur &amp; Hemen Dene</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#moduller"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 transition-colors"
              >
                <span>5 Modülü İncele</span>
              </a>
            </div>

            <div className="pt-5 border-t border-zinc-200/90 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-[#0B3B36]">5 Modül</div>
                <div className="text-[11px] text-zinc-600 mt-0.5">Hata, SEO, Kâr, Yorum, Kıyas</div>
              </div>
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-amber-700">12 Kategori</div>
                <div className="text-[11px] text-zinc-600 mt-0.5">Özel alıcı karar kuralları</div>
              </div>
              <div className="rounded-xl bg-white/85 border border-zinc-200/70 p-3">
                <div className="font-mono text-sm font-extrabold text-emerald-700">Salt-Okunur</div>
                <div className="text-[11px] text-zinc-600 mt-0.5">Onaysız değişiklik yok</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <ShopLensSidePanelPreview />
            <p className="mt-3 text-center text-[11px] text-zinc-500">
              Yukarıdaki yan paneldeki <strong>Ürün, Kâr, Yorum, Mağaza ve Kıyas</strong> sekmelerine
              tıklayarak eklentiyi canlı deneyebilirsiniz.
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
                Evrensel Altyapı Desteği
              </p>
              <h2 className="text-lg font-bold text-[#111318]">
                Tek eklenti ile tüm pazaryerleri ve özel e-ticaret siteleriniz
              </h2>
            </div>
            <span className="text-xs text-zinc-500">
              + JSON-LD / OpenGraph kullanan diğer tüm web siteleri
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {PLATFORMS.map((p) => (
              <div
                key={p.name}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 ${p.tone}`}
              >
                <span className="text-xs font-extrabold tracking-tight">{p.name}</span>
                <span className="text-[10px] opacity-80 truncate">{p.tag}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* All Modules Grid (Deep Forest Emerald Editorial Band) */}
      <section id="moduller" className="py-24 bg-[#0B3B36] text-white">
        <div className="max-w-6xl mx-auto px-6 space-y-12">
          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/15 border border-emerald-400/30 px-2.5 py-1 font-mono text-[11px] text-emerald-200">
                <Layers className="h-3.5 w-3.5" />
                <span>SHOPLENS v1.6 MODÜLLERİ</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-tight">
                Beş ayrı araç yerine, tarayıcınızda çalışan tek satıcı kokpiti.
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-emerald-100/80 leading-relaxed">
              Sekmeler arasında dolaşmanıza, Excel formülleriyle uğraşmanıza veya rakip ürün verisini
              elle not almanıza gerek yok. ShopLens baktığınız sayfayı okur ve ihtiyacınız olan tüm
              metrikleri yan panelde sunar.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {MODULES.map((m) => {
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

          {/* 12 Category Pills */}
          <div className="rounded-2xl border border-white/10 bg-[#082E2A] p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="text-sm font-bold text-white">
                12 Kategoriye Özel Alıcı Karar Kuralları
              </div>
              <div className="text-xs text-emerald-200/80">
                Her kategoride müşterinin satın almadan önce aradığı kritik bilgiler otomatik taranır
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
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

      {/* BYOK — Bring Your Own AI Key (Google Gemini & OpenAI) */}
      <section
        id="kendi-ai"
        className="py-24 bg-gradient-to-br from-[#FBF6EE] via-[#FAFAF9] to-[#EBF6F2] border-b border-zinc-200/80"
      >
        <div className="max-w-6xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-md bg-amber-100 border border-amber-200 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-900">
              <KeyRound className="h-3.5 w-3.5" />
              <span>KENDİ AI ANAHTARINI KULLAN (BYOK)</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111318] leading-tight">
              İster anahtarsız kullanın, ister kendi{' '}
              <span className="text-[#0B6E5B]">Gemini veya OpenAI</span> anahtarınızı bağlayın.
            </h2>
            <p className="text-sm text-zinc-700 leading-relaxed">
              ShopLens varsayılan olarak hiçbir anahtar gerektirmeden yerel kurallarla çalışır.
              Daha derin analiz istediğinizde Ayarlar sekmesinden kendi{' '}
              <strong>Google Gemini</strong> veya <strong>OpenAI</strong> API anahtarınızı girin;
              istekler aracı sunucu olmadan doğrudan tarayıcınızdan sağlayıcıya gönderilir.
            </p>

            <div className="space-y-2.5 pt-1 text-sm text-zinc-800">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Ürün → Hata:</strong> Yerel kurallara ek bağlamsal AI bulguları (
                  <code className="text-xs font-mono bg-amber-100 px-1 rounded">AI</code> rozetiyle)
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Ürün → SEO &amp; Satış:</strong> Ürüne özel yüksek tıklamalı 3 başlık,
                  satış odaklı açıklama ve anahtar kelimeler
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Yorum Madencisi:</strong> Gerçek müşteri yorum ve sorularından{' '}
                  <em>Olumlu / Şikâyet / Soru</em> özeti ve AI destekli SSS paragrafı
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Görsel Vision AI (OCR):</strong> Gerçek ürün fotoğraflarını okuyup{' '}
                  <em>renk farkını</em> ve <em>kutu/etiket yazılarını</em> başlıkla karşılaştırır
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Rakip Kıyas Stratejisi:</strong> İki ürünü yan yana kıyaslayıp{' '}
                  <em>&ldquo;Rakibi Nasıl Geçerim?&rdquo;</em> AI aksiyon listesi
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Cihaz İçi Gizlilik &amp; Kesintisiz Mod:</strong> Anahtarınız yalnızca{' '}
                  <code className="text-xs font-mono bg-zinc-200/70 px-1 rounded">
                    chrome.storage.local
                  </code>{' '}
                  alanında saklanır; 503 yoğunlukta otomatik yedek modele geçer, sorun sürerse yerel
                  moda döner.
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="mx-auto max-w-[440px] rounded-2xl border border-zinc-200 bg-white p-5 shadow-[0_20px_50px_-24px_rgba(11,59,54,0.22)] space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
                <div>
                  <div className="text-sm font-bold text-[#111318]">
                    Yapay Zekâ &amp; Çalışma Modu
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    ShopLens Ayarlar (⚙) görünümü
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                  <Sparkles className="h-3 w-3" />
                  BYOK
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1 text-[11px] font-bold">
                <div className="rounded-md py-1.5 text-center text-zinc-500">Yerel Mod</div>
                <div className="rounded-md bg-[#0B3B36] py-1.5 text-center text-white shadow-2xs">
                  Kendi AI (BYOK)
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
                  Cihazda saklanır
                </span>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                ✓ Google Gemini (gemini-2.5-flash) bağlantısı başarılı!
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real-World Visual Scenarios with Existing Bespoke Photography */}
      <section id="senaryolar" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-6 space-y-16">
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-amber-800 font-semibold">
              Gerçek Kullanım Senaryoları
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] text-[#111318]">
              ShopLens günlük satıcı iş akışınızda neleri değiştirir?
            </h2>
          </div>

          {/* Scenario 1 */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-emerald-200/70 bg-gradient-to-br from-[#F2FAF7] to-white p-6 sm:p-10">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-emerald-200/60 shadow-md">
                <img
                  src="/images/warehouse-returns.jpg"
                  alt="E-ticaret paketleme ve kalite kontrol masasında tekstil ürünü inceleyen operasyon uzmanı"
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-[#0B3B36]/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">İade &amp; Kâr Koruması</span>
                  <span className="font-mono text-emerald-300">Ürün + Kâr Sekmesi</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex rounded-lg bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
                Eksik bilgi &amp; görünmeyen iade zararı
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                İade yiyen ilanı düzeltin, gerçek kârınızı tek ekranda görün
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Ölçü birimi uyuşmazlığı, unutulan beden/numara aralığı veya gerçek dışı vaatler her
                ay gidiş-dönüş kargo zararı üretir. ShopLens ürünü açtığınız anda hem metin
                çelişkilerini gösterir hem de Tahmini İade Oranı sürgüsüyle o ürünün aslında ne
                kadar kâr bıraktığını hesaplar.
              </p>
              <div className="space-y-2 text-sm text-zinc-800">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Tek tıkla kopyalanabilir düzeltme cümlesi ve geliştirilmiş açıklama taslağı</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>Fiyatı sayfadan otomatik çekip komisyon, KDV ve kargoyu anında düşme</span>
                </div>
              </div>
            </div>
          </div>

          {/* Scenario 2 */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-amber-200/80 bg-gradient-to-br from-[#FFF9F0] to-white p-6 sm:p-10">
            <div className="lg:col-span-6 order-2 lg:order-1 space-y-4">
              <span className="inline-flex rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                Düşük tıklanma &amp; zayıf görsel kalitesi
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                Daha iyi SEO başlığı, net fotoğraflar ve müşterinin aradığı cevaplar
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Bulanık fotoğraflar ve eksik anahtar kelimeler ziyaretçiyi rakibe kaçırır.
                ShopLens&apos;in SEO &amp; Satış alt sekmesi 3 yüksek tıklanabilirlikli başlık
                önerirken, Görsel Denetçisi düşük çözünürlüklü kareleri yakalar; Yorum Madencisi
                ise müşteri sorularından hazır SSS paragrafı üretir.
              </p>
              <div className="space-y-2 text-sm text-zinc-800">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>Ürün özelliklerinden beslenen, abartısız ve ikna edici açıklama metni</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>Çözünürlük ve en-boy oranı düşük görseller için anlık uyarı</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative overflow-hidden rounded-2xl border border-amber-200/70 shadow-md">
                <img
                  src="/images/product-photo-audit.jpg"
                  alt="Mat siyah termos, pamuklu çorap, mezura ve renk kartelaları ile ürün stüdyo kalite kontrolü"
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-amber-950/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">SEO, Görsel &amp; Yorum Analizi</span>
                  <span className="font-mono text-amber-300">SEO + Görsel + Yorum</span>
                </div>
              </div>
            </div>
          </div>

          {/* Scenario 3 */}
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center rounded-3xl border border-sky-200/80 bg-gradient-to-br from-[#F0F7FF] to-white p-6 sm:p-10">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 shadow-md">
                <img
                  src="/images/ecommerce-team.jpg"
                  alt="E-ticaret operasyon ekibi dizüstü bilgisayarda ürün listelerini ve numuneleri inceliyor"
                  className="w-full h-[290px] sm:h-[330px] object-cover object-center"
                />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-slate-900/90 backdrop-blur-sm px-4 py-2.5 text-xs text-white flex items-center justify-between">
                  <span className="font-semibold">Mağaza Taraması &amp; Rakip Kıyas</span>
                  <span className="font-mono text-sky-300">Mağaza + Kıyas Sekmesi</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <span className="inline-flex rounded-lg bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-900">
                Yüzlerce ürünü tek tek açma zahmeti
              </span>
              <h3 className="text-2xl font-extrabold tracking-tight text-[#111318]">
                Tüm mağazayı saniyeler içinde tarayın, rakiple farkı görün
              </h3>
              <p className="text-sm text-zinc-700 leading-relaxed">
                Katalog ekipleriniz ve ajanslarınız mağaza sayfasını açıp tek tıkla 60+ ürünü
                tarayabilir; 4.2 yıldız altındaki veya başlık eksiği bulunan ürünler en üstte
                sıralanır. Ardından kendi ürününüzü rakip ilanla kaydedip kalite, SEO, fiyat ve
                görsel adedi açısından yan yana kıyaslarsınız.
              </p>
              <div className="space-y-2 text-sm text-zinc-800">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
                  <span>Marka, yıldız puanı ve adet/ölçü etiketleriyle akıllı kart analizi</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-sky-700 shrink-0 mt-0.5" />
                  <span>Yerel olarak saklanan iki ürünlü anlık Kıyas (A vs B) tablosu</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Installation & Read-Only Privacy Section */}
      <section id="nasil-kurulur" className="py-24 bg-[#111827] text-white">
        <div className="max-w-6xl mx-auto px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-400/15 border border-emerald-400/30 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                <span>30 SANİYEDE HAZIR</span>
              </div>
              <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-[-0.025em]">
                Hesap açmadan, API anahtarı girmeden hemen başlayın.
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-slate-200">
              <Lock className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>%100 salt-okunur · Veriler cihazınızda kalır</span>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: "Chrome'a Yükle",
                desc: 'Eklenti paketini (apps/extension/dist) chrome://extensions üzerinden Geliştirici Modu ile veya Chrome Web Store paketinden ekleyin.',
              },
              {
                step: '02',
                title: 'Ürün veya Mağaza Aç',
                desc: 'Trendyol, Hepsiburada, N11, Amazon TR ya da kendi ikas/Ticimax/Shopify mağazanızdaki herhangi bir ürün veya mağaza sayfasına girin.',
              },
              {
                step: '03',
                title: 'Tek Tıkla Analiz Et',
                desc: 'Araç çubuğundaki ShopLens ikonuna tıklayın. Hata tespiti, SEO metni, kâr hesabı, yorum özeti ve rakip kıyası yan panelde hazır.',
              },
            ].map((item) => (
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

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300">
            <div>
              <strong className="text-white block text-sm">
                Yapay zekâ gücünü kendi anahtarınızla açın
              </strong>
              <span>
                Ayarlar (⚙) sekmesinden Google Gemini veya OpenAI anahtarınızı bağlayıp derin AI
                ürün denetimi, SEO metni ve SSS üretimi alabilirsiniz.
              </span>
            </div>
            <a
              href="#kendi-ai"
              className="shrink-0 inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors"
            >
              <span>BYOK Detayları</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* 30-Second Workflow Demo Band */}
      <section className="py-16 bg-[#F7F7F5] border-t border-zinc-200/80">
        <div className="max-w-6xl mx-auto px-6 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-emerald-800 font-semibold">
                10 Saniyede Sonuç
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
                Tek tıkla ilanınızı açın, 4 adımda satışa hazırlayın
              </h2>
            </div>
            <span className="text-xs text-zinc-500">
              v1.6: Desi/Kargo • Watchlist • Skor Simülatörü • Kutu İçi A6 Kart • Toplu URL Denetim
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { n: '01', t: 'Check-Up & Hata', d: 'Çelişkili ölçü/materyal, eksik tablo ve düşük görsel çözünürlüğünü anında listeler.' },
              { n: '02', t: 'SEO Skor Simülatörü', d: '3 yeni başlık ve Etsy 13 etiket / Amazon 5 bullet ile puanınızın kaça çıkacağını önceden gösterir.' },
              { n: '03', t: 'Piyasa & Watchlist', d: 'Aynı/benzer ürünlerin en düşük–en yüksek fiyatını çeker, beğendiklerinizi fiyat takibine alır.' },
              { n: '04', t: 'Desi, Kâr & A6 Kart', d: 'Desi/kargo, reklam ve iade sonrası net kârı hesaplar; kutu içi iade önleyici bakım kartını PDF basar.' },
            ].map((s) => (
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

      {/* Pricing */}
      <PricingSection />

      {/* FAQ */}
      <FaqSection />

      {/* Bottom CTA Banner */}
      <section className="py-16 bg-gradient-to-r from-[#0B3B36] via-[#0F4C46] to-[#111827] text-white">
        <div className="max-w-5xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Mağazanızı daha akıllı yönetmeye bugün başlayın.
            </h2>
            <p className="mt-1.5 text-sm text-emerald-100/80">
              ShopLens Chrome eklentisi yerel modda ücretsizdir. Kurulum 30 saniye sürer.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href="#fiyatlandirma"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0B3B36] hover:bg-emerald-50 transition-colors"
            >
              <Chrome className="h-4 w-4" />
              <span>Fiyatları Gör &amp; Satın Al</span>
            </a>
            <a
              href="#moduller"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <span>5 Modülü İncele</span>
            </a>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-zinc-200 bg-white py-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-white">
              <ScanSearch className="h-4 w-4 text-emerald-300" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[#111318]">ShopLens</div>
              <div className="text-xs text-zinc-500">
                Bağımsız E-Ticaret Kalite, SEO, Kâr &amp; Rakip Analiz Chrome Eklentisi
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-zinc-600">
            <a href="#moduller" className="hover:text-[#0B3B36]">
              Modüller
            </a>
            <a href="#kendi-ai" className="hover:text-[#0B3B36]">
              Kendi AI (BYOK)
            </a>
            <a href="#platformlar" className="hover:text-[#0B3B36]">
              Platformlar
            </a>
            <a href="#nasil-kurulur" className="hover:text-[#0B3B36]">
              Kurulum
            </a>
            <a href="#fiyatlandirma" className="hover:text-[#0B3B36]">
              Fiyatlandırma
            </a>
            <a href="#sss" className="hover:text-[#0B3B36]">
              SSS
            </a>
            <a href="/gizlilik" className="hover:text-[#0B3B36]">
              Gizlilik Politikası
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
