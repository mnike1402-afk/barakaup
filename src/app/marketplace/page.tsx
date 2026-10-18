'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  MapPin,
  Clock,
  Sparkles,
  TrendingDown,
  Star,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Plus,
  Check,
  ShoppingBag,
  Navigation,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useCart } from '@/context/CartContext';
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
    city: string;
    district: string;
    address: string;
    phone?: string;
  };
}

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

  const { addItem, items } = useCart();
  const { isFavorite, toggleFavorite, favoritesCount } = useFavorites();
  const { toast } = useToast();
  const { t, language } = useLanguage();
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

  const fetchListings = useCallback(
    async (overrideSearch?: string) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        const currentQuery = overrideSearch !== undefined ? overrideSearch : search;
        if (currentQuery) params.set('q', currentQuery);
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
    },
    [category, city, district, minDiscount, sort, page, search]
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('skeleton') === '1') {
        setLoading(true);
        return;
      }
      const initialQ = urlParams.get('q');
      if (initialQ && initialQ !== search) {
        setSearch(initialQ);
        fetchListings(initialQ);
        return;
      }
    }
    fetchListings();
  }, [fetchListings, search]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchListings();
  };

  const handleAddToCart = (listing: ListingItem) => {
    sound.playPop();
    addItem(
      {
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
      },
      1
    );
    setAddedId(listing.id);
    toast.success(`${listing.title} • ${t.cardAdded}`);
    setTimeout(() => setAddedId(null), 1500);
  };

  const getQty = (listingId: string) => {
    const item = items.find((i) => i.listingId === listingId);
    return item ? item.quantity : 0;
  };

  const formatUZS = (val: number) => {
    return new Intl.NumberFormat('uz-UZ').format(val) + " so'm";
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

  const displayedListings = category === 'Favorites'
    ? listings.filter((l) => isFavorite(l.id))
    : listings;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Page Title */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold text-[#1E3A2F] uppercase tracking-wider">
          <Sparkles className="w-4 h-4 text-[#C9452A]" />
          <span>{t.heroDiscount}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight">
          {t.categoriesTitle} & {t.popularTitle}
        </h1>
        <p className="text-xs sm:text-sm text-stone-600">
          {t.heroSubtitle}
        </p>
      </div>

      {/* Filter and Search Controls Box */}
      <div className="foodloop-card card-warm rounded-3xl p-4 sm:p-5 shadow-xs space-y-4 border border-[#E8E3D9] bg-white text-stone-900">
        {/* Search Row */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#1E3A2F] absolute left-4 top-3.5" />
            <input
              type="text"
              placeholder={t.heroSearchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-11 pr-4 py-2.5 text-xs rounded-2xl bg-[#FBF9F5] text-stone-900 border border-stone-200 focus:outline-hidden focus:border-[#1E3A2F]"
            />
          </div>
          <button
            type="submit"
            className="btn-accent text-xs font-black px-6 py-2.5 rounded-2xl shadow-sm"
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
                    ? 'bg-[#1E3A2F] text-white border-[#1E3A2F] shadow-sm'
                    : 'bg-[#FBF9F5] border-stone-200 text-stone-700 hover:border-[#1E3A2F]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-stone-100 text-xs">
          {/* City */}
          <div>
            <label htmlFor="marketplace-filter-city" className="block text-stone-600 font-bold mb-1">
              {language === 'ru' ? 'Область / Город' : language === 'uz' ? 'Viloyat / Shahar' : 'Region'}
            </label>
            <select
              id="marketplace-filter-city"
              aria-label={language === 'ru' ? 'Область / Город' : language === 'uz' ? 'Viloyat / Shahar' : 'Region'}
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setDistrict('All Districts');
                setPage(1);
              }}
              className="w-full border border-stone-200 rounded-xl p-2 bg-[#FBF9F5] text-stone-900 font-medium"
            >
              <option value="All">{language === 'ru' ? 'Все области' : language === 'uz' ? 'Barcha hududlar' : 'All Regions'}</option>
              {Object.keys(CITIES_AND_DISTRICTS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* District */}
          <div>
            <label htmlFor="marketplace-filter-district" className="block text-stone-600 font-bold mb-1">
              {language === 'ru' ? 'Район' : language === 'uz' ? 'Tuman' : 'District'}
            </label>
            <select
              id="marketplace-filter-district"
              aria-label={language === 'ru' ? 'Район' : language === 'uz' ? 'Tuman' : 'District'}
              value={district}
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              className="w-full border border-stone-200 rounded-xl p-2 bg-[#FBF9F5] text-stone-900 font-medium"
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
            <label htmlFor="marketplace-filter-discount" className="block text-stone-600 font-bold mb-1">
              {language === 'ru' ? 'Скидка' : language === 'uz' ? 'Chegirma darajasi' : 'Min Discount'}
            </label>
            <select
              id="marketplace-filter-discount"
              aria-label={language === 'ru' ? 'Скидка' : language === 'uz' ? 'Chegirma darajasi' : 'Min Discount'}
              value={minDiscount}
              onChange={(e) => {
                setMinDiscount(e.target.value ? parseInt(e.target.value) : '');
                setPage(1);
              }}
              className="w-full border border-stone-200 rounded-xl p-2 bg-[#FBF9F5] text-stone-900 font-medium"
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
            <label htmlFor="marketplace-filter-sort" className="block text-stone-600 font-bold mb-1">
              {language === 'ru' ? 'Сортировка' : language === 'uz' ? 'Saralash' : 'Sort by'}
            </label>
            <select
              id="marketplace-filter-sort"
              aria-label={language === 'ru' ? 'Сортировка' : language === 'uz' ? 'Saralash' : 'Sort by'}
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full border border-stone-200 rounded-xl p-2 bg-[#FBF9F5] text-stone-900 font-medium"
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
      <div className="flex items-center justify-between text-xs font-semibold text-stone-600">
        <span>
          {language === 'ru'
            ? `Доступно предложений: ${listings.length} (всего ${totalCount})`
            : language === 'uz'
            ? `Mavjud takliflar: ${listings.length} ta (jami ${totalCount})`
            : `Available deals: ${listings.length} (total ${totalCount})`}
        </span>
        <span className="flex items-center gap-1 text-[#1E3A2F] font-bold">
          <MapPin className="w-3.5 h-3.5 text-[#C9452A]" />
          {city} {district !== 'All Districts' ? `• ${district}` : ''}
        </span>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-96 rounded-3xl skeleton-pulse border border-[#E8E3D9]"
            />
          ))}
        </div>
      ) : displayedListings.length === 0 ? (
        <div className="text-center py-16 foodloop-card card-warm rounded-3xl border border-[#E8E3D9] bg-white p-8 space-y-3">
          <AlertCircle className="w-12 h-12 text-[#C9452A] mx-auto" />
          <h3 className="font-bold text-lg text-stone-900">
            {category === 'Favorites'
              ? (language === 'ru' ? 'В избранном пока ничего нет' : language === 'uz' ? 'Sevimlilar ro\'yxati bo\'sh' : 'No favorites yet')
              : (language === 'ru' ? 'Предложений не найдено' : language === 'uz' ? 'Hech qanday taklif topilmadi' : 'No food drops found')}
          </h3>
          <p className="text-xs text-stone-600 max-w-md mx-auto">
            {category === 'Favorites'
              ? (language === 'ru'
                  ? 'Нажмите на иконку сердечка на любом предложении, чтобы сохранить его здесь.'
                  : language === 'uz'
                  ? 'Istalgan taklifdagi yurakcha belgisini bosing va uni shu yerda saqlang.'
                  : 'Click the heart icon on any deal to save it here for fast access.')
              : (language === 'ru'
                  ? 'Попробуйте изменить поисковый запрос или сбросить фильтры.'
                  : language === 'uz'
                  ? 'Qidiruv so\'zini o\'zgartirib ko\'ring yoki filtrlarni tozalang.'
                  : 'Try adjusting your search filters or clearing options.')}
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('All');
              setDistrict('All Districts');
              setMinDiscount('');
            }}
            className="text-xs font-bold text-[#C9452A] hover:underline"
          >
            {language === 'ru' ? 'Сбросить фильтры' : language === 'uz' ? 'Filtrlarni tozalash' : 'Clear filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayedListings.map((listing) => (
            <div
              key={listing.id}
              className="foodloop-card card-warm rounded-3xl border border-[#E8E3D9] shadow-xs flex flex-col overflow-hidden group bg-white hover:shadow-md transition-all"
            >
              {/* Image & Discount Badge */}
              <div className="relative h-48 bg-stone-100 overflow-hidden">
                <img
                  src={
                    listing.imageUrl ||
                    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=75'
                  }
                  alt={listing.title}
                  loading="lazy"
                  width={320}
                  height={192}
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
                        ? 'bg-[#C9452A] text-white border-[#C9452A] shadow-md'
                        : 'bg-white/80 text-stone-600 border-stone-200 hover:text-[#C9452A]'
                    }`}
                    title="Sevimlilarga qo'shish"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFavorite(listing.id) ? 'fill-current' : ''}`} />
                  </button>
                  <div className="badge-discount text-xs flex items-center gap-1 shadow-sm">
                    <TrendingDown className="w-3.5 h-3.5" />
                    <span>-{listing.discountPercentage}%</span>
                  </div>
                </div>

                {listing.listingType === 'SURPRISE_BOX' && (
                  <div className="absolute top-3 left-3 bg-[#D97706] text-white font-black text-[10px] px-2.5 py-1 rounded-full shadow-md z-10">
                    Surprise Box 🎁
                  </div>
                )}

                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between pointer-events-none">
                  <div className="bg-white/90 backdrop-blur-md text-stone-800 text-[10px] font-semibold px-2 py-0.5 rounded-lg flex items-center gap-1 border border-stone-200 shadow-xs">
                    <Clock className="w-3 h-3 text-[#1E3A2F]" />
                    <span>{t.cardPickup}: {formatPickupWindow(listing.pickupStart, listing.pickupEnd)}</span>
                  </div>
                  <PickupCountdown pickupStart={listing.pickupStart} pickupEnd={listing.pickupEnd} compact />
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                    <span className="font-bold text-[#1E3A2F] bg-[#E8F0EB] px-2 py-0.5 rounded-md text-[10px]">
                      {listing.category}
                    </span>
                    <span className="truncate max-w-[140px] flex items-center gap-1 text-[11px] font-medium text-stone-600">
                      <Navigation className="w-3 h-3 text-[#1E3A2F] shrink-0" />
                      {listing.business.district}
                    </span>
                  </div>

                  <a href={`/listing/${listing.id}`}>
                    <h3 className="font-extrabold text-stone-900 text-base group-hover:text-[#1E3A2F] transition-colors line-clamp-1">
                      {listing.title}
                    </h3>
                  </a>

                  <p className="text-xs text-stone-600 line-clamp-2 mt-1">
                    {listing.description}
                  </p>
                </div>

                <div className="border-t border-stone-100 pt-3 space-y-2">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span className="truncate max-w-[150px] font-medium text-stone-700">
                      {listing.business.businessName}
                    </span>
                    <div className="flex items-center gap-1 text-[#D97706] font-bold">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>4.8</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-base font-black text-[#1E3A2F]">
                        {formatUZS(listing.discountedPrice)}
                      </div>
                      <div className="text-[10px] text-stone-600 line-through font-semibold">
                        {formatUZS(listing.originalPrice)}
                      </div>
                    </div>

                    <button
                      onClick={() => handleAddToCart(listing)}
                      className={`text-xs font-black px-4 py-2 rounded-xl transition-all shadow-sm flex items-center gap-1.5 ${
                        addedId === listing.id
                          ? 'bg-[#1E3A2F] text-white'
                          : 'btn-accent'
                      }`}
                    >
                      {addedId === listing.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t.cardAdded}</span>
                        </>
                      ) : getQty(listing.id) > 0 ? (
                        <>
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>+{getQty(listing.id)}</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>{t.cardAddToCart}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-6">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-[#F5F1E9] disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-stone-700 px-3">
            {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="p-2.5 rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-[#F5F1E9] disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
