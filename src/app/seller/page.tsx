'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatUZS } from '@/lib/pricing';
import { logger } from '@/lib/logger';
import {
  Store,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Clock,
  ShieldCheck,
  Plus,
  PackageCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface SellerAnalytics {
  businessName: string;
  totalRevenue: number;
  mealsRescued: number;
  ordersSummary: {
    total: number;
    collected: number;
    pending: number;
    ready: number;
    cancelled: number;
  };
  inventorySummary: {
    activeListings: number;
    totalStock: number;
  };
}

export default function SellerDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { t } = useLanguage();
  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick pickup verification form
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ success: boolean; message: string } | null>(null);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/seller/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (e) {
      logger.error('Failed to load seller analytics', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && user) {
      fetchAnalytics();
    }
  }, [authLoading, user]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;
    setVerifying(true);
    setVerifyResult(null);

    try {
      const res = await fetch('/api/seller/orders/verify-pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickupCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyResult({ success: false, message: data.error || 'Tekshirishda xatolik' });
      } else {
        setVerifyResult({ success: true, message: data.message });
        setCode('');
        fetchAnalytics();
      }
    } catch (err: any) {
      setVerifyResult({ success: false, message: err.message || 'Xatolik yuz berdi' });
    } finally {
      setVerifying(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12 animate-pulse space-y-6">
        <div className="h-8 bg-[#0E1811] rounded-2xl w-1/4" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#0E1811] rounded-3xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <Store className="w-12 h-12 text-emerald-400 mx-auto" />
        <h2 className="text-xl font-black text-white">Sotuvchi Huquqi Talab Qilinadi</h2>
        <p className="text-xs text-stone-400">
          Ushbu portal faqat ro&apos;yxatdan o&apos;tgan hamkor oshxona va do&apos;konlar uchun mo&apos;ljallangan.
        </p>
        <a href="/login?redirect=/seller" className="btn-neon inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-lg">
          Sotuvchi sifatida kirish
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-500/15">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-emerald-400 uppercase tracking-wider bg-emerald-950/80 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
              {t.navSellerDashboard}
            </span>
            <span className="text-xs text-stone-400">• Toshkent, O&apos;zbekiston</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
            {analytics?.businessName || user.businessName || 'Sotuvchi Paneli'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/seller/listings"
            className="btn-neon inline-flex items-center gap-1.5 text-xs font-black px-4 py-2.5 rounded-2xl shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>{t.sellerAddSurpriseDrop}</span>
          </a>
          <a
            href="/seller/orders"
            className="inline-flex items-center gap-1.5 bg-[#0E1811] hover:bg-[#14241a] text-stone-200 border border-emerald-500/25 text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs"
          >
            <PackageCheck className="w-4 h-4 text-emerald-400" />
            <span>{t.navOrders}</span>
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue */}
        <div className="foodloop-card rounded-3xl p-5 border border-emerald-500/25 shadow-xl space-y-2 bg-[#0E1811]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400">{t.sellerKpiRevenue}</span>
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-400">
            {formatUZS(analytics?.totalRevenue || 0)}
          </div>
          <p className="text-[10px] text-stone-400">{t.sellerKpiRevenueSub}</p>
        </div>

        {/* Meals Saved */}
        <div className="foodloop-card rounded-3xl p-5 border border-emerald-500/25 shadow-xl space-y-2 bg-[#0E1811]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400">{t.sellerKpiMeals}</span>
            <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">
            {analytics?.mealsRescued || 0} {t.cardPortions}
          </div>
          <p className="text-[10px] text-stone-400">{t.sellerKpiMealsSub}</p>
        </div>

        {/* Ready for Pickup */}
        <div className="foodloop-card rounded-3xl p-5 border border-emerald-500/25 shadow-xl space-y-2 bg-[#0E1811]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400">{t.sellerKpiPending}</span>
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-400">
            {analytics?.ordersSummary.ready || 0}
          </div>
          <p className="text-[10px] text-stone-400">{t.sellerKpiPendingSub}</p>
        </div>

        {/* Active Inventory */}
        <div className="foodloop-card rounded-3xl p-5 border border-emerald-500/25 shadow-xl space-y-2 bg-[#0E1811]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-400">{t.sellerKpiActive}</span>
            <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white">
            {analytics?.inventorySummary.activeListings || 0}
          </div>
          <p className="text-[10px] text-stone-400">
            {analytics?.inventorySummary.totalStock || 0} {t.sellerKpiActiveSub}
          </p>
        </div>
      </div>

      {/* QUICK PICKUP VERIFICATION BANNER */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0c2616] via-[#091A0F] to-[#060C08] border border-emerald-500/35 p-6 sm:p-8 text-white shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.pickupVerifyTitle}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              {t.sellerVerifyTitle}
            </h2>
            <p className="text-xs text-stone-300 max-w-lg">
              {t.sellerQuickDeskSubtitle}
            </p>
          </div>

          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
            <input
              type="text"
              required
              placeholder="BUP-XXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              className="px-4 py-3 bg-black/60 border border-emerald-500/40 rounded-2xl font-mono text-base font-bold text-white placeholder-stone-500 tracking-wider text-center focus:outline-hidden focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={verifying}
              className="btn-neon text-xs font-black px-6 py-3 rounded-2xl shadow-lg transition-all whitespace-nowrap flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {verifying ? <span>{t.sellerVerifying}</span> : <span>{t.sellerVerifyButton}</span>}
            </button>
          </form>
        </div>

        {verifyResult && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              verifyResult.success
                ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                : 'bg-red-950/80 border-red-500/50 text-red-200'
            }`}
          >
            {verifyResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            )}
            <span>{verifyResult.message}</span>
          </div>
        )}
      </div>

      {/* Navigation Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <a
          href="/seller/orders"
          className="foodloop-card rounded-3xl p-6 border border-emerald-500/20 shadow-xl group bg-[#0E1811]"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <PackageCheck className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-white text-base mb-1">{t.sellerNavOrdersCardTitle}</h3>
          <p className="text-xs text-stone-400">
            {t.sellerNavOrdersCardDesc}
          </p>
        </a>

        <a
          href="/seller/listings"
          className="foodloop-card rounded-3xl p-6 border border-emerald-500/20 shadow-xl group bg-[#0E1811]"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Store className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-white text-base mb-1">{t.sellerNavListingsCardTitle}</h3>
          <p className="text-xs text-stone-400">
            {t.sellerNavListingsCardDesc}
          </p>
        </a>

        <a
          href="/seller/profile"
          className="foodloop-card rounded-3xl p-6 border border-emerald-500/20 shadow-xl group bg-[#0E1811]"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-5 h-5" />
          </div>
          <h3 className="font-extrabold text-white text-base mb-1">{t.sellerNavProfileCardTitle}</h3>
          <p className="text-xs text-stone-400">
            {t.sellerNavProfileCardDesc}
          </p>
        </a>
      </div>
    </div>
  );
}
