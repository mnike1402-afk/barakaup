'use client';

import React, { useState } from 'react';
import { MapPin, Navigation, Star, Clock, Store, ChevronRight, Phone } from 'lucide-react';
import { formatUZS } from '@/lib/pricing';
import { useLanguage } from '@/context/LanguageContext';

export interface StorePin {
  id: string;
  name: string;
  category: string;
  district: string;
  city: string;
  address: string;
  phone: string;
  rating: number;
  reviewsCount: number;
  distance: string;
  dealsCount: number;
  topDeal: {
    title: string;
    discount: number;
    price: number;
    originalPrice: number;
  };
  coords: { x: number; y: number }; // Percentage position on map
}

const ANDIJAN_STORES: StorePin[] = [
  {
    id: 'store-1',
    name: 'Andijon Tandir Nonvoyxonasi',
    category: 'Non va pishiriq',
    district: 'Andijon shahri',
    city: 'Andijon',
    address: 'Bobur shoh ko‘chasi 12, Birlik MFY',
    phone: '+998 74 223 45 67',
    rating: 4.9,
    reviewsCount: 342,
    distance: '0.4 km',
    dealsCount: 3,
    topDeal: {
      title: 'Katta Patir & Shirin Kulcha To‘plami',
      discount: 50,
      price: 15000,
      originalPrice: 30000,
    },
    coords: { x: 50, y: 46 },
  },
  {
    id: 'store-2',
    name: 'Bobur Osh Markazi',
    category: 'Tayyor ovqat',
    district: 'Andijon shahri',
    city: 'Andijon',
    address: 'Alisher Navoiy shox ko‘chasi 45, Navro‘z MFY',
    phone: '+998 90 525 11 22',
    rating: 4.9,
    reviewsCount: 520,
    distance: '0.8 km',
    dealsCount: 2,
    topDeal: {
      title: 'Devzira Choyxona Oshi (2 porsiya)',
      discount: 40,
      price: 38000,
      originalPrice: 65000,
    },
    coords: { x: 54, y: 52 },
  },
  {
    id: 'store-3',
    name: 'Vodiy Shirinliklari Qandolatchilik',
    category: 'Kofe & Nonvoyxona',
    district: 'Andijon shahri',
    city: 'Andijon',
    address: 'Fitrat ko‘chasi 8, Yangi turmush MFY',
    phone: '+998 91 611 33 44',
    rating: 4.8,
    reviewsCount: 198,
    distance: '1.2 km',
    dealsCount: 4,
    topDeal: {
      title: 'Kechki Shirinliklar Surprise Box',
      discount: 45,
      price: 25000,
      originalPrice: 45000,
    },
    coords: { x: 44, y: 40 },
  },
  {
    id: 'store-4',
    name: 'Asaka Choyxonasi & Somsa',
    category: 'Tayyor ovqat',
    district: 'Asaka tumani',
    city: 'Andijon',
    address: 'Asaka markazi 14, Xumo MFY',
    phone: '+998 93 444 88 99',
    rating: 4.7,
    reviewsCount: 275,
    distance: '3.5 km',
    dealsCount: 2,
    topDeal: {
      title: 'Asaka Varaqi Somsasi (5 dona)',
      discount: 50,
      price: 22500,
      originalPrice: 45000,
    },
    coords: { x: 30, y: 68 },
  },
  {
    id: 'store-5',
    name: 'Shahrixon Baraka Dehqon Bozori',
    category: 'Meva-sabzavot & Sut',
    district: 'Shahrixon tumani',
    city: 'Andijon',
    address: 'Mustaqillik shox ko‘chasi 22, Baxor MFY',
    phone: '+998 74 342 10 20',
    rating: 4.8,
    reviewsCount: 310,
    distance: '4.2 km',
    dealsCount: 5,
    topDeal: {
      title: 'Yangi Sarxil Meva va Sabzavot Xaltasi (4 kg)',
      discount: 50,
      price: 28000,
      originalPrice: 56000,
    },
    coords: { x: 22, y: 35 },
  },
];

