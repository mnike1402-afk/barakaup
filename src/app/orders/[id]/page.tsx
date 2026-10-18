'use client';

import React, { useEffect, useState, use } from 'react';
import {
  CheckCircle2,
  Clock,
  MapPin,
  Store,
  Phone,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  ArrowLeft,
  Navigation,
  Printer,
  Share2,
  Star,
} from 'lucide-react';
import { formatUZS } from '@/lib/pricing';
import { canCustomerCancelOrder } from '@/lib/order-state';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { sound } from '@/lib/sound';
import PickupQRCode from '@/components/PickupQRCode';
import PickupCountdown from '@/components/PickupCountdown';

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  pickupCode: string;
  pinCode?: string | null;
  qrToken?: string | null;
  pickupStart: string;
  pickupEnd: string;
  totalOriginal: number;
  totalDiscounted: number;
  paymentMethod: string;
  paymentStatus: string;
  collectedAt?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  createdAt: string;
  business: {
    businessName: string;
    category: string;
    city: string;
    district: string;
    address: string;
    phone: string;
  };
  orderItems: {
    id: string;
    title: string;
    quantity: number;
    pricePerUnit: number;
    totalPrice: number;
  }[];
  review?: {
    id: string;
    rating: number;
    comment?: string | null;
  } | null;
}

