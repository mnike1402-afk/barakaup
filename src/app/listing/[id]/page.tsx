'use client';

import React, { useEffect, useState, use } from 'react';
import { logger } from '@/lib/logger';
import {
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  Store,
  Phone,
  Sparkles,
  ArrowLeft,
  TrendingDown,
  Star,
  Navigation,
  Plus,
  Minus,
} from 'lucide-react';
import { formatUZS } from '@/lib/pricing';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';

interface ListingDetail {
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
  expiryDate: string;
  allergens?: string;
  dietaryTags?: string;
  imageUrl?: string;
  status: string;
  business: {
    id: string;
    businessName: string;
    category: string;
    city: string;
    district: string;
    address: string;
    phone: string;
    bio?: string;
    bannerImage?: string;
  };
}

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const { addItem } = useCart();
  const { t, language } = useLanguage();

  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch(`/api/listings/${id}`);
        if (res.ok) {
          const data = await res.json();
          setListing(data.listing);
        }
      } catch (e) {
        logger.error('Failed to load listing details', e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-8 w-40 bg-[#0E1811] rounded-2xl" />
        <div className="h-96 bg-[#0E1811] rounded-3xl" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-black text-white">
          {language === 'ru' ? 'Предложение не найдено' : language === 'uz' ? 'Taklif topilmadi' : 'Listing Not Found'}
        </h2>
        <p className="text-xs text-stone-400">
          {language === 'ru'
            ? 'Срок действия предложения истек, либо все порции уже выкуплены.'
            : language === 'uz'
            ? 'Bu taom muddati tugagan yoki to\'liq sotib bo\'lingan bo\'lishi mumkin.'
            : 'This food drop may have expired or is completely sold out.'}
        </p>
        <a href="/marketplace" className="btn-neon inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-lg">
          {t.cartBrowse}
        </a>
      </div>
    );
  }

  const savings = listing.originalPrice - listing.discountedPrice;

  const handleAdd = () => {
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
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const formatTime = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    } catch {
      return '18:00';
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Back button */}
      <a
        href="/marketplace"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>
          {language === 'ru' ? 'Назад к предложениям' : language === 'uz' ? `${t.navDeals}ga qaytish` : 'Back to Deals'}
        </span>
      </a>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Image & Details */}
        <div className="md:col-span-7 space-y-6">
          <div className="relative rounded-3xl overflow-hidden bg-black/40 shadow-2xl border border-emerald-500/30">
            <img
              src={
                listing.imageUrl ||
                'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'
              }
              alt={listing.title}
              className="w-full h-80 sm:h-96 object-cover"
            />
            {/* Badges */}
            <div className="absolute top-4 right-4 bg-emerald-500 text-stone-950 font-black text-sm px-3.5 py-1.5 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.5)] flex items-center gap-1">
              <TrendingDown className="w-4 h-4" />
              <span>-{listing.discountPercentage}%</span>
            </div>

            {listing.listingType === 'SURPRISE_BOX' && (
              <div className="absolute top-4 left-4 bg-amber-400 text-stone-950 font-black text-xs px-3 py-1 rounded-full shadow-md">
                Surprise Box 🎁
              </div>
            )}
          </div>

          {/* Description & Attributes */}
          <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 px-3 py-1 rounded-xl">
                {listing.category}
              </span>
              {listing.dietaryTags && (
                <span className="bg-black/40 border border-white/10 text-stone-300 px-3 py-1 rounded-xl">
                  {listing.dietaryTags}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-white">
              {listing.title}
            </h1>

            <p className="text-sm text-stone-300 leading-relaxed">
              {listing.description}
            </p>

            {/* Allergens warning */}
            {listing.allergens && (
              <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/30 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-200">
                  <span className="font-bold">{t.cardAllergens}: </span>
                  {listing.allergens}
                </div>
              </div>
            )}

            {/* Strict Food Safety Pledge */}
            <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-stone-200 space-y-1">
                <p className="font-bold text-white">{t.safetyTitle}</p>
                <p className="text-stone-300 leading-relaxed">
                  {t.safetyDesc}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Price & Order Action Card */}
        <div className="md:col-span-5 space-y-6">
          <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-2xl space-y-6 bg-[#0E1811]">
            {/* Price block */}
            <div className="space-y-1">
              <div className="text-xs text-stone-400 font-semibold">{t.cardDiscountedPrice}</div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-emerald-400">
                  {formatUZS(listing.discountedPrice)}
                </span>
                <span className="text-base text-stone-500 line-through">
                  {formatUZS(listing.originalPrice)}
                </span>
              </div>
              <p className="text-xs font-bold text-emerald-400">
                {t.cardSavings}: {formatUZS(savings)} (-{listing.discountPercentage}%)
              </p>
            </div>

            {/* Scheduled Pickup Window */}
            <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>{t.cardPickupWindow}</span>
              </div>
              <div className="text-sm font-black text-emerald-400">
                {t.cardToday}, {formatTime(listing.pickupStart)} – {formatTime(listing.pickupEnd)}
              </div>
              <p className="text-[11px] text-stone-400">
                {t.orderShowAtPickup}
              </p>
            </div>

            {/* Quantity Selector & Action */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-stone-300">
                <span>{t.cardStock}:</span>
                <span className="text-emerald-400 font-bold">
                  {listing.quantity} {t.cardPortions}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center border border-emerald-500/30 rounded-2xl bg-black/40 text-xs">
                  <button
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="px-3.5 py-2.5 text-stone-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 text-sm font-black text-white">
                    {qty}
                  </span>
                  <button
                    disabled={qty >= listing.quantity}
                    onClick={() => setQty((q) => Math.min(listing.quantity, q + 1))}
                    className="px-3.5 py-2.5 text-stone-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={handleAdd}
                  disabled={listing.quantity <= 0}
                  className={`flex-1 py-3.5 px-4 rounded-2xl font-black text-xs shadow-xl flex items-center justify-center gap-2 transition-all ${
                    added
                      ? 'bg-emerald-600 text-white'
                      : 'btn-neon'
                  }`}
                >
                  {added ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-stone-950" />
                      <span>{t.cardAdded}</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>{t.cardAddToCart} • {formatUZS(listing.discountedPrice * qty)}</span>
                    </>
                  )}
                </button>
              </div>

              <a
                href="/checkout"
                className="btn-neon block text-center w-full py-3 rounded-2xl text-xs font-black shadow-lg"
              >
                {t.navCart} ➔
              </a>
            </div>

            {/* Merchant Location Card */}
            <div className="pt-4 border-t border-emerald-500/15 space-y-2">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-emerald-400" />
                <h4 className="text-xs font-bold text-white">
                  {listing.business.businessName}
                </h4>
              </div>

              <div className="flex items-start gap-2 text-xs text-stone-300">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  {listing.business.address}, {listing.business.district}, {listing.business.city}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{listing.business.phone}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
