import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ShopLens v1.6 — E-Commerce Quality, SEO & Profit Chrome Extension',
  description:
    'Trendyol, Hepsiburada, N11, Amazon (TR & Global), Etsy, Shopify, WooCommerce ve özel e-ticaret sitelerinde tek tıkla Check-Up, SEO skor simülatörü, desi & net kâr, rakip fiyat takibi ve A6 bakım kartı.',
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
