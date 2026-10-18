import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { ToastProvider } from '@/context/ToastContext';
import { FavoritesProvider } from '@/context/FavoritesContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BottomNav from '@/components/BottomNav';

export const metadata: Metadata = {
  title: 'BarakaUP — Oziq-ovqat Isrofiga Qarshi | 30–50% Chegirmalar | Food Surplus Uzbekistan',
  description:
    'Andijondagi eng sara restoran, novvoyxona va qahvaxonalardan yangi taomlar va Surprise Box paketlarini 30% dan 50% gacha arzon narxda oling.',
  keywords: [
    'BarakaUP',
    'Food waste Uzbekistan',
    'Andijan food deals',
    'Surprise Box Andijon',
    'Arzon taomlar Andijon',
    'Isrofga qarshi kurash',
  ],
  applicationName: 'BarakaUP',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'BarakaUP',
  },
};

export const viewport: Viewport = {
  themeColor: '#1E3A2F',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="image" href="/images/hero-fresh.jpg" fetchPriority="high" />
      </head>
      <body className="min-h-full flex flex-col bg-[#FBF9F5] text-stone-900 pb-20 md:pb-0 selection:bg-[#C9452A] selection:text-white">
        <LanguageProvider>
          <AuthProvider>
            <CartProvider>
              <FavoritesProvider>
                <ToastProvider>
                  <Navbar />
                  <main className="flex-1">{children}</main>
                  <Footer />
                  <BottomNav />
                </ToastProvider>
              </FavoritesProvider>
            </CartProvider>
          </AuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
