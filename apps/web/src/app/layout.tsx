import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ShopLens v1.6 — E-Commerce Quality, SEO & Profit Chrome Extension',
  description:
    'Trendyol, Hepsiburada, N11, Amazon (TR & Global), Etsy, Shopify, WooCommerce ve özel e-ticaret sitelerinde tek tıkla Check-Up, SEO skor simülatörü, desi & net kâr, rakip fiyat takibi ve A6 bakım kartı.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen font-sans antialiased bg-[#FAFAF9] text-[#111318] selection:bg-emerald-100 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}
