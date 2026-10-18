'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  ShieldCheck,
  MapPin,
  Clock,
  ArrowRight,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';

export default function CheckoutPage() {
  const { items, removeItem, updateQuantity, clearCart, totalSavings, totalDiscounted, totalOriginal } = useCart();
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
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-4 text-stone-900">
          <div className="w-16 h-16 bg-[#E8F0EB] text-[#1E3A2F] rounded-3xl flex items-center justify-center mx-auto shadow-xs">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-stone-900">{t.cartEmpty}</h2>
          <p className="text-xs text-stone-600 max-w-sm mx-auto">
            {t.cartEmptyDesc}
          </p>
          <a
            href="/marketplace"
            className="btn-accent inline-block text-xs font-black px-6 py-3 rounded-2xl shadow-md transition-all"
          >
            {t.cartBrowse}
          </a>
        </div>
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
          ? 'Buyurtma muvaffaqiyatli rasmiylashtirildi!'
          : 'Order placed successfully!'
      );
      clearCart();
      router.push(`/orders/${data.order.id}`);
    } catch (err: any) {
      sound.playPop();
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  const businessName = items[0]?.businessName;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          {t.cartTitle}
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          {t.cartOneMerchantNotice}
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Items List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="foodloop-card card-warm rounded-3xl p-5 sm:p-6 border border-[#E8E3D9] shadow-xs space-y-4 bg-white text-stone-900">
            <h2 className="text-sm font-black text-stone-900 pb-3 border-b border-stone-100 flex items-center justify-between">
              <span>{t.cartItemsTitle}</span>
              <span className="text-xs text-[#1E3A2F] font-bold">{businessName}</span>
            </h2>

            <div className="divide-y divide-stone-100">
              {items.map((item) => (
                <div key={item.listingId} className="py-4 flex gap-4 items-center">
                  <img
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={item.title}
                    className="w-16 h-16 rounded-2xl object-cover bg-stone-100 shrink-0 border border-stone-200"
                  />

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-extrabold text-stone-900 truncate">
                      {item.title}
                    </h3>
                    <div className="text-xs text-[#1E3A2F] font-black mt-0.5">
                      {formatUZS(item.discountedPrice)}{' '}
                      <span className="text-[10px] text-stone-400 line-through font-normal">
                        {formatUZS(item.originalPrice)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center border border-stone-200 rounded-xl bg-[#FBF9F5] text-xs">
                        <button
                          onClick={() => updateQuantity(item.listingId, item.quantity - 1)}
                          className="px-2 py-1 text-stone-600 hover:text-stone-900"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-black text-stone-900 text-xs">{item.quantity}</span>
                        <button
                          disabled={item.quantity >= item.maxAvailable}
                          onClick={() => updateQuantity(item.listingId, item.quantity + 1)}
                          className="px-2 py-1 text-stone-600 hover:text-stone-900 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.listingId)}
                        className="text-stone-400 hover:text-red-600 p-1 rounded"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-[#1E3A2F]">
                      {formatUZS(item.discountedPrice * item.quantity)}
                    </div>
                    <div className="text-[10px] text-[#E05638] font-bold">
                      -{formatUZS((item.originalPrice - item.discountedPrice) * item.quantity)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pickup Instructions */}
          <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-3 bg-white text-stone-900">
            <div className="flex items-center gap-2 text-xs font-bold text-stone-900">
              <MapPin className="w-4 h-4 text-[#E05638]" />
              <span>{t.pickupLocationTitle}</span>
            </div>
            <p className="text-xs text-stone-600">
              {items[0].businessName} • {items[0].businessAddress}
            </p>
            <div className="p-3 bg-[#FBF9F5] rounded-2xl border border-stone-200 text-xs text-stone-700 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#1E3A2F] shrink-0" />
              <span>
                {t.cardPickup}: {new Date(items[0].pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(items[0].pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <PickupCountdown pickupStart={items[0].pickupStart} pickupEnd={items[0].pickupEnd} />
          </div>
        </div>

        {/* Right: Payment & Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-sm space-y-6 bg-white text-stone-900">
            <h2 className="text-sm font-black text-stone-900 pb-3 border-b border-stone-100">
              {t.cartSummaryTitle}
            </h2>

            {/* Calculations */}
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>{t.cartOriginalValue}</span>
                <span className="line-through">{formatUZS(totalOriginal)}</span>
              </div>
              <div className="flex justify-between text-[#E05638] font-bold">
                <span>{t.cartSurplusSavings}</span>
                <span>-{formatUZS(totalSavings)}</span>
              </div>
              <div className="border-t border-stone-100 pt-3 flex justify-between text-base font-black text-stone-900">
                <span>{t.cartTotalToPay}</span>
                <span className="text-xl text-[#1E3A2F]">{formatUZS(totalDiscounted)}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <label className="block text-xs font-bold text-stone-700">
                {t.cartSelectPayment}
              </label>

              <div className="space-y-2">
                {/* Click */}
                <label
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'CLICK'
                      ? 'border-[#1E3A2F] bg-[#E8F0EB]/50'
                      : 'border-stone-200 bg-[#FBF9F5] hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'CLICK'}
                      onChange={() => setPaymentMethod('CLICK')}
                      className="text-[#1E3A2F] focus:ring-[#1E3A2F]"
                    />
                    <div>
                      <div className="text-xs font-black text-stone-900">Click Uzbekistan</div>
                      <div className="text-[10px] text-stone-500">{t.cartClickDesc}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">Click</span>
                </label>

                {/* Payme */}
                <label
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'PAYME'
                      ? 'border-[#1E3A2F] bg-[#E8F0EB]/50'
                      : 'border-stone-200 bg-[#FBF9F5] hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'PAYME'}
                      onChange={() => setPaymentMethod('PAYME')}
                      className="text-[#1E3A2F] focus:ring-[#1E3A2F]"
                    />
                    <div>
                      <div className="text-xs font-black text-stone-900">Payme Uzbekistan</div>
                      <div className="text-[10px] text-stone-500">{t.cartPaymeDesc}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded-md">Payme</span>
                </label>

                {/* Test Mock Payment */}
                <label
                  className={`flex items-center justify-between p-3 rounded-2xl border cursor-pointer transition-all ${
                    paymentMethod === 'MOCK'
                      ? 'border-[#1E3A2F] bg-[#E8F0EB]/50'
                      : 'border-stone-200 bg-[#FBF9F5] hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'MOCK'}
                      onChange={() => setPaymentMethod('MOCK')}
                      className="text-[#1E3A2F] focus:ring-[#1E3A2F]"
                    />
                    <div>
                      <div className="text-xs font-black text-stone-900">{t.cartMockPayment}</div>
                      <div className="text-[10px] text-stone-500">{t.cartMockDesc}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#1E3A2F] bg-[#E8F0EB] px-2 py-0.5 rounded-md">Demo</span>
                </label>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-2">
              {!user ? (
                <a
                  href="/login?redirect=/checkout"
                  className="btn-accent block text-center w-full py-3.5 rounded-2xl text-xs font-black shadow-md"
                >
                  {t.authSignInBtn} ➔
                </a>
              ) : (
                <button
                  disabled={loading}
                  onClick={handleCheckout}
                  className="btn-accent w-full py-3.5 px-4 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <span>{t.cartProcessing}</span>
                  ) : (
                    <>
                      <span>{t.cartConfirmAndPay}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] text-stone-500">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E3A2F]" />
              <span>{t.heroSafetyPledge} • SanQvaN 100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
