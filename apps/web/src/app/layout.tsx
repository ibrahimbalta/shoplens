import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ShopLens v1.8 — E-Ticaret Kalite, SEO, ROAS & Kâr Chrome Eklentisi',
  description:
    'Trendyol, Hepsiburada, N11, Amazon (TR & Global), Etsy, Shopify ve özel e-ticaret sitelerinde Check-Up, SEO simülatörü, Başabaş ROAS/ACOS, barem kıyası, Etsy IP & mevzuat ön kontrolü, arama fırsat analizi ve nakit akışı.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased bg-[#FAFAF9] text-[#111318] selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
