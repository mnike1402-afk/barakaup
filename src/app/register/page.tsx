'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Store, User, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { CITIES_AND_DISTRICTS, ANDIJAN_REGION_NAME } from '@/lib/geo';

const LocationPickerMap = dynamic(() => import('@/components/LocationPickerMap'), {
  ssr: false,
  loading: () => (
    <div className="h-[320px] bg-stone-100 rounded-2xl animate-pulse flex items-center justify-center text-xs text-stone-400">
      Xarita yuklanmoqda...
    </div>
  ),
});

export default function RegisterPage() {
  const [role, setRole] = useState<'CUSTOMER' | 'SELLER'>('CUSTOMER');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');

  // Seller business fields
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('Bakery');
  const [city, setCity] = useState(ANDIJAN_REGION_NAME);
  const [district, setDistrict] = useState('Andijon shahri');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(40.7825);
  const [lng, setLng] = useState(72.3442);
  const [districtCode, setDistrictCode] = useState<number | undefined>(undefined);
  const [mahallaId, setMahallaId] = useState<string | undefined>(undefined);
  const [mahallaName, setMahallaName] = useState<string | undefined>(undefined);
  const [isValidLaunchZone, setIsValidLaunchZone] = useState<boolean>(true);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('role')?.toLowerCase() === 'seller') {
        setRole('SELLER');
      }
    }
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register } = useAuth();
  const { t, language } = useLanguage();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (role === 'SELLER' && !isValidLaunchZone) {
      setError(
        language === 'ru'
          ? 'Регистрация заведений возможна только в зоне запуска (Андижан)'
          : "Muassasalarni ro'yxatdan o'tkazish faqat ishga tushirish hududida (Andijon) mumkin"
      );
      setLoading(false);
      return;
    }

    const payload: any = {
      name,
      email,
      password,
      phone,
      role,
    };

    if (role === 'SELLER') {
      payload.businessName = businessName;
      payload.category = category;
      payload.city = city;
      payload.district = district;
      payload.address = address;
      payload.latitude = lat;
      payload.longitude = lng;
      payload.districtCode = districtCode;
      payload.mahallaId = mahallaId;
      payload.mahallaName = mahallaName;
    }

    const res = await register(payload);
    if (!res.success) {
      setError(res.error || 'Registration failed');
      setLoading(false);
    } else {
      router.push(role === 'SELLER' ? '/seller' : '/marketplace');
      router.refresh();
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 space-y-6 text-stone-900">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-3xl bg-[#C9452A] text-white font-black text-2xl flex items-center justify-center mx-auto shadow-md">
          B
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
          {t.authSignUpTitle}
        </h1>
        <p className="text-xs text-stone-600">
          {t.authSignUpSubtitle}
        </p>
      </div>

      {/* Role Toggle Tabs */}
      <div className="grid grid-cols-2 p-1 bg-white rounded-2xl border border-stone-200 shadow-xs">
        <button
          type="button"
          onClick={() => setRole('CUSTOMER')}
          className={`py-2 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition-all ${
            role === 'CUSTOMER'
              ? 'btn-accent shadow-sm'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>{t.authRoleCustomer}</span>
        </button>
        <button
          type="button"
          onClick={() => setRole('SELLER')}
          className={`py-2 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition-all ${
            role === 'SELLER'
              ? 'btn-accent shadow-sm'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>{t.authRoleSeller}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs space-y-4 bg-white text-stone-900">
        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">
            {role === 'SELLER' ? t.authSellerManagerName : t.authName}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aziz Rakhimov"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">{t.authEmail}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="siz@barakaup.uz"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">{t.authPhone}</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123 45 67"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-700 mb-1">{t.authPassword}</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        {/* Business details if Seller */}
        {role === 'SELLER' && (
          <div className="pt-3 border-t border-stone-100 space-y-4">
            <h3 className="text-xs font-black text-[#1E3A2F] uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5" />
              <span>{t.authStoreName}</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.authStoreName}</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Andijon Tandir Nonvoyxonasi"
                className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">{t.authCategory}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-stone-200 rounded-xl p-2 text-xs bg-[#FBF9F5] text-stone-900 font-medium"
                >
                  <option value="Bakery">{t.categoryBakery}</option>
                  <option value="Cafe">{t.catDesserts}</option>
                  <option value="Restaurant">{t.categoryMeals}</option>
                  <option value="Supermarket">{t.catGroceries}</option>
                  <option value="Pastry">{t.catDesserts}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">{t.authCity}</label>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict(CITIES_AND_DISTRICTS[e.target.value]?.[1] || 'Andijon shahri');
                  }}
                  className="w-full border border-stone-200 rounded-xl p-2 text-xs bg-[#FBF9F5] text-stone-900 font-medium"
                >
                  {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.authDistrict}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full border border-stone-200 rounded-xl p-2 text-xs bg-[#FBF9F5] text-stone-900 font-medium"
              >
                {(CITIES_AND_DISTRICTS[city] || []).filter((d) => d !== 'All Districts').map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">{t.authAddress}</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Bobur shoh ko‘chasi 12"
                className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#C9452A]" />
                <span>
                  {language === 'ru'
                    ? 'Точка заведения на карте (автоопределение района и махалли)'
                    : 'Xaritada muassasa nuqtasi (tuman va mahallani aniqlash)'}
                </span>
              </label>
              <LocationPickerMap
                initialLat={lat}
                initialLng={lng}
                onLocationChange={(loc) => {
                  setLat(loc.lat);
                  setLng(loc.lng);
                  setIsValidLaunchZone(loc.isValidLaunchZone);
                  if (loc.districtName) setDistrict(loc.districtName);
                  if (loc.districtCode) setDistrictCode(loc.districtCode);
                  if (loc.mahallaName) setMahallaName(loc.mahallaName);
                  if (loc.mahallaSoato) setMahallaId(loc.mahallaSoato);
                }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || (role === 'SELLER' && !isValidLaunchZone)}
          className="btn-accent w-full py-3 rounded-2xl text-xs font-black shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <span>{t.authSigningUp}</span> : <span>{t.authSignUpBtn}</span>}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="text-center text-xs text-stone-500">
        {t.authHaveAccount}{' '}
        <a href="/login" className="font-bold text-[#C9452A] hover:underline">
          {t.authSignInBtn}
        </a>
      </p>
    </div>
  );
}
