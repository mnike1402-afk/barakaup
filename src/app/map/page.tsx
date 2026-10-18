'use client';

import React from 'react';
import StoreMap from '@/components/StoreMap';
import { useLanguage } from '@/context/LanguageContext';
import { MapPin, Navigation, Sparkles, Store, ArrowLeft } from 'lucide-react';

export default function MapPage() {
  const { t } = useLanguage();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/30 text-emerald-400 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Toshkent, O&apos;zbekiston</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {t.mapTitle}
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            {t.mapSubtitle}
          </p>
        </div>

        <a
          href="/marketplace"
          className="inline-flex items-center gap-2 bg-[#0E1811] hover:bg-[#14241a] text-stone-300 hover:text-white border border-emerald-500/25 px-4 py-2 rounded-2xl text-xs font-bold transition-all shadow-xs w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.navDeals}</span>
        </a>
      </div>

      {/* Main Interactive Map Component */}
      <div className="foodloop-card rounded-3xl p-4 sm:p-6 shadow-2xl">
        <StoreMap />
      </div>

      {/* Trust & Eco Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/60 via-[#0A1F11] to-emerald-950/60 border border-emerald-500/20 flex flex-col md:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
            <Navigation className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-white text-sm">
              {t.sloganTitle}
            </h4>
            <p className="text-stone-400 mt-0.5">
              {t.sloganSubtext}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-emerald-300 font-bold">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-900/40 border border-emerald-500/30">
            {t.sloganPillEco}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-900/40 border border-emerald-500/30">
            {t.sloganPillQuality}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-emerald-900/40 border border-emerald-500/30">
            {t.sloganPillLocal}
          </span>
        </div>
      </div>
    </div>
  );
}
