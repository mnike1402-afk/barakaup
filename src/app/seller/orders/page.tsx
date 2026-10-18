'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import PickupCountdown from '@/components/PickupCountdown';
import { formatUZS } from '@/lib/pricing';
import { logger } from '@/lib/logger';
import {
  PackageCheck,
  CheckCircle2,
  Clock,
  User,
  Phone,
  ShieldCheck,
  AlertCircle,
  ArrowLeft,
  QrCode,
} from 'lucide-react';

interface SellerOrder {
  id: string;
  orderNumber: string;
  status: string;
  pickupCode: string;
  pickupStart: string;
  pickupEnd: string;
  totalDiscounted: number;
  paymentMethod: string;
  collectedAt?: string;
  createdAt: string;
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string;
  };
  orderItems: {
    id: string;
    title: string;
    quantity: number;
    pricePerUnit: number;
    totalPrice: number;
  }[];
}

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  // Verify modal/bar state
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const fetchOrders = async () => {
    try {
      const url = filter === 'ALL' ? '/api/seller/orders' : `/api/seller/orders?status=${filter}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (e) {
      logger.error('Failed to fetch seller orders', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user, filter]);

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/seller/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Holatni yangilab bo‘lmadi');
      } else {
        toast.success(
          language === 'ru'
            ? 'Статус заказа обновлён'
            : language === 'uz'
            ? 'Buyurtma holati muvaffaqiyatli yangilandi'
            : 'Order status updated'
        );
        fetchOrders();
      }
    } catch (e: any) {
      toast.error(e.message || 'Xatolik yuz berdi');
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode) return;
    setVerifying(true);
    setMessage(null);

    try {
      const res = await fetch('/api/seller/orders/verify-pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickupCode: verifyCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ text: data.error || 'Noto‘g‘ri olib ketish kodi', error: true });
      } else {
        setMessage({ text: data.message, error: false });
        setVerifyCode('');
        fetchOrders();
      }
    } catch (e: any) {
      setMessage({ text: e.message || 'Tekshiruv amalga oshmadi', error: true });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSellerDashboard}</span>
      </a>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {t.sellerOrdersTitle}
        </h1>
        <p className="text-xs text-stone-400 mt-1">
          {t.sellerOrdersSubtitle}
        </p>
      </div>

      {/* Verify Pickup Code Desk */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0c2616] via-[#091A0F] to-[#060C08] border border-emerald-500/35 p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span>{t.pickupVerifyTitle}</span>
            </h2>
            <p className="text-xs text-stone-300">
              {t.sellerDeskSubtitle}
            </p>
          </div>

          <form onSubmit={handleVerifyCode} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="BUP-XXXX"
              value={verifyCode}
              onChange={(e) => setVerifyCode(e.target.value.toUpperCase())}
              className="px-4 py-2 bg-black/50 border border-emerald-500/40 rounded-xl font-mono text-sm font-bold text-white placeholder-emerald-400/50 uppercase tracking-widest text-center focus:outline-hidden focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={verifying}
              className="btn-neon text-xs font-black px-5 py-2 rounded-xl shadow-md whitespace-nowrap disabled:opacity-50"
            >
              {verifying ? t.sellerVerifying : t.sellerVerifyButton}
            </button>
          </form>
        </div>

        {message && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 font-medium ${
              message.error
                ? 'bg-red-950/80 text-red-200 border border-red-500/40'
                : 'bg-emerald-950/80 text-emerald-200 border border-emerald-500/40'
            }`}
          >
            {message.error ? <AlertCircle className="w-4 h-4 text-red-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-emerald-500/15 pb-2 text-xs font-bold overflow-x-auto">
        {[
          { key: 'ALL', label: t.sellerTabAll },
          { key: 'CONFIRMED', label: t.sellerTabConfirmed },
          { key: 'READY_FOR_PICKUP', label: t.sellerTabReady },
          { key: 'COLLECTED', label: t.sellerTabCollected },
          { key: 'CANCELLED', label: t.sellerTabCancelled },
        ].map((st) => (
          <button
            key={st.key}
            onClick={() => setFilter(st.key)}
            className={`px-3.5 py-1.5 rounded-xl transition-all whitespace-nowrap ${
              filter === st.key
                ? 'btn-neon shadow-md'
                : 'text-stone-400 hover:text-white bg-[#0E1811] border border-emerald-500/20'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-[#0E1811] rounded-3xl animate-pulse border border-emerald-500/20" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 foodloop-card rounded-3xl border border-emerald-500/20 space-y-2 bg-[#0E1811]">
          <PackageCheck className="w-10 h-10 text-stone-500 mx-auto" />
          <p className="font-bold text-sm text-white">{t.sellerNoOrdersFound}</p>
          <p className="text-xs text-stone-400">{t.sellerNoOrdersFoundDesc}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="foodloop-card rounded-3xl p-5 sm:p-6 border border-emerald-500/20 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#0E1811]"
            >
              {/* Left Order Info */}
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-black text-emerald-400">
                    #{order.orderNumber}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      order.status === 'COLLECTED'
                        ? 'bg-stone-800 text-stone-300'
                        : order.status === 'READY_FOR_PICKUP'
                        ? 'bg-emerald-500 text-stone-950 shadow-xs'
                        : order.status === 'CANCELLED'
                        ? 'bg-red-950 text-red-400'
                        : 'bg-amber-400 text-stone-950'
                    }`}
                  >
                    {order.status === 'READY_FOR_PICKUP'
                      ? t.orderStepReady
                      : order.status === 'CONFIRMED'
                      ? t.orderStepConfirmed
                      : order.status === 'COLLECTED'
                      ? t.orderStepCollected
                      : order.status === 'CANCELLED'
                      ? t.orderCancelled
                      : order.status}
                  </span>
                  <span className="text-[11px] text-stone-400">
                    {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <PickupCountdown pickupStart={order.pickupStart} pickupEnd={order.pickupEnd} compact />
                </div>

                {/* Items */}
                <div className="text-xs font-bold text-white">
                  {order.orderItems.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                </div>

                {/* Customer Details */}
                <div className="flex items-center gap-4 text-xs text-stone-400">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-emerald-400" />
                    {order.customer.name}
                  </span>
                  {order.customer.phone && (
                    <span className="flex items-center gap-1 font-mono text-stone-300">
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      {order.customer.phone}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Action & Pickup Code */}
              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-emerald-500/15 pt-3 md:pt-0">
                <div className="text-right">
                  <div className="text-base font-black text-emerald-400">
                    {formatUZS(order.totalDiscounted)}
                  </div>
                  <div className="text-[11px] font-mono text-stone-400">
                    {t.pickupCodeTitle}: <span className="font-bold text-white">{order.pickupCode}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  {order.status === 'CONFIRMED' && (
                    <button
                      onClick={() => updateStatus(order.id, 'READY_FOR_PICKUP')}
                      className="btn-neon text-xs font-black px-3.5 py-2 rounded-xl shadow-md"
                    >
                      {t.sellerMarkReadyBtn}
                    </button>
                  )}

                  {order.status === 'READY_FOR_PICKUP' && (
                    <button
                      onClick={() => {
                        setVerifyCode(order.pickupCode);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn-neon text-xs font-black px-3.5 py-2 rounded-xl shadow-md"
                    >
                      {t.sellerVerifyPickupCodeBtn}
                    </button>
                  )}

                  {order.status === 'COLLECTED' && (
                    <span className="text-xs font-black text-emerald-400 flex items-center gap-1 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>{t.orderStepCollected}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
