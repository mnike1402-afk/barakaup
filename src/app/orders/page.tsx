'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatUZS } from '@/lib/pricing';
import { logger } from '@/lib/logger';
import {
  ShoppingBag,
  Clock,
  MapPin,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
} from 'lucide-react';

interface OrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  pickupCode: string;
  pickupStart: string;
  pickupEnd: string;
  totalDiscounted: number;
  totalOriginal: number;
  createdAt: string;
  business: {
    businessName: string;
    city: string;
    district: string;
    address: string;
  };
  orderItems: {
    id: string;
    title: string;
    quantity: number;
  }[];
}

export default function OrdersHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'active' | 'completed'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrders() {
      if (!user) return;
      try {
        const res = await fetch('/api/orders');
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders || []);
        }
      } catch (err) {
        logger.error('Failed to fetch user orders', err);
      } finally {
        setLoading(false);
      }
    }

    if (!authLoading) {
      if (user) {
        fetchOrders();
      } else {
        setLoading(false);
      }
    }
  }, [user, authLoading]);

  const copyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 animate-pulse space-y-4">
        <div className="h-8 bg-[#0E1811] rounded-2xl w-1/4" />
        <div className="h-32 bg-[#0E1811] rounded-3xl" />
        <div className="h-32 bg-[#0E1811] rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-16 h-16 rounded-3xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-white">{t.orderLoginPrompt}</h2>
        <p className="text-xs text-stone-400">{t.orderLoginDesc}</p>
        <a
          href="/login?redirect=/orders"
          className="btn-neon inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-lg"
        >
          {t.navSignIn}
        </a>
      </div>
    );
  }

  const activeOrders = orders.filter(
    (o) => o.status === 'CONFIRMED' || o.status === 'READY_FOR_PICKUP' || o.status === 'PENDING'
  );
  const completedOrders = orders.filter(
    (o) => o.status === 'COLLECTED' || o.status === 'CANCELLED' || o.status === 'EXPIRED'
  );

  const displayedOrders =
    tab === 'all'
      ? orders
      : tab === 'active'
      ? activeOrders
      : completedOrders;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {t.ordersTitle}
        </h1>
        <p className="text-xs text-stone-400 mt-1">
          {t.ordersSubtitle}
        </p>
      </div>

      {/* Tabs matching reference screen (Barchasi, Faol, Tugallangan) */}
      <div className="flex items-center gap-2 p-1.5 bg-[#0E1811] rounded-2xl border border-emerald-500/20 w-fit">
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'all'
              ? 'btn-neon shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          {t.ordersTabAll} ({orders.length})
        </button>
        <button
          onClick={() => setTab('active')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'active'
              ? 'btn-neon shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          {t.ordersTabActive} ({activeOrders.length})
        </button>
        <button
          onClick={() => setTab('completed')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'completed'
              ? 'btn-neon shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          {t.ordersTabCompleted} ({completedOrders.length})
        </button>
      </div>

      {displayedOrders.length === 0 ? (
        <div className="foodloop-card rounded-3xl p-12 text-center border border-emerald-500/20 space-y-4 bg-[#0E1811]">
          <ShoppingBag className="w-12 h-12 text-stone-500 mx-auto" />
          <h3 className="font-bold text-white text-base">{t.orderNoOrders}</h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            {t.sloganSubtext}
          </p>
          <a
            href="/marketplace"
            className="btn-neon inline-block text-xs font-black px-5 py-2.5 rounded-xl shadow-lg"
          >
            {t.navDeals}
          </a>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedOrders.map((order) => {
            const isActive =
              order.status === 'CONFIRMED' ||
              order.status === 'READY_FOR_PICKUP' ||
              order.status === 'PENDING';

            return (
              <div
                key={order.id}
                className={`foodloop-card rounded-3xl p-5 sm:p-6 border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0E1811] ${
                  isActive
                    ? 'border-emerald-500/50 shadow-[0_0_20px_rgba(34,197,94,0.15)]'
                    : 'border-emerald-500/20'
                }`}
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-emerald-400">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                        order.status === 'READY_FOR_PICKUP'
                          ? 'bg-emerald-500 text-stone-950 shadow-xs'
                          : order.status === 'CONFIRMED'
                          ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                          : order.status === 'COLLECTED'
                          ? 'bg-stone-800 text-stone-300'
                          : 'bg-red-950 text-red-400'
                      }`}
                    >
                      {order.status === 'READY_FOR_PICKUP'
                        ? t.orderStepReady
                        : order.status === 'CONFIRMED'
                        ? t.orderStepConfirmed
                        : order.status === 'COLLECTED'
                        ? t.orderStepCollected
                        : order.status}
                    </span>
                  </div>

                  <h3 className="text-base font-extrabold text-white">
                    {order.business.businessName}
                  </h3>

                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{order.business.address}, {order.business.district}</span>
                  </div>

                  <div className="text-xs text-stone-300">
                    {order.orderItems.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-stone-400 pt-1">
                    <Clock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {t.cardToday}: {new Date(order.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(order.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Pickup Code Display */}
                <div className="sm:text-right space-y-2 w-full sm:w-auto shrink-0">
                  <div className="bg-black/50 border border-emerald-500/30 rounded-2xl p-3 inline-block sm:block text-center shadow-lg">
                    <span className="text-[9px] font-bold text-emerald-400 uppercase block tracking-wider">
                      {t.pickupCodeTitle}
                    </span>
                    <div className="flex items-center justify-center gap-2 mt-1">
                      <span className="text-xl font-black font-mono tracking-widest text-white">
                        {order.pickupCode}
                      </span>
                      <button
                        onClick={() => copyCode(order.pickupCode, order.id)}
                        className="p-1 text-stone-400 hover:text-emerald-400 transition-colors"
                        title={t.orderCopyCode}
                      >
                        {copiedId === order.id ? (
                          <Check className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-1">
                    <span className="text-sm font-black text-emerald-400">
                      {formatUZS(order.totalDiscounted)}
                    </span>
                    <a
                      href={`/orders/${order.id}`}
                      className="btn-neon text-xs font-black px-4 py-2 rounded-xl inline-flex items-center gap-1 shadow-md"
                    >
                      <span>{t.orderDetailsBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