export default function StoreMap() {
  const [selectedStore, setSelectedStore] = useState<StorePin>(ANDIJAN_STORES[0]);
  const [search, setSearch] = useState('');
  const { t, language } = useLanguage();

  const getCategoryLabel = (cat: string) => {
    if (cat.includes('Non') || cat.toLowerCase().includes('bakery')) {
      return language === 'ru' ? 'Хлеб и выпечка' : language === 'uz' ? 'Non va pishiriq' : 'Bakery';
    }
    if (cat.includes('Kofe') || cat.toLowerCase().includes('cafe')) {
      return language === 'ru' ? 'Кафе и десерты' : language === 'uz' ? 'Kofe va pishiriq' : 'Cafe & Pastry';
    }
    if (cat.includes('Tayyor') || cat.toLowerCase().includes('meal')) {
      return language === 'ru' ? 'Готовые блюда' : language === 'uz' ? 'Tayyor ovqat' : 'Prepared Meals';
    }
    if (cat.includes('Meva') || cat.toLowerCase().includes('grocery')) {
      return language === 'ru' ? 'Овощи и фрукты' : language === 'uz' ? 'Meva-sabzavot' : 'Fruits & Veggies';
    }
    return language === 'ru' ? 'Супермаркет' : language === 'uz' ? 'Supermarket' : 'Supermarket';
  };

  const filteredStores = ANDIJAN_STORES.filter(

    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.district.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Search Input Bar above map */}
      <div className="relative">
        <MapPin className="w-4 h-4 text-emerald-400 absolute left-4 top-3.5" />
        <input
          type="text"
          placeholder={t.heroSearchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-[#0E1811] border border-emerald-500/25 rounded-2xl text-xs text-white placeholder-stone-400 focus:outline-hidden focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/50"
        />
      </div>

      {/* Stylized Visual Map Board */}
      <div className="relative h-[440px] sm:h-[500px] rounded-3xl overflow-hidden border border-emerald-500/30 shadow-2xl bg-[#09120B]">
        {/* Abstract road grid overlay */}
        <div className="absolute inset-0 opacity-20 pointer-events-none bg-[radial-gradient(#22c55e_1px,transparent_1px)] [background-size:24px_24px]" />
        
        {/* Stylized city avenues */}
        <div className="absolute top-1/2 left-0 w-full h-1 bg-emerald-500/15 -translate-y-1/2" />
        <div className="absolute top-0 left-1/2 h-full w-1 bg-emerald-500/15 -translate-x-1/2" />
        <div className="absolute top-1/4 left-0 w-full h-0.5 bg-emerald-500/10 rotate-12" />
        <div className="absolute top-0 left-1/3 h-full w-0.5 bg-emerald-500/10 -rotate-12" />

        {/* Center compass / current location pulse */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 animate-ping" />
          <div className="absolute w-3 h-3 rounded-full bg-emerald-400 ring-4 ring-emerald-500/40" />
        </div>

        {/* Map Pins */}
        {filteredStores.map((store) => {
          const isSelected = selectedStore.id === store.id;
          return (
            <button
              key={store.id}
              onClick={() => setSelectedStore(store)}
              style={{ left: `${store.coords.x}%`, top: `${store.coords.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 group transition-transform ${
                isSelected ? 'scale-125 z-30' : 'hover:scale-110 z-20'
              }`}
            >
              <div
                className={`p-2 rounded-2xl flex items-center gap-1.5 shadow-xl border backdrop-blur-md transition-all ${
                  isSelected
                    ? 'bg-emerald-500 text-stone-950 font-black border-white shadow-[0_0_20px_rgba(34,197,94,0.6)]'
                    : 'bg-[#0E1811]/90 text-white font-bold border-emerald-500/40 hover:border-emerald-400'
                }`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] whitespace-nowrap tracking-tight">
                  {store.name.split(' ')[0]}
                </span>
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-black text-emerald-300' : 'bg-emerald-500 text-stone-950'
                  }`}
                >
                  -{store.topDeal.discount}%
                </span>
              </div>
            </button>
          );
        })}

        {/* Floating Selected Store Card at Bottom of Map */}
        <div className="absolute bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md bg-[#0E1811]/95 backdrop-blur-md border border-emerald-500/35 rounded-3xl p-4 shadow-2xl z-30 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-wider bg-emerald-950/80 px-2 py-0.5 rounded-md">
                  {getCategoryLabel(selectedStore.category)}
                </span>
                <span className="text-xs text-stone-400 flex items-center gap-1">
                  <Navigation className="w-3 h-3 text-emerald-400" />
                  {selectedStore.distance}
                </span>
              </div>
              <h3 className="font-extrabold text-white text-base mt-1">
                {selectedStore.name}
              </h3>
              <p className="text-xs text-stone-400">
                {selectedStore.address}, {selectedStore.district}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-amber-400/20 text-amber-300 text-xs font-black px-2 py-1 rounded-xl">
              <Star className="w-3.5 h-3.5 fill-amber-300" />
              <span>{selectedStore.rating}</span>
            </div>
          </div>

          {/* Top Deal preview */}
          <div className="p-2.5 rounded-2xl bg-black/40 border border-emerald-500/20 flex items-center justify-between text-xs">
            <div>
              <div className="font-bold text-stone-200 line-clamp-1">
                {selectedStore.topDeal.title}
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-[11px] text-stone-500 line-through">
                  {formatUZS(selectedStore.topDeal.originalPrice)}
                </span>
                <span className="text-emerald-400 font-black">
                  {formatUZS(selectedStore.topDeal.price)}
                </span>
              </div>
            </div>

            <a
              href="/marketplace"
              className="bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs px-3 py-1.5 rounded-xl transition-all shadow-xs flex items-center gap-1 whitespace-nowrap"
            >
              <span>{t.cardViewDeals}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
