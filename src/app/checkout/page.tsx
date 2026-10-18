'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';
import { formatUZS } from '@/lib/pricing';
import {
  ShoppingBag,
  Trash2,
  Clock,
  MapPin,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Plus,
  Minus,
} from 'lucide-react';

export default function CheckoutPage() {
  const { items, updateQuantity, removeItem, clearCart, totalOriginal, totalDiscounted, totalSavings, businessName } = useCart();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const router = useRouter();

  const [paymentMethod, setPaymentMethod] = useState<'MOCK' | 'CLICK' | 'PAYME'>('MOCK');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-3xl flex items-center justify-center mx-auto shadow-lg">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-white">{t.cartEmpty}</h2>
        <p className="text-xs text-stone-400 max-w-sm mx-auto">
          {t.cartEmptyDesc}
        </p>
        <a
          href="/marketplace"
          className="btn-neon inline-block text-xs font-black px-6 py-3 rounded-2xl shadow-lg transition-all"
        >
          {t.cartBrowse}
        </a>
      </div>
    );
  }

  const handleCheckout = async () => {
    if (!user) {
      router.push('/login?redirect=/checkout');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const orderPayload = {
        items: items.map((i) => ({
          listingId: i.listingId,
          quantity: i.quantity,
        })),
        paymentMethod,
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to place order');
      }

      sound.playSuccess();
      toast.success(
        language === 'ru'
          ? 'Заказ успешно оформлен! Ваш код готов.'
          : language === 'uz'
          ? 'Buyurtma muvaffaqiyatli qabul qilindi! Olib ketish kodi tayyor.'
          : 'Order placed successfully! Pickup code ready.'
      );
      clearCart();
      router.push(`/orders/${data.order.id}`);
    } catch (err: any) {
      sound.playPing();
      setError(err.message || 'An unexpected error occurred during checkout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {t.cartTitle} ({items.reduce((s, i) => s + i.quantity, 0)})
        </h1>
        <p className="text-xs text-stone-400 mt-1">
          {businessName} • {t.sloganSubtext}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Items List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="foodloop-card rounded-3xl p-5 sm:p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
            <h2 className="text-sm font-black text-white pb-3 border-b border-emerald-500/15 flex items-center justify-between">
              <span>{t.cartItemsTitle}</span>
              <span className="text-xs text-emerald-400 font-bold">{businessName}</span>
            </h2>

            <div className="divide-y divide-emerald-500/15">
              {items.map((item) => (
                <div key={item.listingId} className="py-4 flex gap-4 items-center">
                  <img
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={item.title}
                    className="w-16 h-16 rounded-2xl object-cover bg-black/40 shrink-0 border border-emerald-500/20"
                  />

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-extrabold text-white truncate">
                      {item.title}
                    </h3>
                    <div className="text-xs text-emerald-400 font-black mt-0.5">
                      {formatUZS(item.discountedPrice)}{' '}
                      <span className="text-[10px] text-stone-500 line-through font-normal">
                        {formatUZS(item.originalPrice)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center border border-emerald-500/30 rounded-xl bg-black/40 text-xs">
                        <button
                          onClick={() => updateQuantity(item.listingId, item.quantity - 1)}
                          className="px-2 py-1 text-stone-400 hover:text-white"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-black text-white text-xs">{item.quantity}</span>
                        <button
                          disabled={item.quantity >= item.maxAvailable}
                          onClick={() => updateQuantity(item.listingId, item.quantity + 1)}
                          className="px-2 py-1 text-stone-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.listingId)}
                        className="text-stone-500 hover:text-red-400 p-1 rounded"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-white">
                      {formatUZS(item.discountedPrice * item.quantity)}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-bold">
                      -{formatUZS((item.originalPrice - item.discountedPrice) * item.quantity)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pickup Instructions */}
          <div className="foodloop-card rounded-3xl p-5 border border-emerald-500/25 shadow-xl space-y-3 bg-[#0E1811]">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>{t.pickupLocationTitle}</span>
            </div>
            <p className="text-xs text-stone-300">
              {items[0].businessName} • {items[0].businessAddress}
            </p>
            <div className="p-3 bg-black/40 rounded-2xl border border-emerald-500/20 text-xs text-stone-300 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                {t.cardPickup}: {new Date(items[0].pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(items[0].pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <PickupCountdown pickupStart={items[0].pickupStart} pickupEnd={items[0].pickupEnd} />
          </div>
        </div>

        {/* Right: Payment & Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-2xl space-y-6 bg-[#0E1811]">
            <h2 className="text-sm font-black text-white pb-3 border-b border-emerald-500/15">
              {t.cartSummaryTitle}
            </h2>

            <div className="space-y-2 text-xs text-stone-300">
              <div className="flex justify-between">
                <span>{t.cartOriginalValue}:</span>
                <span className="line-through text-stone-500">{formatUZS(totalOriginal)}</span>
              </div>
              <div className="flex justify-between font-bold text-emerald-400">
                <span>{t.cartSurplusSavings}:</span>
                <span>-{formatUZS(totalSavings)}</span>
              </div>
              <div className="pt-3 border-t border-emerald-500/15 flex justify-between items-baseline">
                <span className="text-sm font-black text-white">{t.cartTotal}:</span>
                <span className="text-2xl font-black text-emerald-400">{formatUZS(totalDiscounted)}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-3 pt-2 border-t border-emerald-500/15">
              <label className="block text-xs font-bold text-white">{t.cartPaymentMethod}</label>
              
              <div className="space-y-2">
                {/* Mock Provider */}
                <label className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                  paymentMethod === 'MOCK' ? 'border-emerald-400 bg-emerald-500/15' : 'border-emerald-500/15 bg-black/30 hover:border-emerald-500/30'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'MOCK'}
                      onChange={() => setPaymentMethod('MOCK')}
                      className="text-emerald-500 focus:ring-emerald-400"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">{t.cartMockPayment}</div>
                      <div className="text-[10px] text-stone-400">{t.cartMockDesc}</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Instant</span>
                </label>

                {/* Click */}
                <label className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                  paymentMethod === 'CLICK' ? 'border-emerald-400 bg-emerald-500/15' : 'border-emerald-500/15 bg-black/30 hover:border-emerald-500/30'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'CLICK'}
                      onChange={() => setPaymentMethod('CLICK')}
                      className="text-emerald-500 focus:ring-emerald-400"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">Click Uzbekistan</div>
                      <div className="text-[10px] text-stone-400">{t.cartClickDesc}</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">Click</span>
                </label>

                {/* Payme */}
                <label className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                  paymentMethod === 'PAYME' ? 'border-emerald-400 bg-emerald-500/15' : 'border-emerald-500/15 bg-black/30 hover:border-emerald-500/30'
                }`}>
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'PAYME'}
                      onChange={() => setPaymentMethod('PAYME')}
                      className="text-emerald-500 focus:ring-emerald-400"
                    />
                    <div>
                      <div className="text-xs font-bold text-white">Payme Uzbekistan</div>
                      <div className="text-[10px] text-stone-400">{t.cartPaymeDesc}</div>
                    </div>
                  </div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">Payme</span>
                </label>
              </div>
            </div>

            {/* User Check & Submit */}
            {!user ? (
              <div className="p-3 bg-amber-950/40 rounded-2xl border border-amber-500/30 text-xs text-amber-200 space-y-2">
                <p className="font-bold">{t.navSignIn}</p>
                <p className="text-[11px] text-amber-300/80">{t.ordersSubtitle}</p>
                <a
                  href="/login?redirect=/checkout"
                  className="btn-neon block text-center w-full py-2.5 rounded-xl text-xs font-black"
                >
                  {t.navSignIn}
                </a>
              </div>
            ) : (
              <button
                onClick={handleCheckout}
                disabled={loading}
                className="btn-neon w-full py-3.5 px-4 rounded-2xl text-xs font-black shadow-xl flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? (
                  <span>{t.cartProcessing}</span>
                ) : (
                  <>
                    <span>{t.cartOrderButton} • {formatUZS(totalDiscounted)}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}

            <div className="flex items-center justify-center gap-2 text-[10px] text-stone-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t.safetyPoint4}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