const STATUS_STEPS = ['CONFIRMED', 'READY_FOR_PICKUP', 'COLLECTED'];

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Review states
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { t, language } = useLanguage();
  const { toast, showConfirm } = useToast();

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/orders/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(language === 'ru' ? 'Спасибо за ваш отзыв!' : 'Sharhingiz uchun katta rahmat!');
        sound.playSuccess();
        await fetchOrder();
      } else {
        toast.error(data.error || 'Sharh qoldirishda xatolik');
      }
    } catch (err: any) {
      toast.error(err.message || 'Xatolik yuz berdi');
    } finally {
      setSubmittingReview(false);
    }
  };

  const fetchOrder = async () => {
    try {
      const res = await fetch(`/api/orders/${id}`);
      if (res.ok) {
        const data = await res.json();
        setOrder(data.order);
      } else {
        const err = await res.json();
        setError(err.error || 'Buyurtmani yuklab bo‘lmadi');
      }
    } catch {
      setError('Tarmoq xatosi');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    const interval = setInterval(fetchOrder, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const copyCode = () => {
    if (order?.pickupCode) {
      navigator.clipboard.writeText(order.pickupCode);
      toast.success(t.orderCopiedNotification);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCancel = () => {
    showConfirm({
      title: language === 'ru' ? 'Отмена заказа' : language === 'uz' ? 'Buyurtmani bekor qilish' : 'Cancel Order',
      message: t.orderConfirmCancelDialog,
      confirmText: t.orderCancelButton,
      isDestructive: true,
      onConfirm: async () => {
        setCancelling(true);
        try {
          const res = await fetch(`/api/orders/${id}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reason: 'Xaridor tomonidan bekor qilindi' }),
          });
          const data = await res.json();
          if (!res.ok) {
            toast.error(data.error || 'Bekor qilishda xatolik');
          } else {
            toast.success(
              language === 'ru'
                ? 'Заказ успешно отменён'
                : language === 'uz'
                ? 'Buyurtma bekor qilindi'
                : 'Order cancelled successfully'
            );
            await fetchOrder();
          }
        } catch (e: any) {
          toast.error(e.message || 'Xatolik yuz berdi');
        } finally {
          setCancelling(false);
        }
      },
    });
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 animate-pulse space-y-4">
        <div className="h-8 bg-[#0E1811] rounded-2xl w-1/3" />
        <div className="h-64 bg-[#0E1811] rounded-3xl" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto" />
        <h2 className="text-xl font-bold text-white">{t.orderNotFound}</h2>
        <p className="text-xs text-stone-400">{error || t.orderNotFound}</p>
        <a href="/orders" className="btn-neon inline-block text-xs font-black px-5 py-2.5 rounded-xl shadow-lg">
          {t.orderBackToOrders}
        </a>
      </div>
    );
  }

  const cancelCheck = canCustomerCancelOrder(order.status, new Date(order.pickupStart));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <a
        href="/orders"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.orderBackToOrders}</span>
      </a>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-emerald-500/15">
        <div>
          <span className="text-xs font-black text-emerald-400 font-mono">BUYURTMA #{order.orderNumber}</span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            {order.status === 'COLLECTED'
              ? t.orderCollected
              : order.status === 'CANCELLED'
              ? t.orderCancelled
              : t.orderConfirmed}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E1811] hover:bg-[#15241b] border border-emerald-500/25 text-stone-300 hover:text-white text-xs font-bold transition-all shadow-xs"
            title="Chop etish"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>{language === 'ru' ? 'Печать' : language === 'uz' ? 'Chop etish' : 'Print'}</span>
          </button>
          <button
            onClick={() => {
              const text = `BarakaUP #${order.orderNumber}: ${order.business.businessName}. Kodi: ${order.pickupCode}`;
              window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${encodeURIComponent(text)}`, '_blank');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-950/40 hover:bg-blue-900/40 border border-blue-500/30 text-blue-300 text-xs font-bold transition-all shadow-xs"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Telegram</span>
          </button>
        </div>
      </div>

      {/* PROMINENT PICKUP CODE & QR PASS */}
      {order.status !== 'CANCELLED' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7">
            <PickupQRCode
              code={order.pickupCode}
              orderNumber={order.orderNumber}
              businessName={order.business.businessName}
              pinCode={order.pinCode}
              qrToken={order.qrToken}
            />
          </div>
          <div className="md:col-span-5 space-y-4">
            <PickupCountdown
              pickupStart={order.pickupStart}
              pickupEnd={order.pickupEnd}
            />
            <div className="p-4 rounded-3xl bg-[#0E1811] border border-emerald-500/25 space-y-2 text-xs">
              <div className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{t.safetyPoint4}</span>
              </div>
              <p className="text-stone-400 leading-relaxed text-[11px]">
                {t.orderShowAtPickup}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Status Progress Stepper */}
      {order.status !== 'CANCELLED' && (
        <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
          <h2 className="text-xs font-black text-emerald-400 uppercase tracking-wider">
            {t.orderStatusTitle}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {STATUS_STEPS.map((step, idx) => {
              const isCurrent = order.status === step;
              const isDone =
                STATUS_STEPS.indexOf(order.status) >= idx || order.status === 'COLLECTED';

              return (
                <div key={step} className="flex flex-col items-center text-center space-y-2">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all ${
                      isDone
                        ? 'bg-emerald-500 text-stone-950 shadow-[0_0_12px_rgba(34,197,94,0.4)]'
                        : isCurrent
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400'
                        : 'bg-black/40 text-stone-500 border border-white/5'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-bold ${
                      isDone || isCurrent ? 'text-white' : 'text-stone-500'
                    }`}
                  >
                    {step === 'CONFIRMED'
                      ? t.orderStepConfirmed
                      : step === 'READY_FOR_PICKUP'
                      ? t.orderStepReady
                      : t.orderStepCollected}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Pickup Location & Window */}
      <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Store className="w-5 h-5 text-emerald-400" />
            <span>{t.pickupLocationTitle}</span>
          </h2>
          <a
            href={`https://maps.google.com/?q=${encodeURIComponent(`${order.business.businessName}, ${order.business.address}, ${order.business.city}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 text-xs font-bold hover:bg-emerald-900/60 transition-colors"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{t.mapDirections}</span>
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>{order.business.businessName}</span>
            </div>
            <p className="text-stone-300">{order.business.address}</p>
            <p className="text-stone-400">{order.business.district}, {order.business.city}</p>
            <div className="pt-2 flex items-center gap-1.5 text-emerald-400 font-bold">
              <Phone className="w-3.5 h-3.5" />
              <span>{order.business.phone}</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-2">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>{t.cardPickupWindow}</span>
            </div>
            <div className="text-sm font-black text-emerald-400">
              {new Date(order.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
              {new Date(order.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            <p className="text-stone-400">
              {t.orderShowAtPickup}
            </p>
          </div>
        </div>
      </div>

      {/* Itemized Receipt */}
      <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
        <h2 className="text-sm font-black text-white pb-2 border-b border-emerald-500/15">
          {t.orderReceiptTitle}
        </h2>

        <div className="divide-y divide-emerald-500/15 text-xs">
          {order.orderItems.map((item) => (
            <div key={item.id} className="py-2.5 flex justify-between items-center">
              <div>
                <span className="font-bold text-white">{item.title}</span>
                <span className="text-stone-400 ml-2">× {item.quantity}</span>
              </div>
              <span className="font-black text-white">{formatUZS(item.totalPrice)}</span>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-emerald-500/15 space-y-1.5 text-xs text-stone-400">
          <div className="flex justify-between">
            <span>{t.cartOriginalValue}:</span>
            <span className="line-through">{formatUZS(order.totalOriginal)}</span>
          </div>
          <div className="flex justify-between font-bold text-emerald-400">
            <span>{t.cartSurplusSavings}:</span>
            <span>-{formatUZS(order.totalOriginal - order.totalDiscounted)}</span>
          </div>
          <div className="flex justify-between font-black text-white text-sm pt-2 border-t border-emerald-500/15">
            <span>{t.cartTotal} ({order.paymentMethod}):</span>
            <span className="text-emerald-400">{formatUZS(order.totalDiscounted)}</span>
          </div>
        </div>
      </div>

      {/* Customer Review Card (Post-pickup) */}
      {(order.status === 'COLLECTED' || order.status === 'COMPLETED') && (
        <div className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-xl space-y-4 bg-[#0E1811]">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-500/15">
            <h2 className="text-sm font-black text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>{language === 'ru' ? 'Отзыв и оценка заведения' : 'Taassurot va Baholash'}</span>
            </h2>
            <span className="text-[10px] text-stone-400 font-mono">
              {order.business.businessName}
            </span>
          </div>

          {order.review ? (
            <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/20 space-y-2">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-5 h-5 ${
                      star <= order.review!.rating
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-stone-600'
                    }`}
                  />
                ))}
                <span className="text-xs font-bold text-amber-400 ml-2">
                  {order.review.rating} / 5
                </span>
              </div>
              {order.review.comment && (
                <p className="text-xs text-stone-300 italic">&ldquo;{order.review.comment}&rdquo;</p>
              )}
              <p className="text-[10px] text-emerald-400 font-bold">
                ✓ {language === 'ru' ? 'Ваш отзыв принят' : 'Sharhingiz qabul qilingan'}
              </p>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <p className="text-xs text-stone-400">
                {language === 'ru'
                  ? 'Оцените качество полученных блюд и обслуживание в заведении:'
                  : 'Qutqarilgan taom sifati va muassasa xizmatini baholang:'}
              </p>

              {/* Star selector */}
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1 hover:scale-125 transition-transform"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= reviewRating
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-stone-600'
                      }`}
                    />
                  </button>
                ))}
                <span className="text-sm font-bold text-amber-400 ml-2 font-mono">
                  {reviewRating} / 5
                </span>
              </div>

              <textarea
                rows={3}
                placeholder={
                  language === 'ru'
                    ? 'Ваш отзыв (необязательно, например: свежая выпечка, приветливый персонал)...'
                    : 'Fikringiz (ixtiyoriy, masalan: taom yangi, xushmuomala xodimlar)...'
                }
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full px-4 py-3 bg-black/40 border border-emerald-500/20 rounded-2xl text-xs text-white placeholder-stone-500 focus:outline-hidden focus:border-emerald-400"
              />

              <button
                type="submit"
                disabled={submittingReview}
                className="btn-neon text-xs font-black px-6 py-2.5 rounded-xl shadow-lg disabled:opacity-50"
              >
                {submittingReview
                  ? language === 'ru' ? 'Отправка...' : 'Yuborilmoqda...'
                  : language === 'ru' ? 'Оставить отзыв' : 'Sharhni yuborish'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Cancellation Action */}
      {order.status !== 'CANCELLED' && order.status !== 'COLLECTED' && order.status !== 'COMPLETED' && (
        <div className="foodloop-card rounded-2xl p-4 border border-emerald-500/20 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs bg-[#0E1811]">
          <div>
            <p className="font-bold text-white">{t.orderCancelButton}?</p>
            <p className="text-stone-400">
              {cancelCheck.canCancel
                ? t.orderCannotCancel
                : cancelCheck.reason}
            </p>
          </div>

          {cancelCheck.canCancel && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl border border-red-500/40 text-red-400 hover:bg-red-950/40 font-bold whitespace-nowrap transition-colors"
            >
              {cancelling ? t.orderCancelling : t.orderCancelButton}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
