'use client';

import React, { useEffect, useState } from 'react';
import { logger } from '@/lib/logger';
import {
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Clock,
  MapPin,
  Leaf,
  Store,
  Star,
  CheckCircle2,
  TrendingDown,
  Navigation,
  Search,
  ChevronRight,
  Plus,
  Minus,
} from 'lucide-react';
import { formatUZS } from '@/lib/pricing';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useFavorites } from '@/context/FavoritesContext';
import { useToast } from '@/context/ToastContext';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';
import StoreMap from '@/components/StoreMap';
import { Heart } from 'lucide-react';

interface ListingItem {
  id: string;
  title: string;
  description: string;
  listingType: string;
  category: string;
  originalPrice: number;
  discountPercentage: number;
  discountedPrice: number;
  quantity: number;
  pickupStart: string;
  pickupEnd: string;
  imageUrl?: string;
  allergens?: string;
  business: {
    id: string;
    businessName: string;
    category: string;
    district: string;
    city: string;
    address: string;
  };
}

const CATEGORY_ITEMS = [
  { key: 'all', icon: '✨', fallbackImg: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=300&q=80' },
  { key: 'bakery', icon: '🥐', fallbackImg: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=300&q=80' },
  { key: 'meals', icon: '🍲', fallbackImg: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=300&q=80' },
  { key: 'fruits', icon: '🥗', fallbackImg: 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?auto=format&fit=crop&w=300&q=80' },
  { key: 'drinks', icon: '🥤', fallbackImg: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=300&q=80' },
  { key: 'dairy', icon: '🥛', fallbackImg: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=300&q=80' },
];

export default function HomePage() {
  const [featuredListings, setFeaturedListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);

  const { addItem } = useCart();
  const { t, language } = useLanguage();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();

  useEffect(() => {
    async function loadDeals() {
      try {
        const res = await fetch('/api/listings?limit=8');
        if (res.ok) {
          const data = await res.json();
          setFeaturedListings(data.listings || []);
        }
      } catch (e) {
        logger.error('Failed to load featured listings', e);
      } finally {
        setLoading(false);
      }
    }
    loadDeals();
  }, []);

  const getQty = (id: string) => quantities[id] || 1;

  const changeQty = (id: string, delta: number, max: number) => {
    setQuantities((prev) => {
      const current = prev[id] || 1;
      const next = Math.max(1, Math.min(max, current + delta));
      return { ...prev, [id]: next };
    });
  };

  const handleAddToCart = (listing: ListingItem) => {
    sound.playPop();
    const qty = getQty(listing.id);
    addItem(
      {
        listingId: listing.id,
        title: listing.title,
        originalPrice: listing.originalPrice,
        discountedPrice: listing.discountedPrice,
        discountPercentage: listing.discountPercentage,
        maxAvailable: listing.quantity,
        imageUrl: listing.imageUrl,
        businessId: listing.business.id,
        businessName: listing.business.businessName,
        businessAddress: listing.business.address,
        pickupStart: listing.pickupStart,
        pickupEnd: listing.pickupEnd,
      },
      qty
    );
    setAddedId(listing.id);
    toast.success(`${listing.title} • ${t.cardAdded}`);
    setTimeout(() => setAddedId(null), 1500);
  };

  const formatPickupWindow = (startStr: string, endStr: string) => {
    try {
      const s = new Date(startStr);
      const e = new Date(endStr);
      const sHours = s.getHours().toString().padStart(2, '0');
      const sMins = s.getMinutes().toString().padStart(2, '0');
      const eHours = e.getHours().toString().padStart(2, '0');
      const eMins = e.getMinutes().toString().padStart(2, '0');
      return `${sHours}:${sMins} – ${eHours}:${eMins}`;
    } catch {
      return '18:00 – 21:00';
    }
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Top Search Bar & Location (matching mobile/web reference header) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            window.location.href = `/marketplace?q=${encodeURIComponent(searchQuery)}`;
          }}
          className="relative flex items-center"
        >
          <Search className="w-5 h-5 text-emerald-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            placeholder={t.heroSearchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-28 py-3.5 bg-[#0E1811] border border-emerald-500/25 rounded-2xl text-sm text-white placeholder-stone-400 focus:outline-hidden focus:border-emerald-400 focus:ring-1 focus:ring-emerald-400/50 shadow-lg"
          />
          <button
            type="submit"
            className="absolute right-2 btn-neon px-4 py-2 rounded-xl text-xs font-black"
          >
            {t.searchBtn}
          </button>
        </form>
      </section>

      {/* Hero Promo Banner (matching reference card "Bugungi chegirmalar 50% gacha") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c2415] via-[#091A0F] to-[#060C08] border border-emerald-500/30 p-6 sm:p-10 shadow-2xl">
          {/* Ambient Glow */}
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left text */}
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-black tracking-wide">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.heroDiscount}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                {t.heroTitle}
              </h1>

              <p className="text-stone-300 text-sm sm:text-base max-w-xl leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="/marketplace"
                  className="btn-neon inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-black shadow-xl"
                >
                  <span>{t.heroCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="/map"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-[#0E1811] hover:bg-[#15241b] text-stone-200 border border-emerald-500/30 text-xs font-bold transition-all shadow-md"
                >
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>{t.navMap}</span>
                </a>
              </div>
            </div>

            {/* Right Food Visual Card */}
            <div className="md:col-span-5 relative">
              <div className="relative mx-auto max-w-sm rounded-3xl overflow-hidden border border-emerald-500/30 shadow-2xl bg-[#0E1811] group">
                <img
                  src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80"
                  alt="FoodLoop Fresh Bowl"
                  className="w-full h-56 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 bg-emerald-500 text-stone-950 font-black text-xs px-3 py-1 rounded-full shadow-lg">
                  -50%
                </div>
                <div className="p-4 space-y-1">
                  <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                    {language === 'ru' ? 'СВЕЖИЕ СКИДКИ' : language === 'uz' ? 'YANGI CHEGIRMA' : 'FRESH DROPS'}
                  </span>
                  <h3 className="font-bold text-white text-base">
                    {language === 'ru' ? 'Выбор дня • Свежие блюда с кухни' : language === 'uz' ? "Sog'lom tanlov • Yangi taomlar to'plami" : 'Chef\'s Pick • Fresh Kitchen Surplus'}
                  </h3>
                  <p className="text-xs text-stone-400">
                    {language === 'ru' ? 'Партнеры: Safia, Breadly, Chustiy Osh' : language === 'uz' ? 'Hamkorlar: Safia, Breadly, Chustiy Osh' : 'Partners: Safia, Breadly, Chustiy Osh'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid (matching reference UI "Kategoriyalar") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>{t.categoriesTitle}</span>
          </h2>
          <a
            href="/marketplace"
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
          >
            <span>{t.popularAll}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
          {CATEGORY_ITEMS.map((item) => {
            const isSelected = selectedCategory === item.key;
            const label =
              item.key === 'all'
                ? t.categoryAll
                : item.key === 'bakery'
                ? t.categoryBakery
                : item.key === 'meals'
                ? t.categoryMeals
                : item.key === 'fruits'
                ? t.categoryFruits
                : item.key === 'drinks'
                ? t.categoryDrinks
                : t.categoryDairy;

            return (
              <button
                key={item.key}
                onClick={() => setSelectedCategory(item.key)}
                className={`p-3 sm:p-4 rounded-2xl flex flex-col items-center justify-center gap-2 border transition-all text-center group ${
                  isSelected
                    ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_15px_rgba(34,197,94,0.3)] scale-[1.02]'
                    : 'bg-[#0E1811] border-emerald-500/20 text-stone-300 hover:border-emerald-500/40 hover:bg-[#14241a]'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-black/40 border border-emerald-500/20 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <span className="text-xs font-bold tracking-tight line-clamp-1">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured & Most Popular Deals (matching reference "Eng mashhur mahsulotlar") */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.popularSubtitle}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {t.popularTitle}
            </h2>
          </div>

          <a
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <span>{t.popularAll}</span>
            <ChevronRight className="w-4 h-4" />
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-80 rounded-3xl bg-[#0E1811] animate-pulse border border-emerald-500/20"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredListings.map((listing) => {
              const currentQty = getQty(listing.id);
              return (
                <div
                  key={listing.id}
                  className="foodloop-card rounded-3xl flex flex-col overflow-hidden group border border-emerald-500/25 bg-[#0E1811]"
                >
                  {/* Food Image & Floating Badges */}
                  <div className="relative h-48 bg-black/40 overflow-hidden">
                    <img
                      src={
                        listing.imageUrl ||
                        'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Badges & Favorite Heart */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          toggleFavorite(listing.id);
                        }}
                        className={`p-2 rounded-full backdrop-blur-md border transition-all ${
                          isFavorite(listing.id)
                            ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.5)]'
                            : 'bg-black/60 text-stone-300 border-white/20 hover:text-rose-400'
                        }`}
                        title="Sevimlilarga qo'shish"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFavorite(listing.id) ? 'fill-current' : ''}`} />
                      </button>
                      <div className="bg-emerald-500 text-stone-950 font-black text-xs px-2.5 py-1 rounded-full shadow-[0_0_12px_rgba(34,197,94,0.5)] flex items-center gap-1">
                        <TrendingDown className="w-3 h-3" />
                        <span>-{listing.discountPercentage}%</span>
                      </div>
                    </div>

                    {listing.listingType === 'SURPRISE_BOX' && (
                      <div className="absolute top-3 left-3 bg-amber-400 text-stone-950 font-black text-[10px] px-2.5 py-1 rounded-full shadow-md z-10">
                        Surprise Box 🎁
                      </div>
                    )}

                    {/* Pickup time banner & Live Countdown */}
                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                      <div className="bg-black/80 backdrop-blur-md text-stone-200 text-[10px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-white/10">
                        <Clock className="w-3 h-3 text-emerald-400" />
                        <span>{t.cardPickup}: {formatPickupWindow(listing.pickupStart, listing.pickupEnd)}</span>
                      </div>
                      <PickupCountdown pickupStart={listing.pickupStart} pickupEnd={listing.pickupEnd} compact />
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      {/* Rating & Distance */}
                      <div className="flex items-center justify-between text-[11px] text-stone-400">
                        <div className="flex items-center gap-1 text-amber-300 font-black">
                          <Star className="w-3 h-3 fill-amber-300" />
                          <span>4.8 (46)</span>
                        </div>
                        <span className="flex items-center gap-1 truncate max-w-[130px]">
                          <Navigation className="w-2.5 h-2.5 text-emerald-400" />
                          {listing.business.district} • 0.8 km
                        </span>
                      </div>

                      {/* Store name */}
                      <p className="text-[10px] uppercase font-bold text-emerald-400/80 tracking-wider">
                        {listing.business.businessName}
                      </p>

                      {/* Title */}
                      <a href={`/listing/${listing.id}`}>
                        <h3 className="font-extrabold text-white text-base group-hover:text-emerald-400 transition-colors line-clamp-1">
                          {listing.title}
                        </h3>
                      </a>

                      <p className="text-xs text-stone-400 line-clamp-2">
                        {listing.description}
                      </p>
                    </div>

                    {/* Price & Quantity & Add to Cart */}
                    <div className="pt-3 border-t border-emerald-500/15 space-y-2">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-xs text-stone-500 line-through mr-1.5">
                            {formatUZS(listing.originalPrice)}
                          </span>
                          <span className="text-base font-black text-emerald-400">
                            {formatUZS(listing.discountedPrice)}
                          </span>
                        </div>
                        <span className="text-[10px] text-stone-400">
                          {t.cardStock}: {listing.quantity} {t.cardPortions}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Quantity Counter */}
                        <div className="flex items-center border border-emerald-500/30 rounded-xl bg-black/40 text-xs">
                          <button
                            type="button"
                            onClick={() => changeQty(listing.id, -1, listing.quantity)}
                            className="px-2.5 py-1.5 text-stone-400 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-1 text-white font-black text-xs">
                            {currentQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(listing.id, 1, listing.quantity)}
                            className="px-2.5 py-1.5 text-stone-400 hover:text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Add to Cart Button */}
                        <button
                          type="button"
                          onClick={() => handleAddToCart(listing)}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all shadow-md ${
                            addedId === listing.id
                              ? 'bg-emerald-600 text-white'
                              : 'btn-neon'
                          }`}
                        >
                          {addedId === listing.id ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t.cardAdded}</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>{t.cardAddToCart}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Map Showcase Section (matching screen 5 of reference) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>{language === 'ru' ? 'Карта заведений Андижана' : language === 'uz' ? 'Andijon shahri va viloyati xaritasi' : 'Andijan Store Map'}</span>

            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">
              {t.mapTitle}
            </h2>
          </div>
          <a
            href="/map"
            className="btn-neon text-xs font-black px-4 py-2 rounded-xl"
          >
            {language === 'ru' ? 'Открыть карту' : language === 'uz' ? 'Katta xarita' : 'Full Map'}
          </a>
        </div>

        <div className="foodloop-card rounded-3xl p-4 shadow-2xl">
          <StoreMap />
        </div>
      </section>

      {/* Brand & Eco Slogan Banners (matching bottom of reference image) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-[#0c2616] via-[#091A0F] to-[#060C08] border border-emerald-500/30 p-8 sm:p-12 text-center space-y-6 shadow-2xl relative overflow-hidden">
          {/* Ambient Glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-2 relative z-10">
            <span className="text-emerald-400 font-black text-xs uppercase tracking-widest bg-emerald-950/80 px-3 py-1 rounded-full border border-emerald-500/30">
              {t.ecoTitle}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-white italic tracking-tight">
              &ldquo;{t.sloganTitle}&rdquo;
            </h2>
            <p className="text-stone-300 text-sm max-w-xl mx-auto">
              {t.sloganSubtext}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2 relative z-10">
            <div className="px-4 py-2 rounded-2xl bg-black/40 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>{t.sloganPillEco}</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-black/40 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t.sloganPillQuality}</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-black/40 border border-emerald-500/30 text-emerald-300 font-bold text-xs flex items-center gap-2">
              <Store className="w-4 h-4 text-emerald-400" />
              <span>{t.sloganPillLocal}</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">
            {t.howItWorksSubtitle}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {t.howItWorksTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="foodloop-card p-6 rounded-3xl border border-emerald-500/20 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-stone-950 font-black text-xl flex items-center justify-center shadow-lg">
              1
            </div>
            <h3 className="font-extrabold text-white text-base">
              {t.step1Title}
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t.step1Desc}
            </p>
          </div>

          <div className="foodloop-card p-6 rounded-3xl border border-emerald-500/20 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-stone-950 font-black text-xl flex items-center justify-center shadow-lg">
              2
            </div>
            <h3 className="font-extrabold text-white text-base">
              {t.step2Title}
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t.step2Desc}
            </p>
          </div>

          <div className="foodloop-card p-6 rounded-3xl border border-emerald-500/20 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-stone-950 font-black text-xl flex items-center justify-center shadow-lg">
              3
            </div>
            <h3 className="font-extrabold text-white text-base">
              {t.step3Title}
            </h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              {t.step3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* Safety Pledge Banner */}
      <section id="safety" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#09150D] border border-emerald-500/30 p-8 sm:p-10 space-y-4 shadow-xl">
          <div className="inline-flex items-center gap-2 bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-xs font-black px-3 py-1 rounded-full">
            <ShieldCheck className="w-4 h-4" />
            <span>{language === 'ru' ? 'СТАНДАРТ БЕЗОПАСНОСТИ BARAKAUP' : language === 'uz' ? 'BARAKA XAVFSIZLIK STANDARTI' : 'BARAKAUP FOOD SAFETY STANDARD'}</span>
          </div>

          <h3 className="text-2xl font-black text-white">
            {t.safetyTitle}
          </h3>

          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-3xl">
            {t.safetyDesc}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t.safetyPoint1}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t.safetyPoint2}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t.safetyPoint3}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{t.safetyPoint4}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
