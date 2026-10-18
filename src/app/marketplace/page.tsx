'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  MapPin,
  TrendingDown,
  Clock,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Filter,
  Navigation,
} from 'lucide-react';
import { formatUZS } from '@/lib/pricing';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useFavorites } from '@/context/FavoritesContext';
import { useToast } from '@/context/ToastContext';
import { logger } from '@/lib/logger';
import { sound } from '@/lib/sound';
import PickupCountdown from '@/components/PickupCountdown';
import { CITIES_AND_DISTRICTS, ANDIJAN_REGION_NAME } from '@/lib/geo';

import { Heart } from 'lucide-react';

interface ListingItem {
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
  imageUrl?: string;
  allergens?: string;
  dietaryTags?: string;
  business: {
    id: string;
    businessName: string;
    category: string;
    city: string;
    district: string;
    address: string;
  };
}

const CATEGORY_KEYS = [
  { key: 'All', labelKey: 'categoryAll' },
  { key: 'Surprise Box', labelKey: 'categoryAll', customLabel: 'Surprise Box 🎁' },
  { key: 'Bakery', labelKey: 'categoryBakery' },
  { key: 'Meals', labelKey: 'categoryMeals' },
  { key: 'Desserts', labelKey: 'categoryBakery', customLabel: 'Shirinliklar' },
  { key: 'Dairy', labelKey: 'categoryDairy' },
  { key: 'Groceries', labelKey: 'categoryFruits', customLabel: 'Meva & Sabzavot' },
];

