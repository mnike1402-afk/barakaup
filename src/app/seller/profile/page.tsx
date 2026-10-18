'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { Store, MapPin, Phone, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { CITIES_AND_DISTRICTS, ANDIJAN_REGION_NAME } from '@/lib/geo';
import { logger } from '@/lib/logger';

export default function SellerProfilePage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState(ANDIJAN_REGION_NAME);
  const [district, setDistrict] = useState('Andijon shahri');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('/api/seller/profile');
        if (res.ok) {
          const data = await res.json();
          setProfile(data.profile);
          if (data.profile) {
            setBusinessName(data.profile.businessName || '');
            setCategory(data.profile.category || 'Bakery');
            setCity(data.profile.city || ANDIJAN_REGION_NAME);
            setDistrict(data.profile.district || 'Andijon shahri');
            setAddress(data.profile.address || '');
            setPhone(data.profile.phone || '');
            setBio(data.profile.bio || '');
          }
        }
      } catch (e) {

        logger.error('Failed to load seller profile', e);
      } finally {
        setLoading(false);
      }
    }
    if (user) {
      loadProfile();
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch('/api/seller/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName,
          category,
          city,
          district,
          address,
          phone,
          bio,
        }),
      });

      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (e) {
      logger.error('Failed to save seller profile', e);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 animate-pulse space-y-4">
        <div className="h-8 bg-[#0E1811] rounded-2xl w-1/3" />
        <div className="h-64 bg-[#0E1811] rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSellerDashboard}</span>
      </a>

      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {t.sellerProfileTitle}
        </h1>
        <p className="text-xs text-stone-400 mt-1">
          {t.sellerProfileSubtitle}
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{t.sellerSavedSuccess}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="foodloop-card rounded-3xl p-6 border border-emerald-500/25 shadow-2xl space-y-4 text-xs bg-[#0E1811]">
        <div>
          <label className="block font-bold text-stone-300 mb-1">{t.authStoreName}</label>
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-300 mb-1">{t.authCategory}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-emerald-500/30 rounded-2xl p-2.5 bg-[#060C08] text-white"
            >
              <option value="Bakery">{t.catBakery}</option>
              <option value="Cafe">Cafe & Coffee</option>
              <option value="Restaurant">{t.catMeals}</option>
              <option value="Supermarket">Supermarket</option>
              <option value="Pastry">{t.catDesserts}</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-300 mb-1">{t.authPhone}</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-300 mb-1">{t.authCity}</label>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setDistrict(CITIES_AND_DISTRICTS[e.target.value]?.[1] || 'Center');
              }}
              className="w-full border border-emerald-500/30 rounded-2xl p-2.5 bg-[#060C08] text-white"
            >
              {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-300 mb-1">{t.authDistrict}</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full border border-emerald-500/30 rounded-2xl p-2.5 bg-[#060C08] text-white"
            >
              {(CITIES_AND_DISTRICTS[city] || []).filter((d) => d !== 'All Districts').map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-300 mb-1">{t.authAddress}</label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-300 mb-1">{t.sellerBioLabel}</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-neon w-full py-3 rounded-2xl text-xs font-black shadow-lg transition-all disabled:opacity-50"
        >
          {saving ? t.sellerSavingBtn : t.sellerSaveBtn}
        </button>
      </form>
    </div>
  );
}
