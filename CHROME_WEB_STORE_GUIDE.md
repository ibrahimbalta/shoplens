# ShopLens — Chrome Web Store Yayınlama Rehberi

Bu dosya, Chrome Web Store Developer Dashboard formuna doğrudan yapıştırabileceğiniz metinleri ve izin gerekçelerini içerir.

## 1. Yükleme Paketi
- **ZIP:** `shoplens-extension-v1.4.0.zip` (proje kök dizininde)
- **İkon:** `apps/extension/public/icons/icon-128.png` (`128×128 px`)
- **Gizlilik Politikası URL:** Canlı web sitenizde `https://<domaininiz>/gizlilik` (yerelde `http://localhost:3001/gizlilik`)

## 2. Single Purpose (Tek Amaç)
```text
E-ticaret satıcılarının aktif ürün ve mağaza sayfalarını salt-okunur analiz ederek ürün Check-Up raporu, çelişki tespiti, SEO/satış önerisi, piyasa fiyat özeti, yorum analizi ve net kâr hesaplaması sunar.
```

## 3. Permission Justifications (İzin Gerekçeleri)
- **`activeTab`**: Kullanıcı yan panelde bir tarama/denetim butonuna tıkladığında yalnızca açık sekmedeki ürün veya mağaza verisini salt-okunur okumak için kullanılır.
- **`scripting`**: Kullanıcı özel e-ticaret altyapılarında (Shopify, WooCommerce, ikas, Ticimax, IdeaSoft, T-Soft vb.) denetim başlattığında salt-okunur içerik okuyucusunu (`content.js`) anlık enjekte etmek için kullanılır.
- **`storage`**: Yerel denetim geçmişi (son 20 ürün), karşılaştırma için sabitlenen A/B ürünleri ve kullanıcının kendi isteğiyle girdiği BYOK API anahtarını cihaz içinde (`chrome.storage.local`) saklamak için kullanılır.
- **`sidePanel`**: Tüm analiz sonuçlarını web sayfasının düzenini bozmadan Chrome yan panelinde göstermek için kullanılır.
- **`host_permissions`**: Desteklenen pazaryerlerinde (Trendyol, Hepsiburada, N11, Amazon TR/Global, Etsy) içerik okuma, resmi BYOK AI uç noktalarına (`generativelanguage.googleapis.com`, `api.openai.com`) doğrudan istek gönderme, Vision AI görsel analizi için ürün CDN görsellerini (`cdn.dsmcdn.com`, `productimages.hepsiburada.net`, `*.akamaized.net`, `m.media-amazon.com`, `i.etsystatic.com`, `cdn.shopify.com`) indirme ve isteğe bağlı ücretli lisans doğrulaması (`https://shoplens-ext.netlify.app/*`) amacıyla kullanılır.
- **`optional_host_permissions` (`https://*/*`)**: Kullanıcı başka bir özel e-ticaret sitesinde denetim veya Vision AI görsel analizi başlattığında, yalnızca kullanıcının onayıyla o siteye geçici erişim sağlamak için kullanılır.

## 4. Privacy Practices (Veri Gizliliği Beyanları)
- **Website content:** Yalnızca kullanıcı tetiklediğinde cihaz içinde işlenir; BYOK modu açıksa kullanıcının kendi anahtarıyla doğrudan seçtiği AI sağlayıcısına (Google Gemini / OpenAI) gider. Geliştirici sunucusuna gönderilmez.
- **No data sold / No advertising / No creditworthiness:** Tüm veri kullanımı kutularında üçüncü taraflara satış ve reklam dışı kullanım olmadığını onaylayın.
- **Remote code:** Hayır (`No, I am not using remote code`). Tüm kod ZIP paketinin içindedir.

## 5. Mağaza Görselleri Checklist
- [ ] `1280×800` px — 1. Görsel: Trendyol/N11 üzerinde **Check-Up (%)** raporu
- [ ] `1280×800` px — 2. Görsel: **Piyasa Fiyatları** (En Düşük / Ortalama / En Yüksek + Diğer Satıcılar)
- [ ] `1280×800` px — 3. Görsel: **Görsel Vision AI (OCR)** + çözünürlük kontrolü
- [ ] `1280×800` px — 4. Görsel: **Gerçek Net Kâr** (Reklam + Hizmet Bedeli + Stopaj + İade)
- [ ] `1280×800` px — 5. Görsel: **Mağaza Tarama** + **Excel (CSV)** indirme
- [ ] `440×280` px — Küçük tanıtım görseli (Promo Tile — önerilir)
