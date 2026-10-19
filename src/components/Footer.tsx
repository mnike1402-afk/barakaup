'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Leaf, MapPin, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
  const { t, language } = useLanguage();

  return (
    <footer className="bg-[#1E3A2F] text-[#F3EFE6] border-t border-[#2A4E40] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Mission */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#C9452A] flex items-center justify-center text-white font-black text-lg shadow-md">
                B
              </div>
              <span className="font-black text-xl text-white tracking-tight">
                Baraka<span className="text-[#F59E0B]">UP</span>
              </span>
            </div>
            <p className="text-xs text-[#C5D3CC] leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="flex items-center gap-2 text-xs text-[#E8F0EB] pt-1 font-bold">
              <Leaf className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{t.sloganTitle}</span>
            </div>
          </div>

          {/* Strict Food Safety Pledge */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
              <span>{t.safetyTitle}</span>
            </div>
            <p className="text-xs text-[#C5D3CC] leading-relaxed">
              {t.safetyDesc}
            </p>
            <span className="inline-block text-[10px] font-black text-[#1E3A2F] bg-[#E8F0EB] rounded-xl px-2.5 py-1">
              100% {t.sloganPillQuality}
            </span>
          </div>

          {/* Pilot Launch Zones in Andijan */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#F59E0B]" />
              <span>{language === 'ru' ? 'Пилотные зоны Андижана' : 'Andijon pilot zonalari'}</span>
            </h4>
            <ul className="text-xs space-y-1.5 text-[#C5D3CC]">
              <li>• Andijon shahri (Birlik, Navro‘z, Yangi turmush)</li>
              <li>• Asaka tumani (Markaz, Xumo)</li>
              <li>• Xonobod shahri & Shahrixon</li>
              <li>• Oltinko‘l & Buloqboshi tumanlari</li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm">Platforma</h4>
            <ul className="text-xs space-y-1 text-[#C5D3CC]">
              <li><Link href="/marketplace" className="inline-block py-1 hover:text-white transition-colors">{t.navDeals}</Link></li>
              <li><Link href="/map" className="inline-block py-1 hover:text-white transition-colors">{t.navMap}</Link></li>
              <li><Link href="/orders" className="inline-block py-1 hover:text-white transition-colors">{t.navOrders}</Link></li>
              <li><Link href="/seller" className="inline-block py-1 hover:text-white transition-colors">{t.navSellerDashboard}</Link></li>
              <li><Link href="/food-safety" className="inline-block py-1 hover:text-white transition-colors">Oziq-ovqat xavfsizligi</Link></li>
              <li><Link href="/privacy" className="inline-block py-1 hover:text-white transition-colors">Maxfiylik siyosati</Link></li>
              <li><Link href="/terms" className="inline-block py-1 hover:text-white transition-colors">Ommaviy oferta</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#A3B8B0]">
          <p>© 2026 BarakaUP. Barcha huquqlar himoyalangan. Andijon, O&apos;zbekiston.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-white transition-colors">Maxfiylik</Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-white transition-colors">Oferta</Link>
            <span>•</span>
            <Link href="/consent" className="hover:text-white transition-colors">Rozilik</Link>
          </div>
          <p className="flex items-center gap-1.5 text-[#F3EFE6] font-medium">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>{t.sloganTitle}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
