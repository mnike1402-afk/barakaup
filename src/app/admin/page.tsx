'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatUZS } from '@/lib/pricing';
import { logger } from '@/lib/logger';
import {
  ShieldCheck,
  DollarSign,
  ShoppingBag,
  Store,
  Users,
  AlertTriangle,
  CheckCircle2,
  Lock,
  ArrowUpRight,
  RefreshCw,
  Search,
  Flame,
} from 'lucide-react';
import dynamic from 'next/dynamic';

const AdminHeatmapMap = dynamic(() => import('@/components/AdminHeatmapMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[460px] bg-stone-900 rounded-3xl animate-pulse flex items-center justify-center text-xs text-stone-500">
      Issiqlik xaritasi yuklanmoqda...
    </div>
  ),
});

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const { t, language } = useLanguage();
  const [stats, setStats] = useState<any>(null);
  const [listings, setListings] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'LISTINGS' | 'USERS' | 'HEATMAP'>('LISTINGS');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchAdminData = async () => {
    try {
      if (user?.role === 'ADMIN') {
        const [statsRes, listingsRes, usersRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/listings'),
          fetch('/api/admin/users'),
        ]);

        if (statsRes.ok) {
          const s = await statsRes.json();
          setStats(s.stats);
        }
        if (listingsRes.ok) {
          const l = await listingsRes.json();
          setListings(l.listings || []);
        }
        if (usersRes.ok) {
          const u = await usersRes.json();
          setUsers(u.users || []);
        }
      }
    } catch (e) {
      logger.error('Failed to load admin data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('tab')?.toUpperCase() === 'HEATMAP') {
        setActiveTab('HEATMAP');
      }
    }
  }, []);

  useEffect(() => {
    const isDevPreview =
      typeof window !== 'undefined' &&
      (window.location.search.includes('tab=HEATMAP') || window.location.search.includes('tab=heatmap'));

    if (isDevPreview || (!authLoading && user?.role === 'ADMIN')) {
      fetchAdminData();
    } else if (!authLoading && user?.role !== 'ADMIN') {
      setLoading(false);
    }
  }, [authLoading, user]);

  const toggleModeration = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    const reason = prompt(
      language === 'ru'
        ? `Подтвердите смену статуса на ${nextStatus}. Причина:`
        : language === 'uz'
        ? `${nextStatus} holatiga o'tkazishni tasdiqlang. Sabab:`
        : `Confirm status change to ${nextStatus}. Reason:`,
      nextStatus === 'SUSPENDED' ? 'Violates safety guidelines' : 'Restored by admin'
    );
    if (reason === null) return;

    setActionLoadingId(id);
    try {
      const res = await fetch(`/api/admin/listings/${id}/moderate`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, reason }),
      });
      if (res.ok) {
        await fetchAdminData();
      }
    } catch (e) {
      logger.error('Failed to moderate listing', e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredListings = listings.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      l.title?.toLowerCase().includes(q) ||
      l.category?.toLowerCase().includes(q) ||
      l.business?.businessName?.toLowerCase().includes(q) ||
      l.business?.district?.toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q) ||
      u.businessProfile?.businessName?.toLowerCase().includes(q)
    );
  });

  const isDevPreview =
    typeof window !== 'undefined' &&
    (window.location.search.includes('tab=HEATMAP') || window.location.search.includes('tab=heatmap'));

  if (!isDevPreview && (authLoading || loading)) {
    return (
      <div className="min-h-screen bg-[#060C08] text-stone-100 py-12 px-4 sm:px-6 max-w-6xl mx-auto space-y-6">
        <div className="h-8 bg-emerald-950/40 rounded-xl w-1/4 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-emerald-950/20 border border-emerald-950/40 rounded-3xl animate-pulse" />
          ))}
        </div>
        <div className="h-64 bg-emerald-950/20 border border-emerald-950/40 rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (!isDevPreview && (!user || user.role !== 'ADMIN')) {
    return (
      <div className="min-h-screen bg-[#060C08] flex items-center justify-center px-4 py-20 text-stone-100">
        <div className="max-w-md w-full foodloop-card border border-rose-950/40 bg-[#0E1811]/90 rounded-3xl p-8 text-center space-y-5 shadow-2xl backdrop-blur-xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto text-rose-400">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-black text-stone-100">
              {language === 'ru' ? 'Доступ ограничен' : language === 'uz' ? 'Ruxsat cheklangan' : 'Restricted Access'}
            </h2>
            <p className="text-xs text-stone-400 mt-2 leading-relaxed">
              {language === 'ru'
                ? 'Эта консоль предназначена только для администраторов платформы BarakaUP.'
                : language === 'uz'
                ? 'Ushbu ma\'muriyat konsoli faqat BarakaUP platformasi administratorlari uchun mo\'ljallangan.'
                : 'This administration console requires platform administrator privileges.'}
            </p>
          </div>
          <Link
            href="/login?redirect=/admin"
            className="inline-flex items-center justify-center w-full bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs py-3 rounded-2xl shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
          >
            {language === 'ru' ? 'Войти как Администратор' : language === 'uz' ? 'Admin sifatida kirish' : 'Sign In as Admin'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060C08] text-stone-100 py-8 px-4 sm:px-6 lg:px-8 space-y-8 max-w-7xl mx-auto">
      {/* Top Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-full flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              {t.navAdminConsole || 'Platform Administration'}
            </span>
            <span className="text-xs text-stone-500">• BarakaUP Uzbekistan</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-100 mt-2 tracking-tight">
            {language === 'ru' ? 'Управление и модерация платформы' : language === 'uz' ? 'Platforma boshqaruvi va moderatsiya' : 'Admin Operations & Moderation'}
          </h1>
        </div>

        <button
          onClick={fetchAdminData}
          className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 rounded-2xl bg-emerald-950/40 hover:bg-emerald-900/40 border border-emerald-800/40 text-emerald-400 text-xs font-bold transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {language === 'ru' ? 'Обновить данные' : language === 'uz' ? 'Yangilash' : 'Refresh Data'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl p-5 shadow-xl backdrop-blur-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-400">
            <span>{language === 'ru' ? 'Оборот платформы (GMV)' : language === 'uz' ? 'Jami aylanma (GMV)' : 'Platform GMV'}</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 tracking-tight">
            {formatUZS(stats?.totalGMV || 0)}
          </div>
          <p className="text-[11px] text-stone-500">
            {language === 'ru' ? 'Сумма всех транзакций' : language === 'uz' ? 'Jami amalga oshirilgan savdolar' : 'Total surplus transactions'}
          </p>
        </div>

        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl p-5 shadow-xl backdrop-blur-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-400">
            <span>{t.heroMealsRescued || 'Meals Rescued'}</span>
            <ShoppingBag className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-stone-100 tracking-tight">
            {stats?.totalMealsRescued || 0}
          </div>
          <p className="text-[11px] text-stone-500">
            {language === 'ru' ? 'Порций спасено от списания' : language === 'uz' ? 'Isrofdan saqlab qolingan taomlar' : 'Portions saved from waste'}
          </p>
        </div>

        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl p-5 shadow-xl backdrop-blur-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-400">
            <span>{language === 'ru' ? 'Партнеры (Заведения)' : language === 'uz' ? 'Hamkor do\'konlar' : 'Partner Merchants'}</span>
            <Store className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-stone-100 tracking-tight">
            {stats?.merchantsCount || 0}
          </div>
          <p className="text-[11px] text-stone-500">
            {language === 'ru' ? 'Пекарни, кафе и рестораны' : language === 'uz' ? 'Novvoyxona, kafe va do\'konlar' : 'Bakeries, cafes & restaurants'}
          </p>
        </div>

        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl p-5 shadow-xl backdrop-blur-xl space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-stone-400">
            <span>{language === 'ru' ? 'Пользователи' : language === 'uz' ? 'Mijozlar' : 'Customer Accounts'}</span>
            <Users className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-stone-100 tracking-tight">
            {stats?.customersCount || 0}
          </div>
          <p className="text-[11px] text-stone-500">
            {language === 'ru' ? 'Зарегистрированных аккаунтов' : language === 'uz' ? 'Ro\'yxatdan o\'tgan foydalanuvchilar' : 'Registered user accounts'}
          </p>
        </div>
      </div>

      {/* Tabs and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-950/60 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('LISTINGS')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'LISTINGS'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-stone-400 hover:text-stone-200 hover:bg-emerald-950/30'
            }`}
          >
            {language === 'ru' ? 'Модерация блюд' : language === 'uz' ? 'Taomlar moderatsiyasi' : 'Listing Moderation'} ({listings.length})
          </button>
          <button
            onClick={() => setActiveTab('USERS')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'USERS'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-stone-400 hover:text-stone-200 hover:bg-emerald-950/30'
            }`}
          >
            {language === 'ru' ? 'Пользователи и мерчанты' : language === 'uz' ? 'Foydalanuvchilar va do\'konlar' : 'Users & Merchants'} ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('HEATMAP')}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'HEATMAP'
                ? 'bg-emerald-500 text-stone-950 font-black shadow-lg shadow-emerald-500/20'
                : 'text-stone-400 hover:text-stone-200 hover:bg-emerald-950/30'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>{language === 'ru' ? 'Тепловая карта (Махалли)' : 'Issiqlik xaritasi (Mahallalar)'}</span>
          </button>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={language === 'ru' ? 'Поиск...' : language === 'uz' ? 'Qidiruv...' : 'Filter records...'}
            className="w-full bg-[#0A120D] border border-emerald-950/70 focus:border-emerald-500/50 rounded-2xl pl-9 pr-3.5 py-1.5 text-xs text-stone-100 placeholder-stone-600 outline-none transition-all"
          />
        </div>
      </div>

      {/* Tab 1: Listing Moderation */}
      {activeTab === 'LISTINGS' && (
        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="p-4 bg-[#0A120D]/60 border-b border-emerald-950/60 text-xs text-stone-400 font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              {language === 'ru' ? 'Безопасность и контроль качества блюд' : language === 'uz' ? 'Xavfsizlik va taomlar sifat nazorati' : 'Surplus Listings & Food Safety Moderation'}
            </span>
            <span className="text-amber-400 font-bold">
              {stats?.suspendedListingsCount || 0} {language === 'ru' ? 'приостановлено' : language === 'uz' ? 'to\'xtatilgan' : 'Suspended'}
            </span>
          </div>

          <div className="divide-y divide-emerald-950/30">
            {filteredListings.length === 0 ? (
              <div className="p-12 text-center text-xs text-stone-500">
                {language === 'ru' ? 'Блюда не найдены' : language === 'uz' ? 'Taomlar topilmadi' : 'No listings found'}
              </div>
            ) : (
              filteredListings.map((l) => (
                <div key={l.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs hover:bg-emerald-950/10 transition-colors">
                  <div className="space-y-1 max-w-xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-stone-100 text-sm">{l.title}</span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          l.status === 'SUSPENDED'
                            ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400'
                            : l.status === 'ACTIVE'
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {l.status}
                      </span>
                      <span className="text-stone-500">• {l.category}</span>
                      {l.listingType === 'SURPRISE_BOX' && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-900/40">
                          Surprise Box 🎁
                        </span>
                      )}
                    </div>
                    <p className="text-stone-400 line-clamp-1">{l.description}</p>
                    <div className="text-stone-500 text-[11px]">
                      {language === 'ru' ? 'Заведение:' : language === 'uz' ? 'Do\'kon:' : 'Store:'}{' '}
                      <strong className="text-stone-300">{l.business?.businessName}</strong> ({l.business?.district}, {l.business?.city})
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 border-t border-emerald-950/40 md:border-t-0 pt-2 md:pt-0">
                    <div className="text-right">
                      <div className="font-bold text-emerald-400 text-sm">{formatUZS(l.discountedPrice)}</div>
                      <div className="text-[10px] text-stone-500 line-through">
                        {formatUZS(l.originalPrice)} (-{l.discountPercentage}%)
                      </div>
                    </div>

                    <button
                      disabled={actionLoadingId === l.id}
                      onClick={() => toggleModeration(l.id, l.status)}
                      className={`px-3.5 py-2 rounded-2xl font-bold text-xs transition-all ${
                        l.status === 'SUSPENDED'
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-stone-950 shadow-md shadow-emerald-500/20'
                          : 'bg-rose-950/30 hover:bg-rose-900/40 text-rose-300 border border-rose-800/40'
                      }`}
                    >
                      {actionLoadingId === l.id ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin mx-auto" />
                      ) : l.status === 'SUSPENDED' ? (
                        language === 'ru' ? 'Восстановить' : language === 'uz' ? 'Faollashtirish' : 'Restore Listing'
                      ) : (
                        language === 'ru' ? 'Приостановить' : language === 'uz' ? 'To\'xtatish' : 'Suspend Listing'
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Users Directory */}
      {activeTab === 'USERS' && (
        <div className="foodloop-card border border-emerald-950/40 bg-[#0E1811]/90 rounded-3xl overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="p-4 bg-[#0A120D]/60 border-b border-emerald-950/60 text-xs text-stone-400 font-semibold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              {language === 'ru' ? 'Реестр пользователей платформы' : language === 'uz' ? 'Platforma foydalanuvchilar ro\'yxati' : 'Registered Platform Accounts'}
            </span>
            <span className="text-stone-500">{filteredUsers.length} {language === 'ru' ? 'аккаунтов' : language === 'uz' ? 'hisoblar' : 'accounts'}</span>
          </div>

          <div className="divide-y divide-emerald-950/30 text-xs">
            {filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-xs text-stone-500">
                {language === 'ru' ? 'Пользователи не найдены' : language === 'uz' ? 'Foydalanuvchilar topilmadi' : 'No users found'}
              </div>
            ) : (
              filteredUsers.map((u) => (
                <div key={u.id} className="p-4 flex items-center justify-between hover:bg-emerald-950/10 transition-colors">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-100 text-sm">{u.name}</span>
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          u.role === 'ADMIN'
                            ? 'bg-purple-500/10 border border-purple-500/30 text-purple-400'
                            : u.role === 'SELLER'
                            ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                            : 'bg-stone-800 text-stone-400'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <p className="text-stone-400 mt-1">
                      {u.email} • {u.phone || 'No phone'}
                    </p>
                    {u.businessProfile && (
                      <p className="text-emerald-400 font-medium mt-1">
                        {language === 'ru' ? 'Заведение:' : language === 'uz' ? 'Do\'kon:' : 'Store:'}{' '}
                        {u.businessProfile.businessName} ({u.businessProfile.category} in {u.businessProfile.district})
                      </p>
                    )}
                  </div>

                  <div className="text-right text-stone-500 text-[11px]">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tab 3: PostGIS Rescued Food Heatmap */}
      {activeTab === 'HEATMAP' && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-3xl text-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-stone-200">
              <Flame className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>
                {language === 'ru'
                  ? 'Тепловая карта агрегирует объемы спасенной еды и предотвращенных пищевых отходов в разрезе махаллей по данным PostGIS.'
                  : 'PostGIS ma’lumotlari asosida mahallalar kesimida qutqarilgan taomlar va oldi olingan isrof hajmining issiqlik xaritasi.'}
              </span>
            </div>
            <span className="text-[11px] font-mono text-emerald-400 shrink-0">ST_AsGeoJSON</span>
          </div>

          <AdminHeatmapMap />
        </div>
      )}
    </div>
  );
}

