'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  User,
  Phone,
  AlertCircle,
  ArrowLeft,
  PackageCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';

interface OrderItem {
  id: string;
  orderNumber: string;
  pickupCode: string;
  pickupStart: string;
  pickupEnd: string;
  status: string;
  totalDiscounted: number;
  createdAt: string;
  customer: {
    name: string;
    phone: string | null;
  };
  orderItems: {
    id: string;
    title: string;
    quantity: number;
    discountedPrice: number;
  }[];
}

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  // Verify PIN/Code Desk
  const [verifyCode, setVerifyCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const url = filter === 'ALL' ? '/api/seller/orders' : `/api/seller/orders?status=${filter}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (user?.role === 'SELLER') {
      fetchOrders();
    }
  }, [user, fetchOrders]);

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyCode) return;

    setVerifying(true);
    setMessage(null);

    try {
      const res = await fetch('/api/seller/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: verifyCode.trim().toUpperCase() }),
      });

      const data = await res.json();

      if (res.ok) {
        sound.playSuccess();
        setMessage({
          text:
            language === 'ru'
              ? `Заказ #${data.order.id.slice(0, 8)} подтвержден и выдан!`
              : language === 'uz'
              ? `Buyurtma #${data.order.id.slice(0, 8)} topshirildi!`
              : 'Order verified successfully!',
        });
        setVerifyCode('');
        fetchOrders();
      } else {
        sound.playPop();
        setMessage({ text: data.error || 'Verification failed', error: true });
      }
    } catch {
      sound.playPop();
      setMessage({ text: 'Error connecting to server', error: true });
    } finally {
      setVerifying(false);
    }
  };

  const updateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/seller/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        sound.playSuccess();
        fetchOrders();
      }
    } catch {
      // ignore
    }
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-black text-stone-900">Sotuvchi Huquqi Talab Qilinadi</h2>
        <a href="/login?redirect=/seller/orders" className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md">
          Kirish
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-stone-900">
      {/* Back button */}
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#1E3A2F] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSellerDashboard}</span>
      </a>

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          {t.sellerOrdersTitle}
        </h1>
        <p className="text-xs text-stone-600 mt-1">
          {t.sellerOrdersSubtitle}
        </p>
      </div>

      {/* Verify Pickup Code Desk */}
      <div className="rounded-3xl bg-[#1E3A2F] border border-[#2A4E40] p-6 shadow-md space-y-4 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#F59E0B]" />
              <span>{t.pickupVerifyTitle}</span>
            </h2>
            <p className="text-xs text-[#E8F0EB]">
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
              className="px-4 py-2 bg-white/10 border border-white/25 rounded-xl font-mono text-sm font-bold text-white placeholder-white/40 uppercase tracking-widest text-center focus:outline-hidden focus:border-[#F59E0B]"
            />
            <button
              type="submit"
              disabled={verifying}
              className="btn-accent text-xs font-black px-5 py-2 rounded-xl shadow-md whitespace-nowrap disabled:opacity-50"
            >
              {verifying ? t.sellerVerifying : t.sellerVerifyButton}
            </button>
          </form>
        </div>

        {message && (
          <div
            className={`p-3 rounded-2xl text-xs flex items-center gap-2 font-medium ${
              message.error
                ? 'bg-red-50 text-red-800 border border-red-200'
                : 'bg-[#E8F0EB] text-[#1E3A2F] border border-[#1E3A2F]/20'
            }`}
          >
            {message.error ? <AlertCircle className="w-4 h-4 text-red-600" /> : <CheckCircle2 className="w-4 h-4 text-[#1E3A2F]" />}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 pb-2 text-xs font-bold overflow-x-auto">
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
                ? 'btn-accent shadow-sm'
                : 'text-stone-700 hover:text-stone-900 bg-white border border-stone-200'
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
            <div key={i} className="h-24 skeleton-pulse rounded-3xl border border-[#E8E3D9]" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 foodloop-card card-warm rounded-3xl border border-[#E8E3D9] space-y-2 bg-white text-stone-900">
          <PackageCheck className="w-10 h-10 text-stone-400 mx-auto" />
          <p className="font-bold text-sm text-stone-800">{t.sellerNoOrdersFound}</p>
          <p className="text-xs text-stone-500">{t.sellerNoOrdersFoundDesc}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="foodloop-card card-warm rounded-3xl p-5 sm:p-6 border border-[#E8E3D9] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white text-stone-900"
            >
              {/* Left Order Info */}
              <div className="space-y-2 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-black text-[#1E3A2F]">
                    #{order.orderNumber}
                  </span>
                  <span
                    className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                      order.status === 'COLLECTED'
                        ? 'bg-stone-100 text-stone-700'
                        : order.status === 'READY_FOR_PICKUP'
                        ? 'bg-[#E8F0EB] text-[#1E3A2F] border border-[#1E3A2F]/20'
                        : order.status === 'CANCELLED'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-100 text-amber-900'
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
                  <span className="text-[11px] text-stone-500">
                    {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <PickupCountdown pickupStart={order.pickupStart} pickupEnd={order.pickupEnd} compact />
                </div>

                {/* Items */}
                <div className="text-xs font-bold text-stone-900">
                  {order.orderItems.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                </div>

                {/* Customer Details */}
                <div className="flex items-center gap-4 text-xs text-stone-600">
                  <span className="flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-[#1E3A2F]" />
                    {order.customer.name}
                  </span>
                  {order.customer.phone && (
                    <span className="flex items-center gap-1 font-mono text-stone-700">
                      <Phone className="w-3.5 h-3.5 text-[#1E3A2F]" />
                      {order.customer.phone}
                    </span>
                  )}
                </div>
              </div>

              {/* Right Action & Pickup Code */}
              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-stone-100 pt-3 md:pt-0">
                <div className="text-right">
                  <div className="text-base font-black text-[#1E3A2F]">
                    {formatUZS(order.totalDiscounted)}
                  </div>
                  <div className="text-[11px] font-mono text-stone-500">
                    {t.pickupCodeTitle}: <span className="font-bold text-stone-900">{order.pickupCode}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  {order.status === 'CONFIRMED' && (
                    <button
                      onClick={() => updateStatus(order.id, 'READY_FOR_PICKUP')}
                      className="btn-accent text-xs font-black px-3.5 py-2 rounded-xl shadow-sm"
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
                      className="btn-accent text-xs font-black px-3.5 py-2 rounded-xl shadow-sm"
                    >
                      {t.sellerVerifyPickupCodeBtn}
                    </button>
                  )}

                  {order.status === 'COLLECTED' && (
                    <span className="text-xs font-black text-[#1E3A2F] flex items-center gap-1 bg-[#E8F0EB] px-3 py-1.5 rounded-xl">
                      <CheckCircle2 className="w-4 h-4 text-[#1E3A2F]" />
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
