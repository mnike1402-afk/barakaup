'use client';

import React, { useState, useEffect } from 'react';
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

    if (user?.role === 'SELLER') {
      loadProfile();
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      const res = await fetch('/api/seller/profile', {
        method: 'PUT',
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
      logger.error('Failed to update seller profile', e);
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-black text-stone-900">Sotuvchi Huquqi Talab Qilinadi</h2>
        <a href="/login?redirect=/seller/profile" className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md">
          Kirish
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 space-y-6 text-stone-900">
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#1E3A2F] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSellerDashboard}</span>
      </a>

      <div>
        <h1 className="text-2xl font-black text-stone-900 tracking-tight">
          {t.sellerProfileTitle}
        </h1>
        <p className="text-xs text-stone-600 mt-1">
          {t.sellerProfileSubtitle}
        </p>
      </div>

      {success && (
        <div className="p-3.5 rounded-2xl bg-[#E8F0EB] border border-[#1E3A2F]/20 text-[#1E3A2F] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1E3A2F] shrink-0" />
          <span>{t.sellerSavedSuccess}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="foodloop-card card-warm rounded-3xl p-6 border border-[#E8E3D9] shadow-xs space-y-4 text-xs bg-white text-stone-900">
        <div>
          <label className="block font-bold text-stone-700 mb-1">{t.authStoreName}</label>
          <input
            type="text"
            required
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">{t.authCategory}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-stone-200 rounded-2xl p-2.5 bg-[#FBF9F5] text-stone-900"
            >
              <option value="Bakery">{t.catBakery}</option>
              <option value="Cafe">Cafe & Coffee</option>
              <option value="Restaurant">{t.catMeals}</option>
              <option value="Supermarket">Supermarket</option>
              <option value="Pastry">{t.catDesserts}</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">{t.authPhone}</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-bold text-stone-700 mb-1">{t.authCity}</label>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setDistrict(CITIES_AND_DISTRICTS[e.target.value]?.[1] || 'Andijon shahri');
              }}
              className="w-full border border-stone-200 rounded-2xl p-2.5 bg-[#FBF9F5] text-stone-900"
            >
              {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-bold text-stone-700 mb-1">{t.authDistrict}</label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full border border-stone-200 rounded-2xl p-2.5 bg-[#FBF9F5] text-stone-900"
            >
              {(CITIES_AND_DISTRICTS[city] || []).filter((d) => d !== 'All Districts').map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">{t.authAddress}</label>
          <input
            type="text"
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <div>
          <label className="block font-bold text-stone-700 mb-1">{t.sellerBioLabel}</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="btn-accent w-full py-3 rounded-2xl text-xs font-black shadow-md transition-all disabled:opacity-50"
        >
          {saving ? t.sellerSavingBtn : t.sellerSaveBtn}
        </button>
      </form>
    </div>
  );
}
