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
    'Toshkentdagi eng sara restoran, novvoyxona va qahvaxonalardan yangi taomlar va Surprise Box paketlarini 30% dan 50% gacha arzon narxda oling.',
  keywords: [
    'BarakaUP',
    'Food waste Uzbekistan',
    'Tashkent food deals',
    'Surprise Box Tashkent',
    'Arzon taomlar Toshkent',
    'Isrofga qarshi kurash',
  ],
  applicationName: 'BarakaUP',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'BarakaUP',
  },
};

export const viewport: Viewport = {
  themeColor: '#060C08',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="uz" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-[#060C08] text-stone-100 pb-20 md:pb-0 selection:bg-emerald-500 selection:text-stone-950">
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