export default function MarketplacePage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [city, setCity] = useState(ANDIJAN_REGION_NAME);
  const [district, setDistrict] = useState('All Districts');

  const [minDiscount, setMinDiscount] = useState<number | ''>('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const { addItem } = useCart();
  const { t, language } = useLanguage();
  const { isFavorite, toggleFavorite, favoritesCount } = useFavorites();
  const { toast } = useToast();
  const [addedId, setAddedId] = useState<string | null>(null);

  const categoriesList = [
    { key: 'All', label: t.catAll || 'All' },
    { key: 'Favorites', label: `${language === 'ru' ? '❤️ Избранное' : language === 'uz' ? '❤️ Sevimlilar' : '❤️ Favorites'} (${favoritesCount})` },
    { key: 'Surprise Box', label: t.catSurpriseBox || 'Surprise Box 🎁' },
    { key: 'Bakery', label: t.catBakery || 'Bakery' },
    { key: 'Meals', label: t.catMeals || 'Meals' },
    { key: 'Desserts', label: t.catDesserts || 'Desserts' },
    { key: 'Dairy', label: t.catDairy || 'Dairy' },
    { key: 'Groceries', label: t.catGroceries || 'Groceries' },
  ];

  const fetchListings = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (category && category !== 'All' && category !== 'Favorites') params.set('category', category);
      if (city && city !== 'All') params.set('city', city);
      if (district && district !== 'All Districts') params.set('district', district);
      if (minDiscount) params.set('minDiscount', minDiscount.toString());
      if (sort) params.set('sort', sort);
      params.set('page', page.toString());
      params.set('limit', '12');

      const res = await fetch(`/api/listings?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setListings(data.listings || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotalCount(data.pagination?.total || 0);
      }
    } catch (err) {
      logger.error('Failed to fetch marketplace listings', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
  }, [category, city, district, minDiscount, sort, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchListings();
  };

  const handleAddToCart = (listing: ListingItem) => {
    sound.playPop();
    addItem({
      listingId: listing.id,
      title: listing.title,
      originalPrice: listing.originalPrice,
      discountedPrice: listing.discountedPrice,
      discountPercentage: listing.discountPercentage,
      maxAvailable: listing.quantity,
      imageUrl: listing.imageUrl,
      businessId: listing.business.id,
      businessName: listing.business.businessName,
      businessAddress: listing.business.address,
      pickupStart: listing.pickupStart,
      pickupEnd: listing.pickupEnd,
    });
    setAddedId(listing.id);
    toast.success(`${listing.title} • ${t.cardAdded}`);
    setTimeout(() => setAddedId(null), 1500);
  };

  const formatPickupWindow = (startStr: string, endStr: string) => {
    try {
      const s = new Date(startStr);
      const e = new Date(endStr);
      const sHours = s.getHours().toString().padStart(2, '0');
      const sMins = s.getMinutes().toString().padStart(2, '0');
      const eHours = e.getHours().toString().padStart(2, '0');
      const eMins = e.getMinutes().toString().padStart(2, '0');
      return `${sHours}:${sMins} – ${eHours}:${eMins}`;
    } catch {
      return '18:00 – 21:00';
    }
  };

  const displayedListings =
    category === 'Favorites'
      ? listings.filter((l) => isFavorite(l.id))
      : listings;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Title & Slogan */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
          <Sparkles className="w-4 h-4" />
          <span>{t.heroDiscount}</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          {t.categoriesTitle} & {t.popularTitle}
        </h1>
        <p className="text-xs sm:text-sm text-stone-400">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Filter and Search Controls Box */}
      <div className="foodloop-card rounded-3xl p-4 sm:p-5 shadow-xl space-y-4 border border-emerald-500/25">
        {/* Search Row */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-400 absolute left-4 top-3.5" />
            <input
              type="text"
              placeholder={t.heroSearchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-xs rounded-2xl bg-[#060C08] text-white border border-emerald-500/30 focus:outline-hidden focus:border-emerald-400"
            />
          </div>
          <button
            type="submit"
            className="btn-neon text-xs font-black px-6 py-2.5 rounded-2xl shadow-md"
          >
            {t.searchBtn}
          </button>
        </form>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-none">
          {categoriesList.map((cat) => {
            const isSelected = category === cat.key;
            return (
              <button
                key={cat.key}
                onClick={() => {
                  setCategory(cat.key);
                  setPage(1);
                }}
                className={`text-xs px-3.5 py-1.5 rounded-2xl font-bold whitespace-nowrap transition-all border ${
                  isSelected
                    ? 'btn-neon border-emerald-400 shadow-[0_0_12px_rgba(34,197,94,0.35)]'
                    : 'bg-[#060C08] border-emerald-500/20 text-stone-300 hover:border-emerald-500/40'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-emerald-500/15 text-xs">
          {/* City */}
          <div>
            <label className="block text-stone-400 font-bold mb-1">
              {language === 'ru' ? 'Город' : language === 'uz' ? 'Shahar' : 'City'}
            </label>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setDistrict('All Districts');
                setPage(1);
              }}
              className="w-full border border-emerald-500/25 rounded-xl p-2 bg-[#060C08] text-white font-medium"
            >
              <option value="All">{language === 'ru' ? 'Все города' : language === 'uz' ? 'Barcha shaharlar' : 'All Cities'}</option>
              {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label className="block text-stone-400 font-bold mb-1">
              {language === 'ru' ? 'Район' : language === 'uz' ? 'Tuman' : 'District'}
            </label>
            <select
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              className="w-full border border-emerald-500/25 rounded-xl p-2 bg-[#060C08] text-white font-medium"
            >
              {(CITIES_AND_DISTRICTS[city] || ['All Districts']).map((d) => (
                <option key={d} value={d}>
                  {d === 'All Districts'
                    ? (language === 'ru' ? 'Все районы' : language === 'uz' ? 'Barcha tumanlar' : 'All Districts')
                    : d}
                </option>
              ))}
            </select>
          </div>

          {/* Discount */}
          <div>
            <label className="block text-stone-400 font-bold mb-1">
              {language === 'ru' ? 'Скидка' : language === 'uz' ? 'Chegirma darajasi' : 'Min Discount'}
            </label>
            <select
              value={minDiscount}
              onChange={(e) => {
                setMinDiscount(e.target.value ? parseInt(e.target.value) : '');
                setPage(1);
              }}
              className="w-full border border-emerald-500/25 rounded-xl p-2 bg-[#060C08] text-white font-medium"
            >
              <option value="">{language === 'ru' ? 'Любая скидка (30% – 50%)' : language === 'uz' ? 'Barcha chegirmalar (30% – 50%)' : 'All discounts (30% - 50%)'}</option>
              <option value="35">{language === 'ru' ? 'От 35% и выше' : language === 'uz' ? '35% va undan ko\'p' : '35% or more'}</option>
              <option value="40">{language === 'ru' ? 'От 40% и выше' : language === 'uz' ? '40% va undan ko\'p' : '40% or more'}</option>
              <option value="45">{language === 'ru' ? 'От 45% и выше' : language === 'uz' ? '45% va undan ko\'p' : '45% or more'}</option>
              <option value="50">{language === 'ru' ? '50% (Половина стоимости)' : language === 'uz' ? '50% yarim narxiga' : '50% half price'}</option>
            </select>
          </div>

          {/* Sort */}
          <div>
            <label className="block text-stone-400 font-bold mb-1">
              {language === 'ru' ? 'Сортировка' : language === 'uz' ? 'Saralash' : 'Sort by'}
            </label>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full border border-emerald-500/25 rounded-xl p-2 bg-[#060C08] text-white font-medium"
            >
              <option value="newest">{language === 'ru' ? 'Сначала новые' : language === 'uz' ? 'Yangi qo\'shilganlar' : 'Newest drops'}</option>
              <option value="discount">{language === 'ru' ? 'По размеру скидки' : language === 'uz' ? 'Katta chegirma' : 'Highest discount'}</option>
              <option value="price_asc">{language === 'ru' ? 'Сначала недорогие' : language === 'uz' ? 'Narx: Arzondan qimmatga' : 'Price: Low to High'}</option>
              <option value="price_desc">{language === 'ru' ? 'Сначала премиум' : language === 'uz' ? 'Narx: Qimmatdan arzonga' : 'Price: High to Low'}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Header Count */}
      <div className="flex items-center justify-between text-xs font-semibold text-stone-400">
        <span>
          {language === 'ru'
            ? `Доступно предложений: ${listings.length} (всего ${totalCount})`
            : language === 'uz'
            ? `Mavjud takliflar: ${listings.length} ta (jami ${totalCount})`
            : `Available deals: ${listings.length} (total ${totalCount})`}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          {city} {district !== 'All Districts' ? `• ${district}` : ''}
        </span>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-96 rounded-3xl bg-[#0E1811] animate-pulse border border-emerald-500/20"
            />
          ))}
        </div>
      ) : displayedListings.length === 0 ? (
        <div className="text-center py-16 foodloop-card rounded-3xl border border-emerald-500/20 p-8 space-y-3">
          <AlertCircle className="w-12 h-12 text-emerald-400/60 mx-auto" />
          <h3 className="font-bold text-lg text-white">
            {category === 'Favorites'
              ? (language === 'ru' ? 'В избранном пока ничего нет' : language === 'uz' ? 'Sevimlilar ro\'yxati bo\'sh' : 'No favorites yet')
              : (language === 'ru' ? 'Предложений не найдено' : language === 'uz' ? 'Hech qanday taklif topilmadi' : 'No food drops found')}
          </h3>
          <p className="text-xs text-stone-400 max-w-md mx-auto">
            {category === 'Favorites'
              ? (language === 'ru'
                  ? 'Нажмите на иконку сердечка на любом предложении, чтобы сохранить его здесь.'
                  : language === 'uz'
                  ? 'Istalgan taklifdagi yurakcha belgisini bosing va uni shu yerda saqlang.'
                  : 'Click the heart icon on any deal to save it here for fast access.')
              : (language === 'ru'
                  ? 'Попробуйте изменить поисковый запрос или загляните позже, когда заведения выставят вечерние излишки.'
                  : language === 'uz'
                  ? 'Qidiruv so\'zini o\'zgartirib ko\'ring yoki kechroq restoranlar kechki yangi taomlarini qo\'shganda tekshiring.'
                  : 'Try adjusting your search filters or check back later when kitchens release their evening surplus.')}
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDistrict('All Districts');
              setMinDiscount('');
            }}
            className="text-xs font-bold text-emerald-400 hover:underline"
          >
            {language === 'ru' ? 'Сбросить фильтры' : language === 'uz' ? 'Filtrlarni tozalash' : 'Clear filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedListings.map((listing) => (
            <div
              key={listing.id}
              className="foodloop-card rounded-3xl border border-emerald-500/25 shadow-xl flex flex-col overflow-hidden group bg-[#0E1811]"
            >
              {/* Image & Discount Badge */}
              <div className="relative h-48 bg-black/40 overflow-hidden">
                <img
                  src={
                    listing.imageUrl ||
                    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'
                  }
                  alt={listing.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {/* Discount Tag & Favorite Heart */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      toggleFavorite(listing.id);
                    }}
                    className={`p-2 rounded-full backdrop-blur-md border transition-all ${
                      isFavorite(listing.id)
                        ? 'bg-rose-500 text-white border-rose-400 shadow-[0_0_15px_rgba(244,63,94,0.5)]'
                        : 'bg-black/60 text-stone-300 border-white/20 hover:text-rose-400'
                    }`}
                    title="Sevimlilarga qo'shish"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFavorite(listing.id) ? 'fill-current' : ''}`} />
                  </button>
                  <div className="bg-emerald-500 text-stone-950 font-black text-xs px-2.5 py-1 rounded-full shadow-lg flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>-{listing.discountPercentage}%</span>
                  </div>
                </div>

                {listing.listingType === 'SURPRISE_BOX' && (
                  <div className="absolute top-3 left-3 bg-amber-400 text-stone-950 font-black text-[10px] px-2.5 py-1 rounded-full shadow-md z-10">
                    Surprise Box 🎁
                  </div>
                )}

                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <div className="bg-black/80 backdrop-blur-md text-stone-200 text-[10px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-white/10">
                    <Clock className="w-3 h-3 text-emerald-400" />
                    <span>{t.cardPickup}: {formatPickupWindow(listing.pickupStart, listing.pickupEnd)}</span>
                  </div>
                  <PickupCountdown pickupStart={listing.pickupStart} pickupEnd={listing.pickupEnd} compact />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-400 mb-1">
                    <span className="font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 px-2 py-0.5 rounded-md text-[10px]">
                      {listing.category}
                    </span>
                    <span className="truncate max-w-[140px] flex items-center gap-1 text-[11px]">
                      <Navigation className="w-3 h-3 text-emerald-400 shrink-0" />
                      {listing.business.district}
                    </span>
                  </div>

                  <a href={`/listing/${listing.id}`}>
                    <h3 className="font-extrabold text-white text-base group-hover:text-emerald-400 transition-colors line-clamp-1">
                      {listing.title}
                    </h3>
                  </a>

                  <p className="text-xs text-stone-400 line-clamp-2 mt-1">
                    {listing.description}
                  </p>

                  <div className="mt-2 text-[10px] font-bold text-amber-300 bg-amber-950/40 border border-amber-500/30 px-2 py-0.5 rounded-lg inline-block">
                    {listing.quantity <= 3
                      ? (language === 'ru'
                          ? `🔥 Осталось всего ${listing.quantity} шт!`
                          : language === 'uz'
                          ? `🔥 Faqat ${listing.quantity} ta qoldi!`
                          : `🔥 Only ${listing.quantity} left!`)
                      : (language === 'ru'
                          ? `В наличии: ${listing.quantity} порций`
                          : language === 'uz'
                          ? `Mavjud: ${listing.quantity} porsiya`
                          : `In stock: ${listing.quantity} portions`)}
                  </div>
                </div>

                {/* Merchant & Price */}
                <div className="pt-3 border-t border-emerald-500/15 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-stone-400 truncate max-w-[150px]">
                      {listing.business.businessName}
                    </p>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-xs text-stone-500 line-through">
                        {formatUZS(listing.originalPrice)}
                      </span>
                      <span className="text-base font-black text-emerald-400">
                        {formatUZS(listing.discountedPrice)}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleAddToCart(listing)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md ${
                      addedId === listing.id
                        ? 'bg-emerald-600 text-white'
                        : 'btn-neon'
                    }`}
                  >
                    {addedId === listing.id ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.cardAdded}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t.cardAddToCart}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-xl border border-emerald-500/30 text-xs font-bold text-stone-300 bg-[#0E1811] disabled:opacity-40"
          >
            {language === 'ru' ? 'Назад' : language === 'uz' ? 'Oldingi' : 'Previous'}
          </button>
          <span className="text-xs font-medium text-stone-400">
            {language === 'ru' ? `Страница ${page} из ${totalPages}` : language === 'uz' ? `Sahifa ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-4 py-2 rounded-xl border border-emerald-500/30 text-xs font-bold text-stone-300 bg-[#0E1811] disabled:opacity-40"
          >
            {language === 'ru' ? 'Вперед' : language === 'uz' ? 'Keyingi' : 'Next'}
          </button>
        </div>
      )}
    </div>
  );
}
