'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatUZS, calculateDiscountedPrice } from '@/lib/pricing';
import { logger } from '@/lib/logger';
import {
  Plus,
  Store,
  Clock,
  ArrowLeft,
  X,
  Trash2,
  TrendingDown,
  Sparkles,
} from 'lucide-react';

interface SellerListing {
  id: string;
  title: string;
  description: string;
  listingType: string;
  category: string;
  originalPrice: number;
  discountPercentage: number;
  discountedPrice: number;
  quantity: number;
  status: string;
  pickupStart: string;
  pickupEnd: string;
  allergens?: string;
  dietaryTags?: string;
  imageUrl?: string;
  businessId: string;
}

export default function SellerListingsPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New listing form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [listingType, setListingType] = useState<'STANDARD' | 'SURPRISE_BOX'>('STANDARD');
  const [category, setCategory] = useState('Bakery');
  const [originalPrice, setOriginalPrice] = useState(50000);
  const [discountPercentage, setDiscountPercentage] = useState(40);
  const [quantity, setQuantity] = useState(5);
  const [allergens, setAllergens] = useState('');
  const [dietaryTags, setDietaryTags] = useState('Halal');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Set default pickup windows (today afternoon)
  const today = new Date();
  const defaultStart = new Date(today.getTime() + 2 * 3600000).toISOString().slice(0, 16);
  const defaultEnd = new Date(today.getTime() + 5 * 3600000).toISOString().slice(0, 16);
  const defaultExpiry = new Date(today.getTime() + 24 * 3600000).toISOString().slice(0, 16);

  const [pickupStart, setPickupStart] = useState(defaultStart);
  const [pickupEnd, setPickupEnd] = useState(defaultEnd);
  const [expiryDate, setExpiryDate] = useState(defaultExpiry);

  const fetchListings = async () => {
    try {
      const res = await fetch(`/api/listings?limit=50`);
      if (res.ok) {
        const data = await res.json();
        // Fix: Strictly filter only by current user's businessProfileId, never leak other stores
        const storeListings = (data.listings || []).filter(
          (l: any) => l.businessId === user?.businessProfileId
        );
        setListings(storeListings);
      }
    } catch (e) {
      logger.error('Failed to load store listings', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchListings();
    }
  }, [user]);

  // Live discounted price calculation
  const computedDiscountedPrice =
    originalPrice >= 1000 && discountPercentage >= 30 && discountPercentage <= 50
      ? calculateDiscountedPrice(originalPrice, discountPercentage)
      : 0;

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          listingType,
          category,
          originalPrice: Number(originalPrice),
          discountPercentage: Number(discountPercentage),
          quantity: Number(quantity),
          pickupStart: new Date(pickupStart).toISOString(),
          pickupEnd: new Date(pickupEnd).toISOString(),
          expiryDate: new Date(expiryDate).toISOString(),
          allergens: allergens || undefined,
          dietaryTags: dietaryTags || undefined,
          imageUrl: imageUrl || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Taklif yaratishda xatolik yuz berdi');
      }

      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      setAllergens('');
      fetchListings();
    } catch (err: any) {
      setFormError(err.message || 'Xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!window.confirm('Haqiqatan ham ushbu taklifni o‘chirmoqchimisiz?')) return;
    try {
      await fetch(`/api/listings/${id}`, { method: 'DELETE' });
      fetchListings();
    } catch (e) {
      logger.error('Failed to deactivate listing', e);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Back button */}
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.navSellerDashboard}ga qaytish</span>
      </a>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Ortiqcha Taomlar va Takliflar
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            Kunlik sotilmagan yangi taomlar va Surprise Box paketlarini 30% dan 50% gacha chegirma bilan joylang.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="btn-neon text-xs font-black px-4 py-2.5 rounded-2xl shadow-lg flex items-center gap-1.5 w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>{t.sellerAddSurpriseDrop}</span>
        </button>
      </div>

      {/* Listings Table / Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 bg-[#0E1811] rounded-3xl animate-pulse border border-emerald-500/20" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 foodloop-card rounded-3xl border border-emerald-500/20 p-8 space-y-4 bg-[#0E1811]">
          <Store className="w-12 h-12 text-stone-500 mx-auto" />
          <h3 className="font-bold text-base text-white">Hozircha ortiqcha taomlar joylanmagan</h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            Birinchi chegirmali taomingizni yoki Surprise Box paketingizni qo&apos;shing va daromadni tiklang.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="btn-neon text-xs font-black px-5 py-2.5 rounded-xl shadow-lg"
          >
            Birinchi taklifni yaratish
          </button>
        </div>
      ) : (
        <div className="foodloop-card rounded-3xl border border-emerald-500/20 shadow-xl overflow-hidden bg-[#0E1811]">
          <div className="divide-y divide-emerald-500/15">
            {listings.map((item) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={item.title}
                    className="w-16 h-16 rounded-2xl object-cover bg-black/40 shrink-0 border border-emerald-500/20"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-white text-sm">{item.title}</span>
                      <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black px-2 py-0.5 rounded-full">
                        -{item.discountPercentage}%
                      </span>
                      {item.listingType === 'SURPRISE_BOX' && (
                        <span className="bg-amber-400 text-stone-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                          Surprise Box
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          item.status === 'ACTIVE'
                            ? 'bg-emerald-500 text-stone-950'
                            : item.status === 'SOLD_OUT'
                            ? 'bg-amber-400 text-stone-950'
                            : 'bg-stone-800 text-stone-300'
                        }`}
                      >
                        {item.status === 'ACTIVE' ? 'Faol' : item.status === 'SOLD_OUT' ? 'Sotildi' : item.status}
                      </span>
                    </div>

                    <p className="text-xs text-stone-400 line-clamp-1">{item.description}</p>

                    <div className="flex items-center gap-4 text-xs text-stone-400 pt-0.5">
                      <span>Mavjud: <strong className="text-white">{item.quantity}</strong> ta</span>
                      <span>Kategoriya: {item.category}</span>
                      <span className="flex items-center gap-1 text-emerald-400">
                        <Clock className="w-3.5 h-3.5" />
                        Bugun {new Date(item.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                        {new Date(item.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-6 border-t sm:border-t-0 border-emerald-500/15 pt-2 sm:pt-0">
                  <div className="text-right">
                    <div className="text-sm font-black text-emerald-400">
                      {formatUZS(item.discountedPrice)}
                    </div>
                    <div className="text-[11px] text-stone-500 line-through">
                      {formatUZS(item.originalPrice)}
                    </div>
                  </div>

                  <button
                    onClick={() => handleDeactivate(item.id)}
                    className="p-2 text-stone-400 hover:text-red-400 rounded-xl hover:bg-red-950/30 transition-colors"
                    title="O'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE LISTING MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="bg-[#0E1811] rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-emerald-500/30 space-y-4 text-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-500/15">
              <div className="flex items-center gap-2">
                <Store className="w-5 h-5 text-emerald-400" />
                <h3 className="font-extrabold text-base text-white">{t.sellerAddSurpriseDrop}</h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-stone-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-red-950/80 border border-red-500/40 text-red-200 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateListing} className="space-y-4 text-xs">
              {/* Type selector */}
              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Тип предложения' : language === 'uz' ? 'Taklif Turi' : 'Listing Type'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setListingType('STANDARD')}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      listingType === 'STANDARD'
                        ? 'btn-neon shadow-md'
                        : 'border-emerald-500/20 bg-black/40 text-stone-400'
                    }`}
                  >
                    {language === 'ru' ? 'Обычное блюдо' : language === 'uz' ? 'Oddiy Taom' : 'Standard Surplus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setListingType('SURPRISE_BOX')}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      listingType === 'SURPRISE_BOX'
                        ? 'bg-amber-400 text-stone-950 font-black shadow-md border-amber-300'
                        : 'border-emerald-500/20 bg-black/40 text-stone-400'
                    }`}
                  >
                    Surprise Box 🎁
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Название' : language === 'uz' ? 'Nomi' : 'Title'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    listingType === 'SURPRISE_BOX'
                      ? (language === 'ru' ? 'например: Вечерний Сюрприз-Бокс с выпечкой' : language === 'uz' ? 'masalan, Kechki Nonvoyxona Surprise Box' : 'e.g. Evening Bakery Surprise Box')
                      : (language === 'ru' ? 'например: Горячие лепёшки из тандыра (3 шт.)' : language === 'uz' ? 'masalan, Issiq Tandir Non (3 dona)' : 'e.g. Fresh Tandoor Bread (3 pcs)')
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Описание' : language === 'uz' ? 'Tavsifi' : 'Description'}
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder={
                    language === 'ru'
                      ? 'Свежеприготовленные, нетронутые порции прямо из кухни...'
                      : language === 'uz'
                      ? "Yangi pishirilgan, dasturxonga tortilmagan taom va qadoqlash haqida ma'lumot..."
                      : 'Freshly prepared, unserved surplus food details...'
                  }
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#060C08] border border-emerald-500/30 text-white focus:outline-hidden focus:border-emerald-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-300 mb-1">
                    {language === 'ru' ? 'Категория' : language === 'uz' ? 'Kategoriya' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-emerald-500/30 rounded-xl p-2 bg-[#060C08] text-white"
                  >
                    <option value="Bakery">{t.categoryBakery}</option>
                    <option value="Meals">{t.categoryMeals}</option>
                    <option value="Surprise Box">{t.catSurpriseBox}</option>
                    <option value="Desserts">{t.catDesserts}</option>
                    <option value="Dairy">{t.categoryDairy}</option>
                    <option value="Groceries">{t.catGroceries}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-stone-300 mb-1">
                    {language === 'ru' ? 'Количество в наличии' : language === 'uz' ? 'Mavjud Soni' : 'Available Stock'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#060C08] border border-emerald-500/30 text-white"
                  />
                </div>
              </div>

              {/* Pricing & Mandatory 30-50% discount */}
              <div className="p-3.5 rounded-2xl bg-black/40 border border-emerald-500/25 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    {language === 'ru' ? 'Гарантированная скидка (30% – 50%)' : language === 'uz' ? 'Majburiy Chegirma (30% – 50%)' : 'Mandated Discount (30% – 50%)'}
                  </span>
                  <span className="font-black text-emerald-400">{discountPercentage}% OFF</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-stone-400 mb-1">
                      {language === 'ru' ? 'Обычная цена (UZS)' : language === 'uz' ? "Asl Narxi (so'm)" : 'Original Price (UZS)'}
                    </label>
                    <input
                      type="number"
                      step={500}
                      min={1000}
                      required
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-emerald-500/30 rounded-xl bg-[#060C08] text-white"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-stone-400 mb-1">
                      {language === 'ru' ? 'Процент скидки' : language === 'uz' ? 'Chegirma Foizi' : 'Discount %'}
                    </label>
                    <input
                      type="range"
                      min={30}
                      max={50}
                      value={discountPercentage}
                      onChange={(e) => setDiscountPercentage(parseInt(e.target.value))}
                      className="w-full accent-emerald-500 mt-2"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-emerald-500/15">
                  <span className="text-stone-400">
                    {language === 'ru' ? 'Цена для покупателя:' : language === 'uz' ? "Xaridor To'laydigan Narx:" : 'Price for Customer:'}
                  </span>
                  <span className="font-black text-emerald-400 text-sm">
                    {formatUZS(computedDiscountedPrice)}
                  </span>
                </div>
              </div>

              {/* Scheduled Pickup Windows */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-300 mb-1">
                    {language === 'ru' ? 'Начало выдачи' : language === 'uz' ? 'Olib Ketish Boshi' : 'Pickup Start'}
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={pickupStart}
                    onChange={(e) => setPickupStart(e.target.value)}
                    className="w-full p-2 border border-emerald-500/30 rounded-xl bg-[#060C08] text-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-stone-300 mb-1">
                    {language === 'ru' ? 'Конец выдачи' : language === 'uz' ? 'Olib Ketish Yakuni' : 'Pickup End'}
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={pickupEnd}
                    onChange={(e) => setPickupEnd(e.target.value)}
                    className="w-full p-2 border border-emerald-500/30 rounded-xl bg-[#060C08] text-white"
                  />
                </div>
              </div>

              {/* Allergen information */}
              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Информация об аллергенах' : language === 'uz' ? "Allergen Ma'lumotlari" : 'Allergens Disclosures'}{' '}
                  {listingType === 'SURPRISE_BOX' && (
                    <span className="text-amber-400">
                      * ({language === 'ru' ? 'обязательно для бокса' : language === 'uz' ? 'Surprise Box uchun shart' : 'required for Surprise Box'})
                    </span>
                  )}
                </label>
                <input
                  type="text"
                  required={listingType === 'SURPRISE_BOX'}
                  placeholder={
                    language === 'ru'
                      ? 'например: глютен, орехи, молочные продукты'
                      : language === 'uz'
                      ? "masalan: glyuten, yong'oq, sut mahsulotlari bor"
                      : 'e.g. contains gluten, nuts, dairy'
                  }
                  value={allergens}
                  onChange={(e) => setAllergens(e.target.value)}
                  className="w-full px-3 py-2 border border-emerald-500/30 rounded-xl bg-[#060C08] text-white"
                />
              </div>

              {/* Image URL */}
              <div>
                <label className="block font-bold text-stone-300 mb-1">
                  {language === 'ru' ? 'Ссылка на фото (необязательно)' : language === 'uz' ? 'Rasm Havolasi (ixtiyoriy)' : 'Photo URL (optional)'}
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-emerald-500/30 rounded-xl bg-[#060C08] text-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-emerald-500/15">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-emerald-500/30 text-stone-300 font-bold"
                >
                  {language === 'ru' ? 'Отмена' : language === 'uz' ? 'Bekor qilish' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-neon px-5 py-2 rounded-xl text-xs font-black shadow-md disabled:opacity-50"
                >
                  {submitting
                    ? (language === 'ru' ? 'Публикация...' : language === 'uz' ? 'Joylanmoqda...' : 'Publishing...')
                    : (language === 'ru' ? 'Опубликовать' : language === 'uz' ? 'Joylash' : 'Publish Drop')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
