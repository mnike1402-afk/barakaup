'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  Clock,
  MapPin,
  TrendingDown,
  ShoppingBag,
  ShieldCheck,
  Star,
  Check,
  AlertTriangle,
  ArrowLeft,
  Store,
  Phone,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/context/ToastContext';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';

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
    rating?: number;
  };
}

export default function ListingDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const { t, language } = useLanguage();
  const { addItem } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    async function loadListing() {
      try {
        const res = await fetch(`/api/listings/${id}`);
        if (res.ok) {
          const data = await res.json();
          setListing(data.listing);
        }
      } catch {
        // Handled in UI
      } finally {
        setLoading(false);
      }
    }
    if (id) loadListing();
  }, [id]);

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <div className="h-8 w-40 skeleton-pulse rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-7 h-96 skeleton-pulse rounded-3xl" />
          <div className="md:col-span-5 h-80 skeleton-pulse rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-3">
          <AlertCircle className="w-12 h-12 text-[#C9452A] mx-auto" />
          <h2 className="text-2xl font-black text-stone-900">
            {language === 'ru' ? 'Предложение не найдено' : language === 'uz' ? 'Taklif topilmadi' : 'Listing Not Found'}
          </h2>
          <p className="text-xs text-stone-600 max-w-sm mx-auto">
            {language === 'ru'
              ? 'Срок действия предложения истек, либо все порции уже выкуплены.'
              : language === 'uz'
              ? 'Bu taom muddati tugagan yoki to‘liq sotib bo‘lingan bo‘lishi mumkin.'
              : 'This food drop may have expired or is completely sold out.'}
          </p>
          <a href="/marketplace" className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md">
            {t.cartBrowse}
          </a>
        </div>
      </div>
    );
  }

  const savings = listing.originalPrice - listing.discountedPrice;

  const handleAdd = () => {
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
    setAdded(true);
    toast.success(`${listing.title} • ${t.cardAdded}`);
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
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#1E3A2F] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>
          {language === 'ru' ? 'Назад к предложениям' : language === 'uz' ? `${t.navDeals}ga qaytish` : 'Back to Deals'}
        </span>
      </a>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Image & Details */}
        <div className="md:col-span-7 space-y-6">
          <div className="relative rounded-3xl overflow-hidden bg-stone-100 shadow-md border border-[#E8E3D9]">
            <img
              src={
                listing.imageUrl ||
                'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'
              }
              alt={listing.title}
              className="w-full h-80 sm:h-96 object-cover"
            />
            {/* Badges */}
            <div className="absolute top-4 right-4 bg-[#C9452A] text-white font-black text-sm px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-1">
              <TrendingDown className="w-4 h-4" />
              <span>-{listing.discountPercentage}%</span>
            </div>

            {listing.listingType === 'SURPRISE_BOX' && (
              <div className="absolute top-4 left-4 bg-[#D97706] text-white font-black text-xs px-3 py-1 rounded-full shadow-md">
                Surprise Box 🎁
              </div>
            )}
          </div>

          {/* Description & Attributes */}
          <div className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs space-y-4 bg-white text-stone-900">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="bg-[#E8F0EB] text-[#1E3A2F] px-3 py-1 rounded-xl">
                {listing.category}
              </span>
              {listing.dietaryTags && (
                <span className="bg-stone-100 border border-stone-200 text-stone-700 px-3 py-1 rounded-xl">
                  {listing.dietaryTags}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-stone-900">
              {listing.title}
            </h1>

            <p className="text-sm text-stone-600 leading-relaxed">
              {listing.description}
            </p>

            {/* Allergens warning */}
            {listing.allergens && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <span className="font-bold">{t.cardAllergens}: </span>
                  {listing.allergens}
                </div>
              </div>
            )}

            {/* Strict Food Safety Pledge */}
            <div className="p-4 rounded-2xl bg-[#E8F0EB] border border-[#1E3A2F]/20 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#1E3A2F] shrink-0 mt-0.5" />
              <div className="text-xs text-[#1E3A2F] space-y-1">
                <p className="font-bold">{t.safetyTitle}</p>
                <p className="text-stone-700 leading-relaxed">
                  {t.safetyDesc}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Price & Order Action Card */}
        <div className="md:col-span-5 space-y-6">
          <div className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-sm space-y-6 bg-white text-stone-900">
            {/* Price block */}
            <div className="space-y-1">
              <div className="text-xs text-stone-500 font-semibold">{t.cardDiscountedPrice}</div>
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-[#1E3A2F]">
                  {formatUZS(listing.discountedPrice)}
                </span>
                <span className="text-base text-stone-400 line-through">
                  {formatUZS(listing.originalPrice)}
                </span>
              </div>
              <p className="text-xs font-bold text-[#C9452A]">
                {t.cardSavings}: {formatUZS(savings)} (-{listing.discountPercentage}%)
              </p>
            </div>

            {/* Pickup time countdown */}
            <div className="p-4 rounded-2xl bg-[#FBF9F5] border border-stone-200 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-800">
                <Clock className="w-4 h-4 text-[#1E3A2F]" />
                <span>{t.cardPickupWindow}</span>
              </div>
              <div className="text-sm font-extrabold text-stone-900">
                {t.cardToday}, {formatTime(listing.pickupStart)} – {formatTime(listing.pickupEnd)}
              </div>
              <PickupCountdown pickupStart={listing.pickupStart} pickupEnd={listing.pickupEnd} />
            </div>

            {/* Stock status */}
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-stone-500">{t.cardAvailableStock}</span>
              <span className="text-[#C9452A] font-bold">
                {listing.quantity} {t.cardPortions}
              </span>
            </div>

            {/* Quantity Selector & Add Button */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-stone-700">
                  {language === 'ru' ? 'Количество порций' : language === 'uz' ? 'Porsiyalar soni' : 'Quantity'}
                </span>
                <div className="flex items-center border border-stone-200 rounded-xl bg-[#FBF9F5] text-xs">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="px-3 py-1.5 text-stone-600 hover:text-stone-900 font-bold"
                  >
                    -
                  </button>
                  <span className="px-3 font-black text-stone-900 text-xs">{qty}</span>
                  <button
                    disabled={qty >= listing.quantity}
                    onClick={() => setQty(Math.min(listing.quantity, qty + 1))}
                    className="px-3 py-1.5 text-stone-600 hover:text-stone-900 font-bold disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                onClick={handleAdd}
                className={`w-full py-3.5 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2 transition-all ${
                  added ? 'bg-[#1E3A2F] text-white' : 'btn-accent'
                }`}
              >
                {added ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>{t.cardAdded}</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>{t.cardAddToBag} ({formatUZS(listing.discountedPrice * qty)})</span>
                  </>
                )}
              </button>

              <a
                href="/checkout"
                className="btn-primary block text-center w-full py-3 rounded-2xl text-xs font-black shadow-sm"
              >
                {language === 'ru' ? 'Перейти к оформлению' : language === 'uz' ? 'Xaridni rasmiylashtirish' : 'Go to Checkout'}
              </a>
            </div>
          </div>

          {/* Store Info Card */}
          <div className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs space-y-4 bg-white text-stone-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-[#1E3A2F]" />
                <h3 className="font-extrabold text-stone-900 text-base">
                  {listing.business.businessName}
                </h3>
              </div>
              <div className="flex items-center gap-1 text-[#D97706] font-bold text-xs">
                <Star className="w-4 h-4 fill-current" />
                <span>{listing.business.rating || 4.9}</span>
              </div>
            </div>

            {listing.business.bio && (
              <p className="text-xs text-stone-600 leading-relaxed">
                {listing.business.bio}
              </p>
            )}

            <div className="space-y-2 text-xs text-stone-600 pt-2 border-t border-stone-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C9452A] shrink-0" />
                <span>{listing.business.address}, {listing.business.district}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#1E3A2F] shrink-0" />
                <span>{listing.business.phone}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
