'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Store, User, ArrowRight, ShieldCheck, MapPin } from 'lucide-react';
import { CITIES_AND_DISTRICTS, ANDIJAN_REGION_NAME } from '@/lib/geo';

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


  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload: any = {
      name,
      email,
      password,
      phone,
      role,
    };

    if (role === 'SELLER') {
      payload.businessName = businessName || `${name}'s Store`;
      payload.category = category;
      payload.city = city;
      payload.district = district;
      payload.address = address || `${district}, ${city}`;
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
    <div className="max-w-md mx-auto px-4 py-12 space-y-6">
      <div className="text-center space-y-2">
        <div className="w-14 h-14 rounded-3xl bg-gradient-to-br from-emerald-400 via-emerald-500 to-green-600 text-stone-950 font-black text-2xl flex items-center justify-center mx-auto shadow-[0_0_25px_rgba(34,197,94,0.4)]">
          B
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {t.authSignUpTitle}
        </h1>
        <p className="text-xs text-stone-400">
          {t.authSignUpSubtitle}
        </p>
      </div>

      {/* Role Toggle Tabs */}
      <div className="grid grid-cols-2 p-1 bg-[#0E1811] rounded-2xl border border-emerald-500/25">
        <button
          type="button"
          onClick={() => setRole('CUSTOMER')}
          className={`py-2 text-xs font-black rounded-xl flex items-center justify-center gap-2 transition-all ${
            role === 'CUSTOMER'
              ? 'btn-neon shadow-md'
              : 'text-stone-400 hover:text-white'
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
              ? 'btn-neon shadow-md'
              : 'text-stone-400 hover:text-white'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>{t.authRoleSeller}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-2xl space-y-4 bg-[#0E1811]">
        <div>
          <label className="block text-xs font-bold text-stone-300 mb-1">
            {role === 'SELLER' ? t.authSellerManagerName : t.authName}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Aziz Rakhimov"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-300 mb-1">{t.authEmail}</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="siz@barakaup.uz"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-300 mb-1">{t.authPhone}</label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123 45 67"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-stone-300 mb-1">{t.authPassword}</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        {/* Business details if Seller */}
        {role === 'SELLER' && (
          <div className="pt-3 border-t border-emerald-500/15 space-y-4">
            <h3 className="text-xs font-black text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5" />
              <span>{t.authStoreName}</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-stone-300 mb-1">{t.authStoreName}</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="Safia Bakery"
                className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">{t.authCategory}</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border border-emerald-500/30 rounded-xl p-2 text-xs bg-[#060C08] text-white font-medium"
                >
                  <option value="Bakery">{t.categoryBakery}</option>
                  <option value="Cafe">{t.catDesserts}</option>
                  <option value="Restaurant">{t.categoryMeals}</option>
                  <option value="Supermarket">{t.catGroceries}</option>
                  <option value="Pastry">{t.catDesserts}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-300 mb-1">{t.authCity}</label>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setDistrict(CITIES_AND_DISTRICTS[e.target.value]?.[1] || 'Center');
                  }}
                  className="w-full border border-emerald-500/30 rounded-xl p-2 text-xs bg-[#060C08] text-white font-medium"
                >
                  {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-300 mb-1">{t.authDistrict}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full border border-emerald-500/30 rounded-xl p-2 text-xs bg-[#060C08] text-white font-medium"
              >
                {(CITIES_AND_DISTRICTS[city] || []).filter((d) => d !== 'All Districts').map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-300 mb-1">{t.authAddress}</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shahrisabz ko'chasi 42"
                className="w-full px-3.5 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-neon w-full py-3 rounded-2xl text-xs font-black shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {loading ? <span>{t.authSigningUp}</span> : <span>{t.authSignUpBtn}</span>}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <p className="text-center text-xs text-stone-400">
        {t.authHaveAccount}{' '}
        <a href="/login" className="font-bold text-emerald-400 hover:underline">
          {t.authSignInBtn}
        </a>
      </p>
    </div>
  );
}

