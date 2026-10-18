'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import {
  Sparkles,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Clock,
  Search,
  Star,
  ChevronRight,
  TrendingDown,
  Store,
  CheckCircle2,
  Heart,
  Plus,
  Check,
  AlertCircle,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';
import { useFavorites } from '@/context/FavoritesContext';

const StoreMap = dynamic(() => import('@/components/StoreMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[400px] bg-stone-100 rounded-3xl animate-pulse flex items-center justify-center text-xs text-stone-400">
      Xarita yuklanmoqda...
    </div>
  ),
});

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
  dietaryTags?: string;
  business: {
    id: string;
    businessName: string;
    city: string;
    district: string;
    address: string;
  };
}

const CATEGORY_ITEMS = [
  { key: 'all', icon: '🍽️' },
  { key: 'bakery', icon: '🥐' },
  { key: 'meals', icon: '🍲' },
  { key: 'fruits', icon: '🍎' },
  { key: 'drinks', icon: '🧃' },
  { key: 'dairy', icon: '🧀' },
];

export default function HomePage() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { addItem, items } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [featuredListings, setFeaturedListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    async function loadDeals() {
      try {
        const res = await fetch('/api/listings?limit=8');
        if (res.ok) {
          const data = await res.json();
          setFeaturedListings(data.listings || []);
        }
      } catch {
        // Fallback gracefully
      } finally {
        setLoading(false);
      }
    }
    loadDeals();
  }, []);

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  const getQty = (listingId: string) => {
    const item = items.find((i) => i.listingId === listingId);
    return item ? item.quantity : 0;
  };

  const handleAddToCart = (listing: ListingItem, qty: number = 1) => {
    sound.playPop();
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
      {/* Top Search Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/marketplace?q=${encodeURIComponent(searchQuery)}`);
          }}
          className="relative flex items-center"
        >
          <Search className="w-5 h-5 text-[#1E3A2F] absolute left-4 pointer-events-none" />
          <input
            type="text"
            placeholder={t.heroSearchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-28 py-3.5 bg-white border border-[#E8E3D9] rounded-2xl text-sm text-stone-900 placeholder-stone-400 focus:outline-hidden focus:border-[#1E3A2F] focus:ring-2 focus:ring-[#1E3A2F]/10 shadow-xs"
          />
          <button
            type="submit"
            className="absolute right-2 btn-accent px-4 py-2 rounded-xl text-xs font-black"
          >
            {t.searchBtn}
          </button>
        </form>
      </section>

      {/* Hero Promo Banner (Warm Forest Green & Saffron Accent) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-[#1E3A2F] border border-[#2A4E40] p-6 sm:p-10 shadow-lg text-white">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Left text */}
            <div className="md:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[#F59E0B] text-xs font-black tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>{t.heroDiscount}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
                {t.heroTitle}
              </h1>

              <p className="text-[#E8F0EB] text-sm sm:text-base max-w-xl leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <a
                  href="/marketplace"
                  className="btn-accent inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-black shadow-md"
                >
                  <span>{t.heroCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>

                <a
                  href="/map"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/20 text-white border border-white/25 text-xs font-bold transition-all"
                >
                  <MapPin className="w-4 h-4 text-[#F59E0B]" />
                  <span>{t.navMap}</span>
                </a>
              </div>
            </div>

            {/* Right Visual Card */}
            <div className="md:col-span-5 relative">
              <div className="relative mx-auto max-w-sm rounded-3xl overflow-hidden border border-white/20 shadow-2xl bg-[#142820] group">
                <img
                  src="/images/hero-fresh.jpg"
                  alt="Fresh Surplus Meals"
                  fetchPriority="high"
                  loading="eager"
                  width={384}
                  height={224}
                  className="w-full h-56 sm:h-64 object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 right-3 bg-[#C9452A] text-white font-black text-xs px-3 py-1 rounded-full shadow-md">
                  -50%
                </div>
                <div className="p-4 space-y-1">
                  <span className="text-[10px] font-black text-[#F59E0B] uppercase tracking-widest">
                    {language === 'ru' ? 'СВЕЖИЕ СКИДКИ' : language === 'uz' ? 'YANGI CHEGIRMA' : 'FRESH DROPS'}
                  </span>
                  <p className="font-bold text-white text-base">
                    {language === 'ru' ? 'Выбор дня • Свежие блюда с кухни' : language === 'uz' ? "Sog'lom tanlov • Yangi taomlar to'plami" : 'Chef\'s Pick • Fresh Kitchen Surplus'}
                  </p>
                  <p className="text-xs text-[#C5D3CC]">
                    {language === 'ru' ? 'Партнеры: Andijon Tandir, Bobur Osh, Vodiy Shirinliklari' : 'Hamkorlar: Andijon Tandir, Bobur Osh, Vodiy Shirinliklari'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2">
            <span>{t.categoriesTitle}</span>
          </h2>
          <a
            href="/marketplace"
            className="text-xs font-bold text-[#1E3A2F] hover:text-[#C9452A] flex items-center gap-1 transition-colors"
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
                    ? 'bg-[#1E3A2F] border-[#1E3A2F] text-white shadow-md scale-[1.02]'
                    : 'bg-white border-[#E8E3D9] text-stone-800 hover:border-[#1E3A2F] hover:bg-[#F5F1E9] shadow-xs'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#FBF9F5] border border-stone-200 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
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

      {/* Featured Deals Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[#1E3A2F] text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#C9452A]" />
              <span>{t.popularSubtitle}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              {t.popularTitle}
            </h2>
          </div>

          <a
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-xs font-black text-[#1E3A2F] hover:text-[#C9452A] transition-colors"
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
                className="h-80 rounded-3xl skeleton-pulse border border-[#E8E3D9]"
              />
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="foodloop-card p-10 text-center rounded-3xl space-y-3 bg-white border border-[#E8E3D9]">
            <AlertCircle className="w-10 h-10 text-stone-400 mx-auto" />
            <h3 className="text-base font-bold text-stone-800">
              {language === 'ru' ? 'Сейчас нет активных предложений' : 'Hozircha faol takliflar yo‘q'}
            </h3>
            <p className="text-xs text-stone-500 max-w-sm mx-auto">
              {language === 'ru' ? 'Загляните позже, когда рестораны и пекарни обновят вечерние излишки.' : 'Restoran va novvoyxonalar kechki ortiqcha taomlarni joylaganda tekshiring.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredListings.map((listing) => {
              const currentQty = getQty(listing.id);
              return (
                <div
                  key={listing.id}
                  className="foodloop-card rounded-3xl flex flex-col overflow-hidden group border border-[#E8E3D9] bg-white shadow-xs hover:shadow-md transition-all"
                >
                  {/* Food Image & Floating Badges */}
                  <div className="relative h-48 bg-stone-100 overflow-hidden">
                    <img
                      src={
                        listing.imageUrl ||
                        'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=400&q=75'
                      }
                      alt={listing.title}
                      loading="lazy"
                      width={320}
                      height={192}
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
                            ? 'bg-[#C9452A] text-white border-[#C9452A] shadow-md'
                            : 'bg-white/80 text-stone-600 border-stone-200 hover:text-[#C9452A]'
                        }`}
                        title="Sevimlilarga qo'shish"
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFavorite(listing.id) ? 'fill-current' : ''}`} />
                      </button>
                      <div className="badge-discount text-xs flex items-center gap-1 shadow-sm">
                        <TrendingDown className="w-3.5 h-3.5" />
                        <span>-{listing.discountPercentage}%</span>
                      </div>
                    </div>

                    {listing.listingType === 'SURPRISE_BOX' && (
                      <div className="absolute top-3 left-3 bg-[#D97706] text-white font-black text-[10px] px-2.5 py-1 rounded-full shadow-md z-10">
                        Surprise Box 🎁
                      </div>
                    )}

                    <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                      <div className="bg-white/90 backdrop-blur-md text-stone-800 text-[10px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-stone-200 shadow-xs">
                        <Clock className="w-3 h-3 text-[#1E3A2F]" />
                        <span>{t.cardPickup}: {formatPickupWindow(listing.pickupStart, listing.pickupEnd)}</span>
                      </div>
                      <PickupCountdown pickupStart={listing.pickupStart} pickupEnd={listing.pickupEnd} compact />
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                        <span className="font-bold text-[#1E3A2F] bg-[#E8F0EB] px-2 py-0.5 rounded-md text-[10px]">
                          {listing.category}
                        </span>
                        <span className="truncate max-w-[130px] text-[11px] font-medium text-stone-600">
                          {listing.business.businessName}
                        </span>
                      </div>

                      <a href={`/listing/${listing.id}`}>
                        <h3 className="font-extrabold text-stone-900 text-base group-hover:text-[#1E3A2F] transition-colors line-clamp-1">
                          {listing.title}
                        </h3>
                      </a>

                      <p className="text-xs text-stone-600 line-clamp-2 mt-1">
                        {listing.description}
                      </p>
                    </div>

                    {/* Stock remaining & Rating */}
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-100">
                      <span className="text-stone-500 font-medium">
                        {t.cardStock}{' '}
                        <span className="text-[#C9452A] font-bold">
                          {listing.quantity} {t.cardPortions}
                        </span>
                      </span>

                      <div className="flex items-center gap-1 text-[#D97706] font-bold text-[11px]">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span>4.9</span>
                      </div>
                    </div>

                    {/* Pricing & Add To Cart Button */}
                    <div className="flex items-center justify-between pt-2">
                      <div>
                        <div className="text-base font-black text-[#1E3A2F]">
                          {formatUZS(listing.discountedPrice)}
                        </div>
                        <div className="text-[11px] text-stone-600 line-through font-semibold">
                          {formatUZS(listing.originalPrice)}
                        </div>
                      </div>

                      <button
                        onClick={() => handleAddToCart(listing, 1)}
                        className={`text-xs font-black px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shadow-sm ${
                          addedId === listing.id
                            ? 'bg-[#1E3A2F] text-white'
                            : 'btn-accent'
                        }`}
                      >
                        {addedId === listing.id ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.cardAdded}</span>
                          </>
                        ) : currentQty > 0 ? (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>+{currentQty}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>{t.cardAddToCart}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Interactive Map Showcase Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5 text-[#1E3A2F] text-xs font-bold uppercase tracking-wider mb-1">
              <MapPin className="w-3.5 h-3.5 text-[#C9452A]" />
              <span>{language === 'ru' ? 'Карта заведений Андижана' : language === 'uz' ? 'Andijon shahri va viloyati xaritasi' : 'Andijan Store Map'}</span>
            </div>
            <h2 className="text-2xl font-black text-stone-900 tracking-tight">
              {t.mapTitle}
            </h2>
          </div>
          <a
            href="/map"
            className="btn-accent text-xs font-black px-4 py-2 rounded-xl"
          >
            {language === 'ru' ? 'Открыть карту' : language === 'uz' ? 'Katta xarita' : 'Full Map'}
          </a>
        </div>

        <div className="overflow-hidden rounded-3xl border border-[#E8E3D9] shadow-md bg-white">
          <StoreMap />
        </div>
      </section>

      {/* Brand & Eco Slogan Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#F5F1E9] border border-[#E8E3D9] p-8 sm:p-12 text-center space-y-6 shadow-sm relative overflow-hidden">
          <div className="space-y-2 relative z-10">
            <span className="text-[#1E3A2F] font-black text-xs uppercase tracking-widest bg-[#E8F0EB] px-3 py-1 rounded-full border border-stone-200">
              {t.ecoTitle}
            </span>
            <h2 className="text-3xl sm:text-5xl font-black text-stone-900 italic tracking-tight">
              &ldquo;{t.sloganTitle}&rdquo;
            </h2>
            <p className="text-stone-600 text-sm max-w-xl mx-auto">
              {t.sloganSubtext}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2 relative z-10">
            <div className="px-4 py-2 rounded-2xl bg-white border border-[#E8E3D9] text-[#1E3A2F] font-bold text-xs flex items-center gap-2 shadow-xs">
              <Sparkles className="w-4 h-4 text-[#C9452A]" />
              <span>{t.sloganPillEco}</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-white border border-[#E8E3D9] text-[#1E3A2F] font-bold text-xs flex items-center gap-2 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-[#1E3A2F]" />
              <span>{t.sloganPillQuality}</span>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-white border border-[#E8E3D9] text-[#1E3A2F] font-bold text-xs flex items-center gap-2 shadow-xs">
              <Store className="w-4 h-4 text-[#D97706]" />
              <span>{t.sloganPillLocal}</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-bold text-[#1E3A2F] uppercase tracking-widest">
            {t.howItWorksSubtitle}
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
            {t.howItWorksTitle}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="foodloop-card p-6 rounded-3xl border border-[#E8E3D9] bg-white space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#1E3A2F] text-white font-black text-xl flex items-center justify-center shadow-md">
              1
            </div>
            <h3 className="font-extrabold text-stone-900 text-base">
              {t.step1Title}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.step1Desc}
            </p>
          </div>

          <div className="foodloop-card p-6 rounded-3xl border border-[#E8E3D9] bg-white space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#1E3A2F] text-white font-black text-xl flex items-center justify-center shadow-md">
              2
            </div>
            <h3 className="font-extrabold text-stone-900 text-base">
              {t.step2Title}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.step2Desc}
            </p>
          </div>

          <div className="foodloop-card p-6 rounded-3xl border border-[#E8E3D9] bg-white space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#1E3A2F] text-white font-black text-xl flex items-center justify-center shadow-md">
              3
            </div>
            <h3 className="font-extrabold text-stone-900 text-base">
              {t.step3Title}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.step3Desc}
            </p>
          </div>
        </div>
      </section>

      {/* Safety Pledge Banner */}
      <section id="safety" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#1E3A2F] border border-[#2A4E40] p-8 sm:p-10 space-y-4 shadow-lg text-white">
          <div className="inline-flex items-center gap-2 bg-white/15 border border-white/20 text-[#F59E0B] text-xs font-black px-3 py-1 rounded-full">
            <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
            <span>{language === 'ru' ? 'СТАНДАРТ БЕЗОПАСНОСТИ BARAKAUP' : language === 'uz' ? 'BARAKA XAVFSIZLIK STANDARTI' : 'BARAKAUP FOOD SAFETY STANDARD'}</span>
          </div>

          <h3 className="text-2xl font-black text-white">
            {t.safetyTitle}
          </h3>

          <p className="text-xs sm:text-sm text-[#E8F0EB] leading-relaxed max-w-3xl">
            {t.safetyDesc}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="flex items-center gap-2 text-xs text-[#E8F0EB] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{t.safetyPoint1}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#E8F0EB] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{t.safetyPoint2}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#E8F0EB] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{t.safetyPoint3}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#E8F0EB] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>{t.safetyPoint4}</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
