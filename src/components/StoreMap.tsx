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

const TASHKENT_STORES: StorePin[] = [
  {
    id: 'store-1',
    name: 'Safia Bakery & Cafe',
    category: 'Non va pishiriq',
    district: 'Mirabad',
    city: 'Tashkent',
    address: 'Shahrisabz ko\'chasi 42',
    phone: '+998 78 140 00 40',
    rating: 4.9,
    reviewsCount: 312,
    distance: '0.8 km',
    dealsCount: 3,
    topDeal: {
      title: 'Safia Evening Surprise Box',
      discount: 50,
      price: 40000,
      originalPrice: 80000,
    },
    coords: { x: 52, y: 48 },
  },
  {
    id: 'store-2',
    name: 'Breadly Artisan Bakery',
    category: 'Kofe & Nonvoyxona',
    district: 'Yakkasaray',
    city: 'Tashkent',
    address: 'Shota Rustaveli ko\'chasi 18',
    phone: '+998 90 987 65 43',
    rating: 4.8,
    reviewsCount: 184,
    distance: '1.2 km',
    dealsCount: 2,
    topDeal: {
      title: 'Artisan Sourdough Loaf & Baguette',
      discount: 35,
      price: 29250,
      originalPrice: 45000,
    },
    coords: { x: 42, y: 58 },
  },
  {
    id: 'store-3',
    name: 'Chustiy Osh & Milliy Taomlar',
    category: 'Tayyor ovqat',
    district: 'Chilanzar',
    city: 'Tashkent',
    address: 'Chilanzar 3-mavze, Bunyodkor sh.',
    phone: '+998 97 765 43 21',
    rating: 4.8,
    reviewsCount: 256,
    distance: '2.4 km',
    dealsCount: 4,
    topDeal: {
      title: 'To\'y Oshi (2 porsiya)',
      discount: 40,
      price: 45000,
      originalPrice: 75000,
    },
    coords: { x: 28, y: 64 },
  },
  {
    id: 'store-4',
    name: 'Green Market Supermarket',
    category: 'Meva-sabzavot & Sut',
    district: 'Yunusabad',
    city: 'Tashkent',
    address: 'Amir Temur shox ko\'chasi 88',
    phone: '+998 71 234 56 78',
    rating: 4.7,
    reviewsCount: 120,
    distance: '1.5 km',
    dealsCount: 3,
    topDeal: {
      title: 'Sabzavotlar to\'plami (3 kg)',
      discount: 50,
      price: 18000,
      originalPrice: 36000,
    },
    coords: { x: 65, y: 28 },
  },
  {
    id: 'store-5',
    name: 'Korzinka Surplus Section',
    category: 'Supermarket',
    district: 'Mirzo Ulugbek',
    city: 'Tashkent',
    address: 'Buyuk Ipak Yo\'li 115',
    phone: '+998 78 140 14 14',
    rating: 4.6,
    reviewsCount: 428,
    distance: '3.1 km',
    dealsCount: 5,
    topDeal: {
      title: 'Sut va Pishloq Tejamkor Xalta',
      discount: 50,
      price: 32500,
      originalPrice: 65000,
    },
    coords: { x: 78, y: 44 },
  },
];

export default function StoreMap() {
  const [selectedStore, setSelectedStore] = useState<StorePin>(TASHKENT_STORES[0]);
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

  const filteredStores = TASHKENT_STORES.filter(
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
