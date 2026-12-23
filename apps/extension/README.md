# ShopLens Chrome Eklentisi (Manifest V3 — v1.4.0)

**ShopLens**, Türkiye'deki ve dünyadaki e-ticaret satıcılarının tek tıkla ürün ilanı hatalarını yakalamasını, SEO & satış odaklı açıklamalar üretmesini, net kâr / iade zararını hesaplamasını, müşteri yorumlarını analiz etmesini ve rakip ürünlerle karşılaştırma yapmasını sağlayan bağımsız Manifest V3 Chrome eklentisidir.

## Desteklenen Platformlar
- **Pazaryerleri:** Trendyol, Hepsiburada, N11, Amazon TR (ürün sayfaları + mağaza listeleri)
- **Özel E-Ticaret Altyapıları:** ikas, Ticimax, IdeaSoft, T-Soft, Shopify, WooCommerce ve JSON-LD / OpenGraph kullanan diğer tüm e-ticaret siteleri

## Modüller (5 Ana Sekme + Geçmiş & Ayarlar)
1. **Ürün (`Hata`, `SEO & Satış`, `Görsel`):**
   - 12 kategoriye özel alıcı karar kuralları (Elektronik, Kozmetik, Ayakkabı, Çanta, Saat & Takı, Petshop, Ev & Mobilya, Giyim, Bebek & Oyuncak, Gıda & Takviye, Kitap & Kırtasiye, Oto & Hırdavat).
   - Çapraz alan çelişki dedektörü (ör. *Suni Deri vs Hakiki Deri*, *Polyester vs Pamuk*, *2 Metre vs 100 cm*, *500 ml vs 420 ml*) ve tek tıkla kopyalanabilir düzeltme metinleri.
   - **SEO & Satış Motoru:** 0–100 SEO puanı, 3 yüksek tıklanabilirlikli başlık önerisi, gerçek ürün özellikleriyle satış odaklı + iade önleyici açıklama taslağı ve anahtar kelime kontrol listesi.
   - **Görsel Çözünürlük Denetçisi:** Ürün fotoğraflarının boyut, oran ve adet kalitesini kontrol eder.
2. **Kâr:** Satış fiyatı, alış maliyeti, komisyon, KDV, gidiş/iade kargo ve tahmini iade oranıyla sipariş başı net kâr, başa baş noktası ve aylık iade zararı hesaplayıcısı (fiyatı tek tıkla sayfadan çeker).
3. **Yorum:** Sayfadaki müşteri yorum ve soru-cevaplarını okuyarak sık tekrarlanan şikâyet/soru başlıklarını çıkarır ve açıklamaya yapıştırılabilir hazır SSS paragrafı üretir.
4. **Mağaza:** Trendyol ve desteklenen mağaza sayfalarındaki görünür ürün kartlarını salt-okunur tarar; marka, puan/yıldız (`< 4.2★` uyarısı) ve başlık kalitesine göre riskli ürünleri üstte sıralar.
5. **Kıyas:** İki farklı ürünü (kendi ürününüz vs rakip) kalite puanı, SEO puanı, fiyat, görsel sayısı ve açıklama derinliği bakımından yan yana karşılaştırır.
6. **Geçmiş & Ayarlar:** Son 20 denetim `chrome.storage.local` içinde tamamen cihazınızda saklanır.

## Gizlilik & Çalışma Modu (3 Seçenek)
- **Yerel Mod (Ücretsiz & Varsayılan):** Kurulumdan hemen sonra hesap açmadan veya API anahtarı girmeden %100 tarayıcınızda çalışır.
- **Kendi AI Anahtarım (BYOK — Google Gemini / OpenAI):** Ayarlar sekmesinden kendi `AIza...` (Gemini) veya `sk-...` (OpenAI) anahtarınızı girip **Bağlantıyı Test Et** ile doğrulayabilirsiniz. Ürün denetimi, SEO başlık/açıklama önerisi ve yorumlardan SSS üretimi doğrudan sağlayıcı API'sine gider; anahtar yalnızca `chrome.storage.local` alanında saklanır. Hata veya kota limitinde eklenti otomatik olarak yerel kurallara döner.
- **ShopLens Bulut API (İsteğe Bağlı):** İleride bulut panel üzerinden `X-API-Key` girildiğinde merkezi geçmiş, görsel/OCR analizi ve mağaza iade öğrenme profili devreye alınır.
- **Salt-Okunur Güvenlik:** Satıcının onayı olmadan hiçbir pazaryeri veya e-ticaret sayfasının DOM yapısı değiştirilmez.

## Chrome'a Yükleme (Geliştirici Modu)
1. Monorepo kökünden `pnpm --filter @shoplens/extension build` çalıştırın.
2. Chrome'da `chrome://extensions` adresini açın ve **Geliştirici modu**nu etkinleştirin.
3. **Paketlenmemiş öğe yükle** → `apps/extension/dist` klasörünü seçin.
4. Herhangi bir ürün veya mağaza sayfasını açıp araç çubuğundaki **ShopLens** ikonuna tıklayın.

## Chrome Web Store Yayın Paketi
`apps/extension/dist` klasörünü `.zip` olarak sıkıştırıp Chrome Web Store Developer Dashboard'a yükleyebilirsiniz (`manifest.json`, `icons/icon-{16,48,128}.png`, `background.js`, `content.js` ve `sidepanel.html` paket içinde hazırdır).
