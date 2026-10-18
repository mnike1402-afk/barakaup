'use client';

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Package,
  Calendar,
  Clock,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Trash2,
  Eye,
  EyeOff,
  Percent,
  X,
  UploadCloud,
  ArrowLeft,
  Store,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { sound } from '@/lib/sound';
import { useToast } from '@/context/ToastContext';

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
  pickupStart: string;
  pickupEnd: string;
  expiryDate: string;
  imageUrl?: string;
  allergens?: string;
  dietaryTags?: string;
  status: string;
  createdAt: string;
}

export default function SellerListingsPage() {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const [listings, setListings] = useState<SellerListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [listingType, setListingType] = useState<'STANDARD' | 'SURPRISE_BOX'>('STANDARD');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Bakery');
  const [originalPrice, setOriginalPrice] = useState<number>(30000);
  const [discountPercentage, setDiscountPercentage] = useState<number>(40);
  const [quantity, setQuantity] = useState<number>(5);
  const [allergens, setAllergens] = useState('');
  const [dietaryTags, setDietaryTags] = useState('Halal');
  const [imageUrl, setImageUrl] = useState('');

  // Default pickup times (Today 18:00 - 21:00)
  const todayStr = new Date().toISOString().split('T')[0];
  const [pickupStartHour, setPickupStartHour] = useState('18:00');
  const [pickupEndHour, setPickupEndHour] = useState('21:00');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const discountedPrice = Math.round(originalPrice * (1 - discountPercentage / 100));

  const fetchListings = async () => {
    try {
      const res = await fetch('/api/seller/listings');
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const [repeating, setRepeating] = useState(false);

  const handleRepeatYesterday = async () => {
    setRepeating(true);
    try {
      const res = await fetch('/api/seller/listings/repeat-yesterday', {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        sound.playSuccess();
        toast.success(
          language === 'ru'
            ? `Предложение «${data.listing.title}» продублировано на сегодня!`
            : `«${data.listing.title}» taklifi bugun uchun qayta joylandi!`
        );
        fetchListings();
      } else {
        sound.playPop();
        toast.error(data.error || 'Qayta joylashda xatolik');
      }
    } catch (err: any) {
      sound.playPop();
      toast.error(err.message || 'Server xatosi');
    } finally {
      setRepeating(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'SELLER') {
      fetchListings();
    }
  }, [user]);

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Mandated discount validation
    if (discountPercentage < 30 || discountPercentage > 50) {
      setFormError(
        language === 'ru'
          ? 'Скидка на излишки платформы BarakaUP должна быть строго от 30% до 50%.'
          : 'BarakaUP qoidalariga ko‘ra chegirma qat’iy 30% dan 50% gacha bo‘lishi shart.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const pickupStart = new Date(`${todayStr}T${pickupStartHour}:00`).toISOString();
      const pickupEnd = new Date(`${todayStr}T${pickupEndHour}:00`).toISOString();
      const expiryDate = new Date(`${todayStr}T23:59:59`).toISOString();

      const payload = {
        title,
        description,
        listingType,
        category,
        originalPrice: Number(originalPrice),
        discountPercentage: Number(discountPercentage),
        discountedPrice,
        quantity: Number(quantity),
        pickupStart,
        pickupEnd,
        expiryDate,
        allergens,
        dietaryTags,
        imageUrl:
          imageUrl ||
          (listingType === 'SURPRISE_BOX'
            ? 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
            : 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'),
      };

      const res = await fetch('/api/seller/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to create listing');
      }

      sound.playSuccess();
      toast.success(
        language === 'ru' ? 'Новое предложение успешно опубликовано!' : 'Yangi taklif muvaffaqiyatli joylandi!'
      );
      setIsModalOpen(false);
      resetForm();
      fetchListings();
    } catch (err: any) {
      sound.playPop();
      setFormError(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setOriginalPrice(30000);
    setDiscountPercentage(40);
    setQuantity(5);
    setImageUrl('');
    setAllergens('');
    setFormError(null);
  };

  const toggleStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await fetch(`/api/seller/listings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        sound.playPop();
        fetchListings();
      }
    } catch {
      // ignore
    }
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
  };

  if (!user || user.role !== 'SELLER') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-black text-stone-900">Sotuvchi Huquqi Talab Qilinadi</h2>
        <a href="/login?redirect=/seller/listings" className="btn-accent inline-block text-xs font-black px-6 py-2.5 rounded-2xl shadow-md">
          Kirish
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-stone-900">
      {/* Back button */}
      <a
        href="/seller"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-[#1E3A2F] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSellerDashboard}</span>
      </a>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
            {t.sellerNavListingsCardTitle}
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            Kunlik sotilmagan yangi taomlar va Surprise Box paketlarini 30% dan 50% gacha chegirma bilan joylang.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRepeatYesterday}
            disabled={repeating}
            className="inline-flex items-center gap-1.5 bg-[#E8F0EB] hover:bg-[#d5e5db] text-[#1E3A2F] border border-[#1E3A2F]/20 text-xs font-black px-4 py-2.5 rounded-2xl transition-all shadow-xs disabled:opacity-50"
            title="Kechagi faol taklifni bugun uchun nusxalash"
          >
            <RefreshCw className={`w-4 h-4 ${repeating ? 'animate-spin' : ''}`} />
            <span>
              {repeating
                ? language === 'ru' ? 'Копирование...' : 'Joylanmoqda...'
                : language === 'ru' ? 'Повторить вчерашнее (1 тап)' : 'Kechagini takrorlash (1-tap)'}
            </span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="btn-accent text-xs font-black px-4 py-2.5 rounded-2xl shadow-md flex items-center gap-1.5 w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>{t.sellerAddSurpriseDrop}</span>
          </button>
        </div>
      </div>

      {/* Listings Table / Cards */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 skeleton-pulse rounded-3xl border border-[#E8E3D9]" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-16 foodloop-card card-warm rounded-3xl border border-[#E8E3D9] p-8 space-y-4 bg-white text-stone-900">
          <Store className="w-12 h-12 text-stone-400 mx-auto" />
          <h3 className="font-bold text-base text-stone-800">Hozircha ortiqcha taomlar joylanmagan</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            Birinchi chegirmali taomingizni yoki Surprise Box paketingizni qo&apos;shing va daromadni tiklang.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="btn-accent text-xs font-black px-5 py-2.5 rounded-xl shadow-md"
          >
            Birinchi taklifni yaratish
          </button>
        </div>
      ) : (
        <div className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] shadow-xs overflow-hidden bg-white text-stone-900">
          <div className="divide-y divide-stone-100">
            {listings.map((item) => (
              <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img
                    src={
                      item.imageUrl ||
                      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'
                    }
                    alt={item.title}
                    className="w-16 h-16 rounded-2xl object-cover bg-stone-100 shrink-0 border border-stone-200"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-stone-900">
                        {item.title}
                      </span>
                      <span className="text-[10px] font-black bg-[#C9452A] text-white px-2 py-0.5 rounded-full">
                        -{item.discountPercentage}%
                      </span>
                      {item.listingType === 'SURPRISE_BOX' && (
                        <span className="text-[10px] font-black bg-[#D97706] text-white px-2 py-0.5 rounded-full">
                          Surprise Box 🎁
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-stone-500 flex items-center gap-3">
                      <span>{item.category}</span>
                      <span>•</span>
                      <span>
                        Mavjud: <strong className="text-stone-900">{item.quantity} dona</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Vaqti: {new Date(item.pickupStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} – {new Date(item.pickupEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 justify-between sm:justify-end border-t sm:border-t-0 border-stone-100 pt-3 sm:pt-0">
                  <div className="text-right">
                    <div className="text-base font-black text-[#1E3A2F]">
                      {formatUZS(item.discountedPrice)}
                    </div>
                    <div className="text-[10px] text-stone-400 line-through">
                      {formatUZS(item.originalPrice)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleStatus(item.id, item.status)}
                      className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                        item.status === 'ACTIVE'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-stone-100 text-stone-600'
                      }`}
                      title={item.status === 'ACTIVE' ? 'Sotuvdan to‘xtatish' : 'Sotuvga chiqarish'}
                    >
                      {item.status === 'ACTIVE' ? (
                        <>
                          <Eye className="w-3.5 h-3.5" />
                          <span>Faol</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>To‘xtatilgan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#E8E3D9] p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl text-stone-900">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#C9452A]" />
                <h3 className="font-black text-lg text-stone-900 tracking-tight">
                  {t.sellerAddSurpriseDrop}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-stone-400 hover:text-stone-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 my-3 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateListing} className="space-y-4 text-xs pt-3">
              {/* Type selector */}
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  {language === 'ru' ? 'Тип предложения' : language === 'uz' ? 'Taklif Turi' : 'Listing Type'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setListingType('STANDARD')}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      listingType === 'STANDARD'
                        ? 'btn-accent shadow-xs'
                        : 'border-stone-200 bg-[#FBF9F5] text-stone-700'
                    }`}
                  >
                    {language === 'ru' ? 'Обычное блюдо' : language === 'uz' ? 'Oddiy Taom' : 'Standard Surplus'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setListingType('SURPRISE_BOX')}
                    className={`py-2 rounded-xl font-bold border transition-all ${
                      listingType === 'SURPRISE_BOX'
                        ? 'bg-[#D97706] text-white font-black shadow-xs border-[#D97706]'
                        : 'border-stone-200 bg-[#FBF9F5] text-stone-700'
                    }`}
                  >
                    Surprise Box 🎁
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF9F5] border border-stone-200 text-stone-900 focus:outline-hidden focus:border-[#1E3A2F]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {language === 'ru' ? 'Категория' : language === 'uz' ? 'Kategoriya' : 'Category'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border border-stone-200 rounded-xl p-2 bg-[#FBF9F5] text-stone-900"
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
                  <label className="block font-bold text-stone-700 mb-1">
                    {language === 'ru' ? 'Количество в наличии' : language === 'uz' ? 'Mavjud Soni' : 'Available Stock'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FBF9F5] border border-stone-200 text-stone-900"
                  />
                </div>
              </div>

              {/* Pricing & Mandatory 30-50% discount */}
              <div className="p-3.5 rounded-2xl bg-[#FBF9F5] border border-stone-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">
                    {language === 'ru' ? 'Гарантированная скидка (30% – 50%)' : language === 'uz' ? 'Majburiy Chegirma (30% – 50%)' : 'Mandated Discount (30% – 50%)'}
                  </span>
                  <span className="text-sm font-black text-[#C9452A]">
                    -{discountPercentage}%
                  </span>
                </div>

                <input
                  type="range"
                  min="30"
                  max="50"
                  step="5"
                  value={discountPercentage}
                  onChange={(e) => setDiscountPercentage(parseInt(e.target.value))}
                  className="w-full accent-[#C9452A]"
                />

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-stone-600 font-medium mb-1">
                      {t.cardOriginalPrice} (so&apos;m)
                    </label>
                    <input
                      type="number"
                      required
                      min={1000}
                      step={1000}
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(parseInt(e.target.value) || 0)}
                      className="w-full px-3 py-2 border border-stone-200 rounded-xl bg-white text-stone-900 font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[#1E3A2F] font-bold mb-1">
                      {t.cardDiscountedPrice} (so&apos;m)
                    </label>
                    <div className="w-full px-3 py-2 border border-stone-200 rounded-xl bg-white text-[#1E3A2F] font-black text-sm">
                      {formatUZS(discountedPrice)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pickup Time Window */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {language === 'ru' ? 'Начало выдачи' : language === 'uz' ? 'Olib ketish boshi' : 'Pickup Start'}
                  </label>
                  <input
                    type="time"
                    required
                    value={pickupStartHour}
                    onChange={(e) => setPickupStartHour(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-xl bg-[#FBF9F5] text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {language === 'ru' ? 'Конец выдачи' : language === 'uz' ? 'Olib ketish yakuni' : 'Pickup End'}
                  </label>
                  <input
                    type="time"
                    required
                    value={pickupEndHour}
                    onChange={(e) => setPickupEndHour(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-xl bg-[#FBF9F5] text-stone-900"
                  />
                </div>
              </div>

              {/* Allergens & Dietary */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {t.cardAllergens}
                  </label>
                  <input
                    type="text"
                    placeholder="Yong'oq, kleykovina, sut..."
                    value={allergens}
                    onChange={(e) => setAllergens(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl bg-[#FBF9F5] text-stone-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">
                    {t.cardDietary}
                  </label>
                  <input
                    type="text"
                    placeholder="Halol, Vegetariantlik..."
                    value={dietaryTags}
                    onChange={(e) => setDietaryTags(e.target.value)}
                    className="w-full px-3 py-2 border border-stone-200 rounded-xl bg-[#FBF9F5] text-stone-900"
                  />
                </div>
              </div>

              {/* Image URL */}
              <div>
                <label className="block font-bold text-stone-700 mb-1">
                  Rasm havolasi (ixtiyoriy)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-stone-200 rounded-xl bg-[#FBF9F5] text-stone-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-stone-600 hover:bg-stone-50"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-accent px-5 py-2 rounded-xl text-xs font-black shadow-md disabled:opacity-50"
                >
                  {submitting ? 'Joylanmoqda...' : 'Chop etish ➔'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
