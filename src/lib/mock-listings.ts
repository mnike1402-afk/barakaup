export interface MockListing {
  id: string;
  businessId: string;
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
  allergens?: string;
  dietaryTags?: string;
  imageUrl?: string;
  status: string;
  business: {
    id: string;
    businessName: string;
    category: string;
    city: string;
    district: string;
    address: string;
    phone?: string;
    isVerified?: boolean;
    bio?: string;
    bannerImage?: string;
    rating?: number;
  };
}

export const FALLBACK_LISTINGS: MockListing[] = [
  {
    id: 'listing-andijan-1',
    businessId: 'biz-andijan-1',
    title: 'Safia Kechki Surprise Box',
    description: 'Bugungi pishiriqlardan 4–6 xil shirin va nordon nonvoychilik mahsulotlari (kruassan, danish, baget). 100% yangi va xavfsiz.',
    listingType: 'SURPRISE_BOX',
    category: 'Surprise Box',
    originalPrice: 80000,
    discountPercentage: 50,
    discountedPrice: 40000,
    quantity: 6,
    pickupStart: new Date(Date.now() + 2 * 3600000).toISOString(),
    pickupEnd: new Date(Date.now() + 5 * 3600000).toISOString(),
    expiryDate: new Date(Date.now() + 24 * 3600000).toISOString(),
    allergens: 'Gluten, Sut, Tuxum, Yong‘oq',
    dietaryTags: 'Halol, Vegetarian',
    imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    status: 'ACTIVE',
    business: {
      id: 'biz-andijan-1',
      businessName: 'Andijon Tandir Nonvoyxonasi',
      category: 'Bakery',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Bobur shoh ko‘chasi 12, Birlik MFY, Andijon',
      phone: '+998742234567',
      isVerified: true,
      bio: 'Andijonning mashhur issiq tandir nonlari, patirlari va kechki pishiriqlari.',
      bannerImage: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
      rating: 4.9,
    },
  },
  {
    id: 'listing-andijan-2',
    businessId: 'biz-andijan-2',
    title: 'Issiq Bodomli Kruassanlar (3 dona)',
    description: 'Yangi pishirilgan sariyog‘li kruassanlar, nozik bodom kremi va shakar kukuni bilan.',
    listingType: 'STANDARD',
    category: 'Bakery',
    originalPrice: 54000,
    discountPercentage: 40,
    discountedPrice: 32400,
    quantity: 4,
    pickupStart: new Date(Date.now() + 1 * 3600000).toISOString(),
    pickupEnd: new Date(Date.now() + 4 * 3600000).toISOString(),
    expiryDate: new Date(Date.now() + 24 * 3600000).toISOString(),
    allergens: 'Gluten, Bodom, Sut, Tuxum',
    dietaryTags: 'Halol, Vegetarian',
    imageUrl: 'https://images.unsplash.com/photo-1623334044303-241021148842?auto=format&fit=crop&w=800&q=80',
    status: 'ACTIVE',
    business: {
      id: 'biz-andijan-2',
      businessName: 'Vodiy Shirinliklari Qandolatchilik',
      category: 'Cafe',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Fitrat ko‘chasi 8, Yangi turmush MFY, Andijon',
      phone: '+998916113344',
      isVerified: true,
      bio: 'Yevropa va milliy shirinliklar, maxsus kofe hamda yangi pishiriqlar.',
      bannerImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      rating: 4.8,
    },
  },
  {
    id: 'listing-andijan-3',
    businessId: 'biz-andijan-3',
    title: 'Andijon Devzira Oshi (Set)',
    description: 'Choyxona devzira palov, achchiq-chuchuk salati va issiq tandir noni bilan birga.',
    listingType: 'STANDARD',
    category: 'Meals',
    originalPrice: 65000,
    discountPercentage: 35,
    discountedPrice: 42250,
    quantity: 5,
    pickupStart: new Date(Date.now() + 1 * 3600000).toISOString(),
    pickupEnd: new Date(Date.now() + 3 * 3600000).toISOString(),
    expiryDate: new Date(Date.now() + 12 * 3600000).toISOString(),
    allergens: 'Mol go‘shti, Piyoz',
    dietaryTags: 'Halol',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    status: 'ACTIVE',
    business: {
      id: 'biz-andijan-3',
      businessName: 'Bobur Osh Markazi',
      category: 'Restaurant',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Bobur shoh ko‘chasi 45, Bobur MFY, Andijon',
      phone: '+998905251122',
      isVerified: true,
      bio: 'Haqiqiy Andijon devzira oshi, sho‘rva va milliy lazzatlar markazi.',
      bannerImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      rating: 4.95,
    },
  },
  {
    id: 'listing-andijan-4',
    businessId: 'biz-andijan-4',
    title: 'Varaqi Somsa va Choy To‘plami',
    description: 'Qatlama xamirdan tayyorlangan mol go‘shtli varaqi somsalar (4 dona) va ko‘k choy.',
    listingType: 'STANDARD',
    category: 'Meals',
    originalPrice: 48000,
    discountPercentage: 40,
    discountedPrice: 28800,
    quantity: 8,
    pickupStart: new Date(Date.now() + 1 * 3600000).toISOString(),
    pickupEnd: new Date(Date.now() + 4 * 3600000).toISOString(),
    expiryDate: new Date(Date.now() + 12 * 3600000).toISOString(),
    allergens: 'Gluten, Mol go‘shti, Piyoz',
    dietaryTags: 'Halol',
    imageUrl: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=800&q=80',
    status: 'ACTIVE',
    business: {
      id: 'biz-andijan-4',
      businessName: 'Asaka Choyxonasi & Milliy Taomlar',
      category: 'Supermarket',
      city: 'Andijon viloyati',
      district: 'Asaka tumani',
      address: 'Asaka markazi 14, Xumo MFY, Asaka',
      phone: '+998934448899',
      isVerified: true,
      bio: 'Asakaning mashhur tandir va varaqi somsasi, shirin choy va milliy taomlari.',
      bannerImage: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
      rating: 4.85,
    },
  },
];
