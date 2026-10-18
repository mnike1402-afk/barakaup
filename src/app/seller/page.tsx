'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  Store,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  PackageCheck,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { sound } from '@/lib/sound';

interface SellerAnalytics {
  businessName: string;
  totalRevenue: number;
  totalMealsRescued: number;
  activeListingsCount: number;
  pendingOrdersCount: number;
}

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();

  const [analytics, setAnalytics] = useState<SellerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick verify code desk state
  const [code, setCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{
    success: boolean;
    message: string;
    order?: any;
  } | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const res = await fetch('/api/seller/analytics');
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
      } catch {
        // Fallback default
      } finally {
        setLoading(false);
      }
    }

    if (user?.role === 'SELLER') {
      loadStats();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) return;

    setVerifying(true);
    setVerifyResult(null);

    try {
      const res = await fetch('/api/seller/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });

      const data = await res.json();

      if (res.ok) {
        sound.playSuccess();
        setVerifyResult({
          success: true,
          message:
            language === 'ru'
              ? `Заказ #${data.order.id.slice(0, 8)} успешно подтверждён и выдан!`
              : language === 'uz'
              ? `Buyurtma #${data.order.id.slice(0, 8)} muvaffaqiyatli topshirildi!`
              : `Order #${data.order.id.slice(0, 8)} verified and handed over!`,
          order: data.order,
        });
        setCode('');
      } else {
        sound.playPop();
        setVerifyResult({
          success: false,
          message: data.error || (language === 'ru' ? 'Неверный код получения' : "Noto'g'ri olib ketish kodi"),
        });
      }
    } catch {
      sound.playPop();
      setVerifyResult({
        success: false,
        message: language === 'ru' ? 'Ошибка связи с сервером' : "Server bilan bog'lanishda xatolik",
      });
    } finally {
      setVerifying(false);
    }
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-4 text-stone-900">
          <Store className="w-12 h-12 text-[#1E3A2F] mx-auto" />
          <h2 className="text-xl font-black text-stone-900">
            {language === 'ru' ? 'Требуется доступ продавца' : 'Sotuvchi Huquqi Talab Qilinadi'}
          </h2>
          <p className="text-xs text-stone-600">
            {language === 'ru' ? 'Этот портал предназначен для зарегистрированных заведений и пекарен.' : 'Ushbu portal faqat ro\'yxatdan o\'tgan hamkor oshxona va do\'konlar uchun mo\'ljallangan.'}
          </p>
          <a href="/login?redirect=/seller" className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md">
            {language === 'ru' ? 'Войти как продавец' : 'Sotuvchi sifatida kirish'}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-[#1E3A2F] uppercase tracking-wider bg-[#E8F0EB] px-2.5 py-0.5 rounded-md">
              {t.navSellerDashboard}
            </span>
            <span className="text-xs text-stone-500">• Andijon, O&apos;zbekiston</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
            {analytics?.businessName || user.businessName || 'Sotuvchi Paneli'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <a
            href="/seller/listings"
            className="btn-accent inline-flex items-center gap-1.5 text-xs font-black px-4 py-2.5 rounded-2xl shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>{t.sellerAddSurpriseDrop}</span>
          </a>
          <a
            href="/seller/orders"
            className="inline-flex items-center gap-1.5 bg-white hover:bg-stone-50 text-stone-800 border border-[#E8E3D9] text-xs font-bold px-4 py-2.5 rounded-2xl transition-all shadow-xs"
          >
            <PackageCheck className="w-4 h-4 text-[#1E3A2F]" />
            <span>{t.navOrders}</span>
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Revenue */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiRevenue}</span>
            <div className="p-2 rounded-xl bg-[#E8F0EB] text-[#1E3A2F]">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E3A2F]">
            {formatUZS(analytics?.totalRevenue || 0)}
          </div>
          <p className="text-[10px] text-stone-500">{t.sellerKpiRevenueSub}</p>
        </div>

        {/* Meals Saved */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiMeals}</span>
            <div className="p-2 rounded-xl bg-[#E8F0EB] text-[#1E3A2F]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#1E3A2F]">
            {analytics?.totalMealsRescued || 0} ta
          </div>
          <p className="text-[10px] text-stone-500">{t.sellerKpiMealsSub}</p>
        </div>

        {/* Pending Orders */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiPending}</span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#D97706]">
            {analytics?.pendingOrdersCount || 0}
          </div>
          <p className="text-[10px] text-stone-500">{t.sellerKpiPendingSub}</p>
        </div>

        {/* Active Drops */}
        <div className="foodloop-card card-warm rounded-3xl p-5 border border-[#E8E3D9] shadow-xs space-y-2 bg-white text-stone-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500">{t.sellerKpiActive}</span>
            <div className="p-2 rounded-xl bg-orange-50 text-[#C9452A]">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#C9452A]">
            {analytics?.activeListingsCount || 0}
          </div>
          <p className="text-[10px] text-stone-500">
            {analytics?.activeListingsCount || 0} {t.sellerKpiActiveSub}
          </p>
        </div>
      </div>

      {/* QUICK PICKUP VERIFICATION BANNER */}
      <div className="rounded-3xl bg-[#1E3A2F] border border-[#2A4E40] p-6 sm:p-8 text-white shadow-md space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F59E0B] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>{t.pickupVerifyTitle}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {t.sellerVerifyTitle}
            </h2>
            <p className="text-xs text-[#E8F0EB] max-w-lg">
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
              className="px-4 py-3 bg-white/10 border border-white/25 rounded-2xl font-mono text-base font-bold text-white placeholder-white/40 tracking-wider text-center focus:outline-hidden focus:border-[#F59E0B]"
            />
            <button
              type="submit"
              disabled={verifying}
              className="btn-accent text-xs font-black px-6 py-3 rounded-2xl shadow-md transition-all whitespace-nowrap flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {verifying ? <span>{t.sellerVerifying}</span> : <span>{t.sellerVerifyButton}</span>}
            </button>
          </form>
        </div>

        {verifyResult && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              verifyResult.success
                ? 'bg-[#E8F0EB] border-[#1E3A2F]/30 text-[#1E3A2F]'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {verifyResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-[#1E3A2F] shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            )}
            <span className="font-bold">{verifyResult.message}</span>
          </div>
        )}
      </div>

      {/* Navigation Quick Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Manage Orders */}
        <a
          href="/seller/orders"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F0EB] text-[#1E3A2F] flex items-center justify-center">
              <PackageCheck className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#1E3A2F] transition-colors">
              {t.sellerNavOrdersCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavOrdersCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#1E3A2F]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>

        {/* Manage Surplus Inventory */}
        <a
          href="/seller/listings"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#C9452A] flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#C9452A] transition-colors">
              {t.sellerNavListingsCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavListingsCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#C9452A]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>

        {/* Store Profile Settings */}
        <a
          href="/seller/profile"
          className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs hover:shadow-md transition-all group bg-white text-stone-900 flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-[#D97706] flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="font-extrabold text-lg text-stone-900 group-hover:text-[#D97706] transition-colors">
              {t.sellerNavProfileCardTitle}
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {t.sellerNavProfileCardDesc}
            </p>
          </div>
          <div className="pt-4 flex items-center gap-1.5 text-xs font-bold text-[#D97706]">
            <span>{language === 'ru' ? 'Перейти' : 'Ochish'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </a>
      </div>
    </div>
  );
}
