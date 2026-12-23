# ShopLens (v1.4.0) — Bağımsız Chrome Eklentisi & Tanıtım Sitesi

**ShopLens**, Türkiye'deki ve dünyadaki e-ticaret satıcıları için geliştirilmiş bağımsız bir Manifest V3 Chrome eklentisi ve tek sayfalık ürün tanıtım sitesidir.

## Klasör Yapısı
- `apps/extension` — **ShopLens v1.4.0** Manifest V3 Chrome eklentisi (`Ürün`, `Kâr`, `Yorum`, `Mağaza`, `Kıyas`, `Geçmiş`, `Ayarlar` + BYOK Google Gemini & OpenAI desteği)
- `apps/web` — Bağımsız tek sayfalık **ShopLens** tanıtım sitesi (`Next.js 15`, canlı yan panel önizlemesi, BYOK tanıtımı, seçenekler & SSS)
- `packages/shared` — 12 kategori alıcı karar kuralları, çelişki dedektörü, kalite puanlama, SEO & satış metni motoru
- `packages/ui` — Paylaşılan rozet ve tasarım bileşenleri (`QualityScoreBadge`, `SeverityBadge`)

## Hızlı Kurulum & Çalıştırma
```bash
pnpm install
pnpm build
pnpm test
pnpm typecheck
```

### Chrome Eklentisini Yükleme
1. `pnpm build:ext` komutunu çalıştırın (derlenmiş paket `apps/extension/dist` içinde oluşur).
2. Chrome'da `chrome://extensions` adresini açıp **Geliştirici modu**nu etkinleştirin.
3. **Paketlenmemiş öğe yükle** → `apps/extension/dist` klasörünü seçin.

### Tanıtım Sitesini Çalıştırma
```bash
pnpm dev:web
# veya üretim modu için:
pnpm build:web && pnpm --filter @shoplens/web start
```
Tarayıcıda `http://localhost:3000` adresini açın.
