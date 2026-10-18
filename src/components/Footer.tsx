'use client';

import React from 'react';
import { ShieldCheck, Heart, Leaf, MapPin, Sparkles } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#050A06] text-stone-300 border-t border-emerald-500/20 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand & Mission */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-emerald-500 flex items-center justify-center text-stone-950 font-black text-lg shadow-[0_0_15px_rgba(34,197,94,0.4)]">
                B
              </div>
              <span className="font-black text-xl text-white tracking-tight">
                Baraka<span className="text-emerald-400">UP</span>
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 pt-1 font-bold">
              <Leaf className="w-4 h-4 shrink-0" />
              <span>{t.sloganTitle}</span>
            </div>
          </div>

          {/* Strict Food Safety Pledge */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t.safetyTitle}</span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t.safetyDesc}
            </p>
            <span className="inline-block text-[10px] font-black text-emerald-300 bg-emerald-950/80 border border-emerald-500/30 rounded-xl px-2.5 py-1">
              100% {t.sloganPillQuality}
            </span>
          </div>

          {/* Uzbekistan Cities */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>{t.mapTitle}</span>
            </h4>
            <ul className="text-xs space-y-1.5 text-stone-400">
              <li>• Toshkent (Chilonzor, Mirobod, Yunusobod, Sergeli)</li>
              <li>• Samarqand (Shahar markazi, Siyob)</li>
              <li>• Buxoro (Eski shahar)</li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-white font-bold text-sm">Platforma</h4>
            <ul className="text-xs space-y-1.5 text-stone-400">
              <li><a href="/marketplace" className="hover:text-emerald-400 transition-colors">{t.navDeals}</a></li>
              <li><a href="/map" className="hover:text-emerald-400 transition-colors">{t.navMap}</a></li>
              <li><a href="/orders" className="hover:text-emerald-400 transition-colors">{t.navOrders}</a></li>
              <li><a href="/seller" className="hover:text-emerald-400 transition-colors">{t.navSellerDashboard}</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-emerald-500/15 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>© 2026 BarakaUP. Barcha huquqlar himoyalangan. O&apos;zbekiston.</p>
          <p className="flex items-center gap-1.5 text-emerald-400/90 font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.sloganTitle}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
