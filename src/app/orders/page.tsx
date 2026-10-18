'use client';

import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  QrCode,
  ArrowRight,
  Sparkles,
  ChevronRight,
  Store,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import PickupCountdown from '@/components/PickupCountdown';

interface OrderSummary {
  id: string;
  orderNumber: string;
  pickupCode: string;
  pickupStart: string;
  pickupEnd: string;
  status: string;
  totalDiscounted: number;
  totalOriginal: number;
  createdAt: string;
  business: {
    id: string;
    businessName: string;
    address: string;
    phone: string;
  };
  orderItems: {
    id: string;
    title: string;
    quantity: number;
    discountedPrice: number;
  }[];
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'all' | 'active' | 'completed'>('active');

  useEffect(() => {
    async function loadOrders() {
      try {
        const res = await fetch('/api/orders');
        if (res.ok) {
          const data = await res.json();
          setOrders(data.orders || []);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    if (user) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [user]);

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-4 text-stone-900">
          <div className="w-16 h-16 rounded-3xl bg-[#E8F0EB] text-[#1E3A2F] flex items-center justify-center mx-auto shadow-xs">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-stone-900">{t.orderLoginPrompt}</h2>
          <p className="text-xs text-stone-600">{t.orderLoginDesc}</p>
          <a
            href="/login?redirect=/orders"
            className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md"
          >
            {t.navSignIn}
          </a>
        </div>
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
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-stone-900">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          {t.ordersTitle}
        </h1>
        <p className="text-xs text-stone-600 mt-1">
          {t.ordersSubtitle}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-stone-200 shadow-xs w-fit">
        <button
          onClick={() => setTab('all')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'all'
              ? 'btn-accent shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          {t.ordersTabAll} ({orders.length})
        </button>
        <button
          onClick={() => setTab('active')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'active'
              ? 'btn-accent shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          {t.ordersTabActive} ({activeOrders.length})
        </button>
        <button
          onClick={() => setTab('completed')}
          className={`px-4 py-1.5 rounded-xl text-xs font-black transition-all ${
            tab === 'completed'
              ? 'btn-accent shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          {t.ordersTabCompleted} ({completedOrders.length})
        </button>
      </div>

      {displayedOrders.length === 0 ? (
        <div className="foodloop-card card-warm rounded-3xl p-12 text-center border border-[#E8E3D9] space-y-4 bg-white text-stone-900">
          <ShoppingBag className="w-12 h-12 text-stone-400 mx-auto" />
          <h3 className="font-bold text-stone-900 text-base">{t.orderNoOrders}</h3>
          <p className="text-xs text-stone-600 max-w-sm mx-auto">
            {t.sloganSubtext}
          </p>
          <a
            href="/marketplace"
            className="btn-accent inline-block text-xs font-black px-5 py-2.5 rounded-xl shadow-md"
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
                className={`foodloop-card card-warm rounded-3xl p-5 sm:p-6 border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white text-stone-900 shadow-xs hover:shadow-md ${
                  isActive
                    ? 'border-[#1E3A2F]/40'
                    : 'border-[#E8E3D9]'
                }`}
              >
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-[#1E3A2F]">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                        order.status === 'COLLECTED'
                          ? 'bg-stone-100 text-stone-700'
                          : order.status === 'READY_FOR_PICKUP'
                          ? 'bg-[#E8F0EB] text-[#1E3A2F]'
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
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-stone-900 text-sm">
                    {order.business.businessName}
                  </h3>

                  <p className="text-xs text-stone-600 line-clamp-1">
                    {order.orderItems.map((i) => `${i.title} (×${i.quantity})`).join(', ')}
                  </p>

                  <div className="flex items-center gap-3 text-xs text-stone-500 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#1E3A2F]" />
                      <span>
                        {new Date(order.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(order.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </span>
                    {isActive && <PickupCountdown pickupStart={order.pickupStart} pickupEnd={order.pickupEnd} compact />}
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 border-stone-100 pt-3 sm:pt-0">
                  <div className="text-right">
                    <div className="text-base font-black text-[#1E3A2F]">
                      {formatUZS(order.totalDiscounted)}
                    </div>
                    {isActive && (
                      <div className="text-[11px] font-mono text-stone-600">
                        {t.pickupCodeTitle}: <strong className="text-stone-900">{order.pickupCode}</strong>
                      </div>
                    )}
                  </div>

                  <a
                    href={`/orders/${order.id}`}
                    className="btn-accent text-xs font-black px-4 py-2 rounded-xl inline-flex items-center gap-1 shadow-xs"
                  >
                    <span>{t.orderDetailsBtn}</span>
                    <ChevronRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
