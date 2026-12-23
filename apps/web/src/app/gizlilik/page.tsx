import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, Lock, ScanSearch, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Gizlilik Politikası — ShopLens Chrome Eklentisi',
  description:
    'ShopLens Chrome eklentisinin veri gizliliği, yerel saklama, salt-okunur çalışma ve isteğe bağlı BYOK yapay zekâ veri işleme politikası.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111318]">
      <header className="border-b border-zinc-200/80 bg-white">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B3B36] text-white">
              <ScanSearch className="h-4 w-4 text-emerald-300" />
            </div>
            <span className="text-[16px] font-extrabold tracking-tight text-[#111318]">
              ShopLens
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-[#0B3B36]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Ana Sayfaya Dön</span>
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-14 space-y-10">
        <div className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            Chrome Web Store Uyumlu Gizlilik Bildirimi
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em]">
            ShopLens Gizlilik Politikası
          </h1>
          <p className="text-sm text-zinc-500">Son güncelleme: 23 Aralık 2026 · Sürüm: v1.4.0</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 flex items-start gap-3 text-sm text-emerald-950">
          <Lock className="h-5 w-5 text-emerald-800 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Kısa özet:</strong> ShopLens, ürün verilerinizi veya API anahtarlarınızı
            geliştirici sunucularına <strong>göndermez</strong>, <strong>toplamaz</strong>,{' '}
            <strong>satmaz</strong> ve reklam/izleme amacıyla kullanmaz. Eklenti varsayılan olarak
            %100 tarayıcınızda yerel ve salt-okunur çalışır.
          </p>
        </div>

        <div className="space-y-8 text-sm text-zinc-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">1. Hangi Verileri Okuruz?</h2>
            <p>
              ShopLens yalnızca kullanıcı yan panelde ilgili butona tıkladığında (ör.{' '}
              <em>&ldquo;Bu Ürünü Denetle&rdquo;</em>, <em>&ldquo;Sayfadaki Yorum &amp; Soruları
              Tara&rdquo;</em>, <em>&ldquo;Mağaza Ürünlerini Tara&rdquo;</em>) o an açık olan ürün
              veya mağaza sekmesindeki kamuya açık sayfa bilgilerini (başlık, açıklama, marka,
              kategori, fiyat, stok, özellik tablosu, ürün görseli bağlantıları, diğer satıcılar,
              benzer ürünler ve görünür yorum/sorular) <strong>salt-okunur</strong> olarak inceler.
            </p>
            <p>
              ShopLens tarama geçmişinizi, parolalarınızı, ödeme kartı bilgilerinizi veya kişisel
              iletişim verilerinizi <strong>okumaz</strong> ve web sayfasındaki hiçbir alanı
              onayınız olmadan <strong>değiştirmez</strong>.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">2. Veriler Nerede Saklanır?</h2>
            <p>
              Eklentideki yerel denetim geçmişi (son 20 denetim), karşılaştırma için sabitlediğiniz
              iki ürün özeti (A ve B) ve ayarlarınız yalnızca kendi bilgisayarınızda, tarayıcının{' '}
              <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-xs">
                chrome.storage.local
              </code>{' '}
              alanında saklanır. Bu verileri istediğiniz an <em>Geçmiş → Temizle</em> butonuyla veya
              eklentiyi kaldırarak silebilirsiniz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">
              3. İsteğe Bağlı Yapay Zekâ (BYOK — Google Gemini &amp; OpenAI)
            </h2>
            <p>
              Kullanıcı kendi isteğiyle <em>Ayarlar → Kendi AI</em> bölümünden kendi{' '}
              <strong>Google Gemini</strong> veya <strong>OpenAI</strong> API anahtarını girerse:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                API anahtarı yalnızca kullanıcının tarayıcısında (
                <code className="rounded bg-zinc-200/70 px-1 py-0.5 font-mono text-xs">
                  chrome.storage.local
                </code>
                ) saklanır.
              </li>
              <li>
                AI analizi tetiklendiğinde ilgili ürün metni, yorumlar veya (Vision AI seçilirse) en
                fazla 3 ürün görseli aracı bir sunucu olmadan doğrudan kullanıcının seçtiği resmi
                API uç noktasına (<code className="font-mono text-xs">generativelanguage.googleapis.com</code>{' '}
                veya <code className="font-mono text-xs">api.openai.com</code>) gönderilir.
              </li>
              <li>
                Bu istekler ilgili sağlayıcının (Google veya OpenAI) kendi gizlilik ve kullanım
                koşullarına tabidir.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">
              4. Lisans Doğrulama ve İsteğe Bağlı Bulut API
            </h2>
            <p>
              Ücretli <strong>Pro</strong> veya <strong>Ekip</strong> lisansı satın alan
              kullanıcılar eklenti ayarlarında lisans anahtarını etkinleştirdiğinde, yalnızca lisans
              kodu ve tarayıcıya özel rastgele anonim bir cihaz kimliği (<code>deviceId</code>),
              cihaz hakkı kontrolü amacıyla <code>shoplens-ext.netlify.app/api/license/*</code>{' '}
              adresine gönderilir ve sonuç 7 gün boyunca yerelde önbelleğe alınır. Ürün başlıkları,
              görselleri veya müşteri yorumları bu servise <strong>gönderilmez</strong>.
            </p>
            <p>
              <em>Ayarlar → Bulut API</em> bölümü ise yalnızca kullanıcının kendi yapılandırdığı API
              adresi ve anahtarıyla çalışır; varsayılan olarak kapalıdır ve kullanıcı anahtar
              girmediği sürece hiçbir dış sunucuya istek gönderilmez.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">5. Kullanılan Chrome İzinleri</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <strong>activeTab &amp; scripting:</strong> Kullanıcının tetiklediği aktif ürün veya
                mağaza sayfasından ürün bilgilerini salt-okunur okumak için.
              </li>
              <li>
                <strong>storage:</strong> Yerel denetim geçmişi, kıyaslanan ürünler ve isteğe bağlı
                kullanıcı ayarlarını cihaz içinde saklamak için.
              </li>
              <li>
                <strong>sidePanel:</strong> Analiz sonuçlarını sayfa düzenini bozmadan Chrome yan
                panelinde göstermek için.
              </li>
              <li>
                <strong>host_permissions / optional_host_permissions:</strong> Desteklenen
                pazaryerlerinde, resmi Gemini/OpenAI API uç noktalarında ve kullanıcının onayladığı
                özel e-ticaret sitelerinde veri okuma ve Vision AI görsel analizi için.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">6. Veri Satışı ve İzleme Politikası</h2>
            <p>
              ShopLens hiçbir üçüncü taraf analitik, reklam ağı, çerez izleyici veya veri simsarı
              ile veri paylaşmaz. Kullanıcı verileri kredi değerlendirmesi, reklam hedeflemesi veya
              eklentinin temel amacı dışında hiçbir amaçla kullanılmaz.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#111318]">7. Değişiklikler ve İletişim</h2>
            <p>
              Bu gizlilik politikasında yapılacak güncellemeler bu sayfada yayınlanır. Sorularınız
              veya gizlilik talepleriniz için eklentiyi edindiğiniz Shopier mağaza / destek kanalı
              üzerinden bizimle iletişime geçebilirsiniz.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
