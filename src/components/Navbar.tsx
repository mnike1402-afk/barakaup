'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { Language } from '@/lib/translations';
import {
  ShoppingBag,
  MapPin,
  User as UserIcon,
  Store,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sparkles,
  ChevronDown,
  Globe,
  Check,
  Heart,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFavorites } from '@/context/FavoritesContext';
import { sound } from '@/lib/sound';

export const CITIES_AND_DISTRICTS: Record<string, string[]> = {
  Tashkent: [
    'All Districts',
    'Chilanzar',
    'Mirabad',
    'Mirzo Ulugbek',
    'Yakkasaray',
    'Yunusabad',
    'Shaykhontokhur',
    'Yashnabad',
    'Uchtepa',
    'Sergeli',
  ],
  Samarkand: ['All Districts', 'City Center', 'Siyob', 'Bagishamal'],
  Bukhara: ['All Districts', 'Old Town', 'Gijduvan Ave'],
};

const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: 'uz', label: "O'zbekcha", flag: '🇺🇿' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const { language, setLanguage, t } = useLanguage();
  const { favoritesCount } = useFavorites();
  const [soundOn, setSoundOn] = useState(sound.isEnabled());

  const toggleSound = () => {
    const next = !soundOn;
    sound.setEnabled(next);
    setSoundOn(next);
    if (next) sound.playSuccess();
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [selectedCity, setSelectedCity] = useState('Tashkent');
  const [selectedDistrict, setSelectedDistrict] = useState('Yunusabad');

  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-emerald-500/20 bg-[#060C08]/90 backdrop-blur-md shadow-lg">
        {/* Top announcement bar */}
        <div className="bg-gradient-to-r from-emerald-950 via-[#0A1F11] to-emerald-950 text-emerald-300 text-xs py-1.5 px-4 text-center font-bold flex items-center justify-center gap-2 border-b border-emerald-500/10">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{t.heroDiscount}</span>
          <span className="hidden md:inline text-emerald-600">|</span>
          <span className="hidden md:inline text-emerald-400">{t.sloganSubtext}</span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Location */}
          <div className="flex items-center gap-5">
            <a href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-green-600 flex items-center justify-center text-stone-950 font-black text-xl shadow-[0_0_20px_rgba(34,197,94,0.35)] group-hover:scale-105 transition-transform">
                B
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xl tracking-tight text-white">
                    Baraka<span className="text-emerald-400">UP</span>
                  </span>
                  <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    -30% -50%
                  </span>
                </div>
                <span className="text-[9px] text-emerald-400/70 font-semibold tracking-wider uppercase">
                  {t.brandTagline}
                </span>
              </div>
            </a>

            {/* Location selector pill */}
            <button
              onClick={() => setLocationModalOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-500/50 text-xs font-semibold text-stone-300 hover:text-white transition-all shadow-xs"
            >
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{selectedCity}, {selectedDistrict}</span>
              <ChevronDown className="w-3 h-3 text-stone-400" />
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-stone-300">
            <a href="/marketplace" className="hover:text-emerald-400 transition-colors">
              {t.navDeals}
            </a>
            <a href="/map" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t.navMap}</span>
            </a>
            <a href="/#how-it-works" className="hover:text-emerald-400 transition-colors">
              {t.navHowItWorks}
            </a>
            <a href="/#safety" className="hover:text-emerald-400 transition-colors">
              {t.navFoodSafety}
            </a>
            {user?.role === 'SELLER' && (
              <a
                href="/seller"
                className="flex items-center gap-1.5 text-emerald-300 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-xl hover:bg-emerald-900/60 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>{t.navSellerDashboard}</span>
              </a>
            )}
            {user?.role === 'ADMIN' && (
              <a
                href="/admin"
                className="flex items-center gap-1.5 text-purple-300 bg-purple-950/60 border border-purple-500/30 px-3 py-1 rounded-xl hover:bg-purple-900/60 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.navAdminConsole}</span>
              </a>
            )}
          </nav>

          {/* Right Actions: Language Switcher, Cart, Auth */}
          <div className="flex items-center gap-3">
            {/* Language Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-500/40 text-xs font-bold text-stone-200 transition-all"
                title="Select Language"
              >
                <span className="text-sm">{currentLangObj.flag}</span>
                <span className="hidden sm:inline text-[11px] uppercase tracking-wide">
                  {currentLangObj.code}
                </span>
                <ChevronDown className="w-3 h-3 text-stone-400" />
              </button>

              {langDropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-44 rounded-2xl bg-[#0E1811] border border-emerald-500/30 shadow-2xl py-2 z-50 text-xs backdrop-blur-xl"
                  onClick={() => setLangDropdownOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-emerald-400/80 border-b border-emerald-500/15 flex items-center gap-1.5">
                    <Globe className="w-3 h-3" />
                    <span>{t.language}</span>
                  </div>
                  {LANGUAGES.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => setLanguage(item.code)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-emerald-950/40 transition-colors ${
                        language === item.code ? 'text-emerald-400 font-bold bg-emerald-950/30' : 'text-stone-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">{item.flag}</span>
                        <span>{item.label}</span>
                      </div>
                      {language === item.code && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Sound Toggle */}
            <button
              onClick={toggleSound}
              className="p-2.5 rounded-xl border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-400 text-stone-300 hover:text-emerald-400 transition-all shadow-xs"
              title={soundOn ? 'Ovozni o\'chirish' : 'Ovozni yoqish'}
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-stone-500" />}
            </button>

            {/* Favorites Trigger */}
            <a
              href="/marketplace"
              className="relative p-2.5 rounded-xl border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-400/60 text-stone-300 hover:text-rose-400 transition-all shadow-xs hidden sm:block"
              title="Sevimlilar"
            >
              <Heart className="w-4 h-4" />
              {favoritesCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(244,63,94,0.6)]">
                  {favoritesCount}
                </span>
              )}
            </a>

            {/* Shopping Cart Trigger */}
            <a
              href="/checkout"
              className="relative p-2.5 rounded-xl border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-400/60 text-stone-300 hover:text-emerald-400 transition-all shadow-xs"
              title={t.navCart}
            >
              <ShoppingBag className="w-4 h-4" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-stone-950 text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-[0_0_10px_rgba(34,197,94,0.6)]">
                  {itemCount}
                </span>
              )}
            </a>

            {/* Auth Button or User Menu */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 pl-2.5 rounded-xl border border-emerald-500/20 bg-[#0E1811] hover:border-emerald-500/40 text-xs font-semibold text-stone-200"
                >
                  <div className="w-6 h-6 rounded-lg bg-emerald-500 text-stone-950 font-black flex items-center justify-center text-[11px]">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="max-w-[90px] truncate hidden sm:inline">{user.name}</span>
                  <ChevronDown className="w-3 h-3 text-stone-400 mr-1" />
                </button>

                {/* Dropdown */}
                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#0E1811] border border-emerald-500/30 shadow-2xl py-2 z-50 text-xs backdrop-blur-xl"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-4 py-2.5 border-b border-emerald-500/15">
                      <p className="font-bold text-white">{user.name}</p>
                      <p className="text-stone-400 text-[11px] truncate">{user.email}</p>
                      <span className="inline-block mt-1 font-mono text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        {user.role}
                      </span>
                    </div>

                    <a href="/orders" className="flex items-center gap-2 px-4 py-2.5 text-stone-300 hover:bg-emerald-950/40 hover:text-emerald-400">
                      <ShoppingBag className="w-4 h-4 text-emerald-400" />
                      <span>{t.navOrders} & {t.pickupCodeTitle}</span>
                    </a>

                    {user.role === 'SELLER' && (
                      <>
                        <a href="/seller" className="flex items-center gap-2 px-4 py-2 text-stone-300 hover:bg-emerald-950/40 hover:text-emerald-400">
                          <Store className="w-4 h-4 text-emerald-400" />
                          <span>{t.navSellerDashboard}</span>
                        </a>
                        <a href="/seller/orders" className="flex items-center gap-2 px-4 py-2 text-stone-300 hover:bg-emerald-950/40 hover:text-emerald-400">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>{t.pickupVerifyTitle}</span>
                        </a>
                      </>
                    )}

                    {user.role === 'ADMIN' && (
                      <a href="/admin" className="flex items-center gap-2 px-4 py-2 text-purple-300 hover:bg-purple-950/40">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t.navAdminConsole}</span>
                      </a>
                    )}

                    <div className="border-t border-emerald-500/15 mt-1 pt-1">
                      <button
                        onClick={logout}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-red-400 hover:bg-red-950/40 font-medium"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t.navSignOut}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <a
                  href="/login"
                  className="px-3 py-1.5 text-xs font-bold text-stone-300 hover:text-emerald-400 transition-colors"
                >
                  {t.navSignIn}
                </a>
                <a
                  href="/register"
                  className="btn-neon px-3.5 py-1.5 text-xs font-black rounded-xl transition-all"
                >
                  {t.navSignUp}
                </a>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-stone-300 hover:bg-emerald-950/40 border border-emerald-500/20"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-emerald-500/20 bg-[#09120B] px-4 py-4 space-y-3">
            <button
              onClick={() => {
                setLocationModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-emerald-500/25 bg-[#0E1811] text-xs font-medium text-stone-200"
            >
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-emerald-400" />
                <span>{selectedCity}, {selectedDistrict}</span>
              </div>
              <span className="text-emerald-400 font-bold">
                {language === 'ru' ? 'Изменить' : language === 'uz' ? "O'zgartirish" : 'Change'}
              </span>
            </button>

            <a
              href="/marketplace"
              className="block p-2 text-sm font-bold text-stone-200 hover:text-emerald-400 rounded-lg hover:bg-emerald-950/30"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navDeals}
            </a>
            <a
              href="/map"
              className="block p-2 text-sm font-bold text-stone-200 hover:text-emerald-400 rounded-lg hover:bg-emerald-950/30"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navMap}
            </a>
            <a
              href="/orders"
              className="block p-2 text-sm font-bold text-stone-200 hover:text-emerald-400 rounded-lg hover:bg-emerald-950/30"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navOrders} & {t.pickupCodeTitle}
            </a>
            {user?.role === 'SELLER' && (
              <a
                href="/seller"
                className="block p-2 text-sm font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.navSellerDashboard}
              </a>
            )}
            {user?.role === 'ADMIN' && (
              <a
                href="/admin"
                className="block p-2 text-sm font-bold text-purple-300 bg-purple-950/40 border border-purple-500/20 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                {t.navAdminConsole}
              </a>
            )}
          </div>
        )}
      </header>

      {/* Location Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-[#0E1811] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-emerald-500/30 text-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-500/15">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  {language === 'ru' ? 'Выберите локацию' : language === 'uz' ? 'Hududni tanlang' : 'Select Location'}
                </h3>
              </div>
              <button
                onClick={() => setLocationModalOpen(false)}
                className="p-1 text-stone-400 hover:text-white rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Город' : language === 'uz' ? 'Shahar' : 'City'}
                </label>
                <select
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value);
                    setSelectedDistrict('All Districts');
                  }}
                  className="w-full border border-emerald-500/30 rounded-xl p-2.5 text-sm bg-[#060C08] text-white focus:ring-1 focus:ring-emerald-400 focus:outline-hidden"
                >
                  {Object.keys(CITIES_AND_DISTRICTS).map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Район' : language === 'uz' ? 'Tuman' : 'District'}
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {CITIES_AND_DISTRICTS[selectedCity]?.map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setSelectedDistrict(dist)}
                      className={`text-left text-xs px-3 py-2 rounded-xl border transition-all ${
                        selectedDistrict === dist
                          ? 'border-emerald-400 bg-emerald-500/20 font-bold text-emerald-300 shadow-[0_0_10px_rgba(34,197,94,0.2)]'
                          : 'border-emerald-500/15 bg-[#09120B] hover:border-emerald-500/40 text-stone-300'
                      }`}
                    >
                      {dist === 'All Districts'
                        ? (language === 'ru' ? 'Все районы' : language === 'uz' ? 'Barcha tumanlar' : 'All Districts')
                        : dist}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-emerald-500/15">
              <button
                onClick={() => setLocationModalOpen(false)}
                className="btn-neon w-full py-2.5 rounded-xl text-xs font-black shadow-lg"
              >
                {language === 'ru' ? 'Выбрать' : language === 'uz' ? 'Tanlash' : 'Select'} ({selectedCity} • {selectedDistrict})
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
