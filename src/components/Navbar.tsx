'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useLanguage, Language } from '@/context/LanguageContext';
import {
  ShoppingBag,
  LogOut,
  MapPin,
  Menu,
  X,
  ChevronDown,
  Sparkles,
  Store,
  ShieldCheck,
  Globe,
  Check,
  Heart,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useFavorites } from '@/context/FavoritesContext';
import { sound } from '@/lib/sound';
import { CITIES_AND_DISTRICTS, ANDIJAN_REGION_NAME } from '@/lib/geo';
export { CITIES_AND_DISTRICTS };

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

  const [selectedCity, setSelectedCity] = useState(ANDIJAN_REGION_NAME);
  const [selectedDistrict, setSelectedDistrict] = useState('Andijon shahri');

  const currentLangObj = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#2A4E40] bg-[#1E3A2F] text-white shadow-md">
        {/* Top announcement bar */}
        <div className="bg-[#142820] text-[#E8F0EB] text-xs py-1.5 px-4 text-center font-bold flex items-center justify-center gap-2 border-b border-white/10">
          <Sparkles className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
          <span>{t.heroDiscount}</span>
          <span className="hidden md:inline text-white/40">|</span>
          <span className="hidden md:inline text-[#E8F0EB]/90">{t.sloganSubtext}</span>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Logo & Location */}
          <div className="flex items-center gap-5">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-[#C9452A] flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
                B
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-xl tracking-tight text-white">
                    Baraka<span className="text-[#F59E0B]">UP</span>
                  </span>
                  <span className="bg-[#C9452A] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    -30% -50%
                  </span>
                </div>
                <span className="text-[9px] text-[#C5D3CC] font-semibold tracking-wider uppercase">
                  {t.brandTagline}
                </span>
              </div>
            </Link>

            {/* Location selector pill */}
            <button
              onClick={() => setLocationModalOpen(true)}
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-all shadow-xs"
            >
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>{selectedCity}, {selectedDistrict}</span>
              <ChevronDown className="w-3 h-3 text-white/70" />
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-xs font-bold text-white/90">
            <Link href="/marketplace" className="hover:text-[#F59E0B] transition-colors">
              {t.navDeals}
            </Link>
            <Link href="/map" className="hover:text-[#F59E0B] transition-colors flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>{t.navMap}</span>
            </Link>
            <Link href="/#how-it-works" className="hover:text-[#F59E0B] transition-colors">
              {t.navHowItWorks}
            </Link>
            <Link href="/#safety" className="hover:text-[#F59E0B] transition-colors">
              {t.navFoodSafety}
            </Link>
            {user?.role === 'SELLER' && (
              <Link
                href="/seller"
                className="flex items-center gap-1.5 text-white bg-white/15 border border-white/30 px-3 py-1 rounded-xl hover:bg-white/25 transition-colors"
              >
                <Store className="w-3.5 h-3.5" />
                <span>{t.navSellerDashboard}</span>
              </Link>
            )}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 text-purple-200 bg-purple-900/60 border border-purple-400/30 px-3 py-1 rounded-xl hover:bg-purple-800/60 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{t.navAdminConsole}</span>
              </Link>
            )}
          </nav>

          {/* Right Actions: Sound, Lang, Favorites, Cart, Auth */}
          <div className="flex items-center gap-2.5">
            {/* Sound toggle button */}
            <button
              onClick={toggleSound}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              title={soundOn ? 'Sound effects enabled' : 'Sound effects muted'}
              aria-label="Toggle sound effects"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-[#F59E0B]" /> : <VolumeX className="w-4 h-4 opacity-50" />}
            </button>

            {/* Language Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs font-bold text-white transition-all"
                title="Select Language"
                aria-label="Select Language"
              >
                <Globe className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span className="hidden sm:inline">{currentLangObj.flag}</span>
                <span className="uppercase text-[11px] font-black">{currentLangObj.code}</span>
                <ChevronDown className="w-3 h-3 text-white/70" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-40 rounded-2xl bg-white border border-[#E8E3D9] shadow-xl py-2 z-50 text-xs font-bold text-stone-800">
                  <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-stone-400 border-b border-stone-100">
                    {t.navLanguage || 'Til / Язык'}
                  </div>
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLanguage(l.code);
                        setLangDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 hover:bg-stone-50 transition-colors ${
                        language === l.code ? 'text-[#1E3A2F] font-black bg-[#E8F0EB]/60' : 'text-stone-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{l.flag}</span>
                        <span>{l.label}</span>
                      </div>
                      {language === l.code && <Check className="w-3.5 h-3.5 text-[#1E3A2F]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Favorites Icon */}
            <a
              href="/marketplace?category=Favorites"
              className="relative p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              title={language === 'ru' ? 'Избранное' : language === 'uz' ? 'Sevimlilar' : 'Favorites'}
              aria-label="Favorites"
            >
              <Heart className={`w-5 h-5 ${favoritesCount > 0 ? 'fill-[#C9452A] text-[#C9452A]' : ''}`} />
              {favoritesCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#C9452A] text-white text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {favoritesCount}
                </span>
              )}
            </a>

            {/* Cart Button */}
            <a
              href="/checkout"
              className="relative p-2 rounded-xl text-white hover:bg-white/10 border border-white/20 transition-all flex items-center justify-center"
              title="Cart / Xarid savati"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#C9452A] text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-md animate-bounce">
                  {itemCount}
                </span>
              )}
            </a>

            {/* User Profile / Auth */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/15 text-xs text-white"
                >
                  <div className="w-7 h-7 rounded-lg bg-[#C9452A] flex items-center justify-center font-bold text-white text-xs">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline font-bold max-w-[100px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-white/70" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-[#E8E3D9] shadow-2xl py-2 z-50 text-xs">
                    <div className="px-4 py-2 border-b border-stone-100">
                      <p className="font-bold text-stone-900 truncate">{user.name}</p>
                      <p className="text-[10px] text-stone-500 truncate">{user.email}</p>
                      <span className="inline-block mt-1 bg-[#E8F0EB] text-[#1E3A2F] text-[9px] font-bold px-2 py-0.5 rounded-full">
                        {user.role}
                      </span>
                    </div>

                    <Link href="/orders" className="flex items-center gap-2 px-4 py-2.5 text-stone-700 hover:bg-stone-50 hover:text-[#1E3A2F]">
                      <ShoppingBag className="w-4 h-4 text-[#1E3A2F]" />
                      <span>{t.navOrders} & {t.pickupCodeTitle}</span>
                    </Link>

                    {user.role === 'SELLER' && (
                      <>
                        <Link href="/seller" className="flex items-center gap-2 px-4 py-2 text-stone-700 hover:bg-stone-50 hover:text-[#1E3A2F]">
                          <Store className="w-4 h-4 text-[#1E3A2F]" />
                          <span>{t.navSellerDashboard}</span>
                        </Link>
                        <Link href="/seller/orders" className="flex items-center gap-2 px-4 py-2 text-stone-700 hover:bg-stone-50 hover:text-[#1E3A2F]">
                          <ShieldCheck className="w-4 h-4 text-[#1E3A2F]" />
                          <span>{t.pickupVerifyTitle}</span>
                        </Link>
                      </>
                    )}

                    {user.role === 'ADMIN' && (
                      <Link href="/admin" className="flex items-center gap-2 px-4 py-2 text-purple-700 hover:bg-purple-50">
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t.navAdminConsole}</span>
                      </Link>
                    )}

                    <div className="border-t border-stone-100 mt-1 pt-1">
                      <button
                        onClick={logout}
                        className="w-full text-left flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 font-medium"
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
                  className="px-3 py-1.5 text-xs font-bold text-white hover:text-[#F59E0B] transition-colors"
                >
                  {t.navSignIn}
                </a>
                <a
                  href="/register"
                  className="btn-accent px-3.5 py-1.5 text-xs font-black rounded-xl transition-all"
                >
                  {t.navSignUp}
                </a>
              </div>
            )}

            {/* Mobile menu toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-white hover:bg-white/10 border border-white/20"
              aria-label={mobileMenuOpen ? 'Close Navigation Menu' : 'Open Navigation Menu'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#2A4E40] bg-[#162D24] px-4 py-4 space-y-3">
            <button
              onClick={() => {
                setLocationModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl border border-white/20 bg-white/10 text-xs font-medium text-white"
            >
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#F59E0B]" />
                <span>{selectedCity}, {selectedDistrict}</span>
              </div>
              <span className="text-[#F59E0B] font-bold">
                {language === 'ru' ? 'Изменить' : language === 'uz' ? "O'zgartirish" : 'Change'}
              </span>
            </button>

            <Link
              href="/marketplace"
              className="block p-2 text-sm font-bold text-white hover:text-[#F59E0B] rounded-lg hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navDeals}
            </Link>
            <Link
              href="/map"
              className="block p-2 text-sm font-bold text-white hover:text-[#F59E0B] rounded-lg hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navMap}
            </Link>
            <Link
              href="/orders"
              className="block p-2 text-sm font-bold text-white hover:text-[#F59E0B] rounded-lg hover:bg-white/10"
              onClick={() => setMobileMenuOpen(false)}
            >
              {t.navOrders}
            </Link>
          </div>
        )}
      </header>

      {/* Location Picker Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#E8E3D9] p-6 max-w-md w-full shadow-2xl text-stone-900">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#C9452A]" />
                <h3 className="font-black text-lg text-stone-900 tracking-tight">
                  {language === 'ru' ? 'Выберите локацию' : language === 'uz' ? 'Joylashuvni tanlang' : 'Select Location'}
                </h3>
              </div>
              <button
                onClick={() => setLocationModalOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div>
                <label htmlFor="navbar-region-select" className="block text-xs font-bold text-stone-600 mb-1">
                  {language === 'ru' ? 'Область / Регион' : language === 'uz' ? 'Viloyat / Hudud' : 'Region'}
                </label>
                <select
                  id="navbar-region-select"
                  aria-label={language === 'ru' ? 'Область / Регион' : language === 'uz' ? 'Viloyat / Hudud' : 'Region'}
                  value={selectedCity}
                  onChange={(e) => {
                    setSelectedCity(e.target.value);
                    setSelectedDistrict('All Districts');
                  }}
                  className="w-full border border-stone-300 rounded-xl p-2.5 text-sm bg-[#FBF9F5] text-stone-900 focus:ring-2 focus:ring-[#1E3A2F] focus:outline-hidden"
                >
                  {Object.keys(CITIES_AND_DISTRICTS).map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-600 mb-1">
                  {language === 'ru' ? 'Район / Город' : language === 'uz' ? 'Tuman / Shahar' : 'District'}
                </label>
                <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                  {CITIES_AND_DISTRICTS[selectedCity]?.map((dist) => (
                    <button
                      key={dist}
                      type="button"
                      onClick={() => setSelectedDistrict(dist)}
                      className={`text-left text-xs px-3 py-2 rounded-xl border transition-all ${
                        selectedDistrict === dist
                          ? 'border-[#1E3A2F] bg-[#1E3A2F] font-bold text-white shadow-sm'
                          : 'border-stone-200 bg-[#FBF9F5] hover:border-[#1E3A2F]/50 text-stone-700'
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

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                onClick={() => setLocationModalOpen(false)}
                className="btn-accent w-full py-2.5 rounded-xl text-xs font-black shadow-md"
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
