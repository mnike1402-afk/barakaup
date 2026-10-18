export type Language = 'uz' | 'ru' | 'en';

export interface Translations {
  appName: string;
  appTagline: string;
  announcement: string;
  saveFoodPrompt: string;
  language: string;
  brandTagline: string;
  searchBtn: string;
  
  // Navigation
  navHome: string;
  navDeals: string;
  navMap: string;
  navHowItWorks: string;
  navSafety: string;
  navFoodSafety: string;
  navOrders: string;
  navSellerDashboard: string;
  navAdminConsole: string;
  navSignIn: string;
  navSignUp: string;
  navSignOut: string;
  navCart: string;
  navLanguage: string;
  
  // Hero
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroSearchPlaceholder: string;
  heroSearchButton: string;
  heroMealsRescued: string;
  heroDiscountRange: string;
  heroSafetyPledge: string;
  heroBannerTitle: string;
  heroBannerCta: string;
  heroDiscount: string;
  heroCta: string;
  
  // Categories & Popular
  categoriesTitle: string;
  categoryAll: string;
  categoryBakery: string;
  categoryMeals: string;
  categoryFruits: string;
  categoryDrinks: string;
  categoryDairy: string;
  popularTitle: string;
  popularSubtitle: string;
  popularAll: string;
  
  // Slogans (From reference)
  sloganNature: string;
  sloganNoWaste: string;
  sloganBetterFuture: string;
  ecoTitle: string;
  sloganTitle: string;
  sloganSubtext: string;
  sloganPillEco: string;
  sloganPillQuality: string;
  sloganPillLocal: string;

  // How it works
  howItWorksTitle: string;
  howItWorksSubtitle: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;

  // Safety
  safetyTitle: string;
  safetyDesc: string;
  safetyPoint1: string;
  safetyPoint2: string;
  safetyPoint3: string;
  safetyPoint4: string;
  
  // Categories (old aliases for compatibility)
  catAll: string;
  catSurpriseBox: string;
  catBakery: string;
  catMeals: string;
  catDesserts: string;
  catDairy: string;
  catGroceries: string;
  catDrinks: string;
  
  // Product Card & Details
  cardOff: string;
  cardSurpriseBox: string;
  cardPickupWindow: string;
  cardPickup: string;
  cardToday: string;
  cardAvailableStock: string;
  cardStock: string;
  cardOnlyLeft: string;
  cardPortions: string;
  cardAddToBag: string;
  cardAddToCart: string;
  cardAdded: string;
  cardSavings: string;
  cardOriginalPrice: string;
  cardDiscountedPrice: string;
  cardStoreDistance: string;
  cardRating: string;
  cardAllergens: string;
  cardDietary: string;
  cardSafetyGuarantee: string;
  cardBackToMarketplace: string;
  cardViewDeals: string;
  
  // Cart & Checkout
  cartTitle: string;
  cartEmpty: string;
  cartEmptyDesc: string;
  cartBrowse: string;
  cartEmptyTitle: string;
  cartEmptySubtitle: string;
  cartBrowseButton: string;
  cartReservedItems: string;
  cartItemsTitle: string;
  cartSummary: string;
  cartSummaryTitle: string;
  cartOriginalValue: string;
  cartSurplusSavings: string;
  cartTotal: string;
  cartTotalToPay: string;
  cartSelectPayment: string;
  cartPaymentMethod: string;
  cartOrderButton: string;
  cartMockPayment: string;
  cartMockDesc: string;
  cartClickDesc: string;
  cartPaymeDesc: string;
  cartConfirmAndPay: string;
  cartProcessing: string;
  cartOneMerchantNotice: string;
  
  // Orders
  ordersTitle: string;
  ordersSubtitle: string;
  ordersTabAll: string;
  ordersTabActive: string;
  ordersTabCompleted: string;
  orderConfirmed: string;
  orderCollected: string;
  orderCancelled: string;
  pickupCodeTitle: string;
  pickupShowMerchant: string;
  pickupLocationTitle: string;
  orderPickupCodeTitle: string;
  orderShowAtPickup: string;
  orderCopyCode: string;
  orderCopied: string;
  orderStatusTitle: string;
  orderStepConfirmed: string;
  orderStepReady: string;
  orderStepCollected: string;
  orderLocationTitle: string;
  orderReceiptTitle: string;
  orderCancelButton: string;
  orderCancelling: string;
  orderCannotCancel: string;
  
  // Map
  mapTitle: string;
  mapSubtitle: string;
  mapNearbyStores: string;
  mapSelectStore: string;
  mapDirections: string;
  
  // Seller & Admin
  pickupVerifyTitle: string;
  sellerVerifyTitle: string;
  sellerVerifyInputPlaceholder: string;
  sellerVerifyButton: string;
  sellerVerifying: string;
  sellerAddSurpriseDrop: string;
  adminTitle: string;
  
  // Auth & Profile
  navProfile: string;
  authSignInTitle: string;
  authSignUpTitle: string;
  authSignInSubtitle: string;
  authSignUpSubtitle: string;
  authEmail: string;
  authPassword: string;
  authName: string;
  authPhone: string;
  authRoleCustomer: string;
  authRoleSeller: string;
  authSellerManagerName: string;
  authStoreName: string;
  authCategory: string;
  authCity: string;
  authDistrict: string;
  authAddress: string;
  authDemoQuickTitle: string;
  authCustomerDemo: string;
  authSellerDemo: string;
  authAdminDemo: string;
  authNoAccount: string;
  authHaveAccount: string;
  authSigningIn: string;
  authSigningUp: string;
  authSignInBtn: string;
  authSignUpBtn: string;

  // Additional Seller & Order Keys
  sellerOrdersTitle: string;
  sellerOrdersSubtitle: string;
  sellerDeskSubtitle: string;
  sellerTabAll: string;
  sellerTabConfirmed: string;
  sellerTabReady: string;
  sellerTabCollected: string;
  sellerTabCancelled: string;
  sellerMarkReadyBtn: string;
  sellerVerifyPickupCodeBtn: string;
  sellerNoOrdersFound: string;
  sellerNoOrdersFoundDesc: string;
  backToSellerDashboard: string;
  sellerKpiRevenue: string;
  sellerKpiRevenueSub: string;
  sellerKpiMeals: string;
  sellerKpiMealsSub: string;
  sellerKpiPending: string;
  sellerKpiPendingSub: string;
  sellerKpiActive: string;
  sellerKpiActiveSub: string;
  sellerQuickDeskTitle: string;
  sellerQuickDeskSubtitle: string;
  sellerNavOrdersCardTitle: string;
  sellerNavOrdersCardDesc: string;
  sellerNavListingsCardTitle: string;
  sellerNavListingsCardDesc: string;
  sellerNavProfileCardTitle: string;
  sellerNavProfileCardDesc: string;
  sellerProfileTitle: string;
  sellerProfileSubtitle: string;
  sellerSavedSuccess: string;
  sellerSaveBtn: string;
  sellerSavingBtn: string;
  sellerBioLabel: string;
  orderDetailsBtn: string;
  orderNoOrders: string;
  orderLoginPrompt: string;
  orderLoginDesc: string;
  orderBackToOrders: string;
  orderNotFound: string;
  orderCopiedNotification: string;
  orderConfirmCancelDialog: string;
}

export const translations: Record<Language, Translations> = {
  uz: {
    appName: "BarakaUP",
    appTagline: "Ortiqcha emas — imkoniyat!",
    announcement: "O'zbekistonda xavfsiz va mazali ortiqcha taomlarni 30% dan 50% gacha chegirmada xarid qiling!",
    saveFoodPrompt: "Tabiat uchun yaxshiroq tanlov!",
    language: "Tilni tanlang",
    brandTagline: "Ortiqcha emas — imkoniyat",
    searchBtn: "Qidirish",
    
    navHome: "Bosh sahifa",
    navDeals: "Takliflar",
    navMap: "Do'konlar xaritasi",
    navHowItWorks: "Qanday ishlaydi?",
    navSafety: "Xavfsizlik kafolati",
    navFoodSafety: "Oziq-ovqat xavfsizligi",
    navOrders: "Buyurtmalarim",
    navSellerDashboard: "Sotuvchi paneli",
    navAdminConsole: "Admin boshqaruvi",
    navSignIn: "Kirish",
    navSignUp: "Ro'yxatdan o'tish",
    navSignOut: "Chiqish",
    navCart: "Savatcha",
    navLanguage: "Til",
    
    heroBadge: "O'ZBEKISTON OZIQ-OVQAT ISROFGA QARSHI HARAKATI",
    heroTitle: "Yaxshi taomlar Isrof bo'lmasin!",
    heroHighlight: "30% dan 50% gacha chegirmada.",
    heroSubtitle: "Toshkentdagi eng sara restoran, novvoyxona va do'konlardan yangi ortiqcha taomlarni 50% gacha arzon oling va tabiatni asrang.",
    heroSearchPlaceholder: "Mahsulot, do'kon yoki taom qidirish...",
    heroSearchButton: "Takliflarni ko'rish",
    heroMealsRescued: "Qutqarilgan taomlar",
    heroDiscountRange: "Kafolatlangan chegirma",
    heroSafetyPledge: "Xavfsizlik kafolati",
    heroBannerTitle: "Bugungi chegirmalar 50% gacha",
    heroBannerCta: "Ko'rish ➔",
    heroDiscount: "Bugungi chegirmalar 50% gacha",
    heroCta: "Takliflarni ko'rish",
    
    categoriesTitle: "Kategoriyalar",
    categoryAll: "Barchasi",
    categoryBakery: "Non va pishiriq",
    categoryMeals: "Tayyor ovqat",
    categoryFruits: "Meva-sabzavot",
    categoryDrinks: "Ichimliklar",
    categoryDairy: "Sut mahsulotlari",
    popularTitle: "Eng mashhur mahsulotlar",
    popularSubtitle: "Toshkentda hozir mavjud",
    popularAll: "Barchasini ko'rish",
    
    sloganNature: "Tabiat uchun yaxshiroq tanlov!",
    sloganNoWaste: "Yaxshi taomlar Isrof bo'lmasin!",
    sloganBetterFuture: "Birga yaxshiroq kelajak sari!",
    ecoTitle: "TABIAT UCHUN YAXSHIROQ TANLOV",
    sloganTitle: "Yaxshi taomlar Isrof bo'lmasin!",
    sloganSubtext: "Ortiqcha emas — imkoniyat. Tejamkorlik, sifatli mahsulotlar va mahalliy do'konlar.",
    sloganPillEco: "Tejamkor",
    sloganPillQuality: "Sifatli mahsulotlar",
    sloganPillLocal: "Mahalliy do'konlar",

    howItWorksTitle: "BarakaUP qanday ishlaydi?",
    howItWorksSubtitle: "Oddiy 3 bosqich",
    step1Title: "Ortiqcha taomlarni toping",
    step1Desc: "Toshkentdagi do'kon va restoranlardan 30%–50% chegirmali yangi taomlarni tanlang.",
    step2Title: "Xavfsiz buyurtma bering",
    step2Desc: "Click, Payme yoki test to'lov orqali band qiling va 6 xonali maxsus kodni oling.",
    step3Title: "Do'kondan olib keting",
    step3Desc: "Belgilangan vaqtda do'konga boring, kodni ko'rsatib issiq taomingizni oling.",

    safetyTitle: "BarakaUP Oziq-ovqat Xavfsizligi Standarti",
    safetyDesc: "Biz hech qachon mijozlar dasturxonidan qaytgan ovqatlarni ro'yxatga kiritmaymiz. Faqat oshxonada tayyorlangan va sotilmagan toza, xavfsiz ortiqcha taomlar taqdim etiladi.",
    safetyPoint1: "Aniq allergen va tarkib ma'lumotlari",
    safetyPoint2: "Qat'iy olib ketish vaqti va yaroqlilik muddati",
    safetyPoint3: "Faqat litsenziyali rasmiy oshxonalar",
    safetyPoint4: "Bir martalik shifrlangan qabul kodi",

    catAll: "Barchasi",
    catSurpriseBox: "Surprise Box 🎁",
    catBakery: "Non va pishiriq",
    catMeals: "Tayyor ovqat",
    catDesserts: "Shirinliklar",
    catDairy: "Sut mahsulotlari",
    catGroceries: "Meva-sabzavot",
    catDrinks: "Ichimliklar",
    
    cardOff: "gacha chegirma",
    cardSurpriseBox: "Surprise Box 🎁",
    cardPickupWindow: "Olib ketish vaqti",
    cardPickup: "Olib ketish",
    cardToday: "Bugun",
    cardAvailableStock: "Mavjud soni",
    cardStock: "Mavjud",
    cardOnlyLeft: "Faqat qoldi",
    cardPortions: "ta",
    cardAddToBag: "Savatchaga qo'shish",
    cardAddToCart: "Savatchaga qo'shish",
    cardAdded: "Qo'shildi!",
    cardSavings: "Tejamkorlik",
    cardOriginalPrice: "Asl narxi",
    cardDiscountedPrice: "Chegirma narxi",
    cardStoreDistance: "km uzoqlikda",
    cardRating: "Baholash",
    cardAllergens: "Allergen ma'lumotlari",
    cardDietary: "Xususiyatlari",
    cardSafetyGuarantee: "100% xavfsiz va yangi, iste'mol qilinmagan oshxona ortig'i",
    cardBackToMarketplace: "Takliflarga qaytish",
    cardViewDeals: "Takliflarni ko'rish",
    
    cartTitle: "Savat",
    cartEmpty: "Savatchangiz bo'sh",
    cartEmptyDesc: "Toshkentdagi do'konlardan chegirmali takliflarni savatchaga qo'shing.",
    cartBrowse: "Taomlarni kashf eting",
    cartEmptyTitle: "Savatchangiz bo'sh",
    cartEmptySubtitle: "Toshkentdagi do'konlardan chegirmali takliflarni savatchaga qo'shing.",
    cartBrowseButton: "Taomlarni kashf eting",
    cartReservedItems: "Band qilingan taomlar",
    cartItemsTitle: "Savatdagi mahsulotlar",
    cartSummary: "Buyurtma hisobi",
    cartSummaryTitle: "Buyurtma hisobi",
    cartOriginalValue: "Umumiy qiymati",
    cartSurplusSavings: "Chegirma tejamkorligi",
    cartTotal: "Jami to'lov",
    cartTotalToPay: "Jami to'lov",
    cartSelectPayment: "To'lov usulini tanlang",
    cartPaymentMethod: "To'lov usuli",
    cartOrderButton: "Buyurtma berish ➔",
    cartMockPayment: "Sinov to'lov tizimi (Test rejim)",
    cartMockDesc: "Hech qanday karta talab qilinmaydi, darhol tasdiqlanadi",
    cartClickDesc: "Click to'lov tizimi orqali to'lash",
    cartPaymeDesc: "Payme to'lov tizimi orqali to'lash",
    cartConfirmAndPay: "To'lash va band qilish",
    cartProcessing: "Band qilinmoqda...",
    cartOneMerchantNotice: "Har bir buyurtma bitta do'kondan bo'lishi kerak.",
    
    ordersTitle: "Buyurtmalarim",
    ordersSubtitle: "Do'konga borganingizda ushbu qabul kodlarini ko'rsating",
    ordersTabAll: "Barchasi",
    ordersTabActive: "Faol",
    ordersTabCompleted: "Tugallangan",
    orderConfirmed: "Buyurtma tasdiqlandi! 🥗",
    orderCollected: "Buyurtma olib ketildi! 🎉",
    orderCancelled: "Buyurtma bekor qilindi",
    pickupCodeTitle: "OLIB KETISH KODI",
    pickupShowMerchant: "Do'konga borganingizda sotuvchiga ushbu kodni ko'rsating:",
    pickupLocationTitle: "Olib ketish manzili",
    orderPickupCodeTitle: "MAXSUS OLIB KETISH KODI",
    orderShowAtPickup: "Do'konga kelganda ushbu kodni ko'rsating:",
    orderCopyCode: "Kodni nusxalash",
    orderCopied: "Nusxalandi!",
    orderStatusTitle: "Buyurtma holati",
    orderStepConfirmed: "Tasdiqlangan",
    orderStepReady: "Olib ketishga tayyor",
    orderStepCollected: "Olib ketilgan",
    orderLocationTitle: "Do'kon manzili va vaqti",
    orderReceiptTitle: "Buyurtma cheki",
    orderCancelButton: "Buyurtmani bekor qilish",
    orderCancelling: "Bekor qilinmoqda...",
    orderCannotCancel: "Olib ketish vaqti boshlangandan so'ng bekor qilib bo'lmaydi.",
    
    mapTitle: "Do'konlar xaritasi",
    mapSubtitle: "Yaqin atrofdagi hamkor oshxona va do'konlarni toping",
    mapNearbyStores: "Yaqin atrofdagi do'konlar",
    mapSelectStore: "Do'konni tanlang",
    mapDirections: "Yo'nalishni ochish",
    
    pickupVerifyTitle: "Kodni tekshirish",
    sellerVerifyTitle: "Xaridorning olib ketish kodini tekshirish",
    sellerVerifyInputPlaceholder: "BUP-XXXX kodini kiriting",
    sellerVerifyButton: "Kodni tasdiqlash",
    sellerVerifying: "Tekshirilmoqda...",
    sellerAddSurpriseDrop: "Yangi ortiqcha taom qo'shish",
    adminTitle: "BarakaUP Ma'muriyat Konsoli",

    navProfile: "Profil",
    authSignInTitle: "BarakaUP Profiliga Kirish",
    authSignUpTitle: "BarakaUP Ro'yxatdan O'tish",
    authSignInSubtitle: "Olib ketish kodlari va maxsus chegirmalarni ko'rish uchun hisobingizga kiring.",
    authSignUpSubtitle: "Ortiqcha taomlarni tejab oling yoki o'z do'koningizni platformaga ulang.",
    authEmail: "Email Manzil",
    authPassword: "Parol",
    authName: "Ism va Familiya",
    authPhone: "Telefon Raqam",
    authRoleCustomer: "Men Xaridorman",
    authRoleSeller: "Oshxona / Novvoy",
    authSellerManagerName: "Menejer yoki mas'ul shaxs ismi",
    authStoreName: "Do'kon yoki Kafe Nomi",
    authCategory: "Kategoriya",
    authCity: "Shahar",
    authDistrict: "Tuman",
    authAddress: "Aniq Manzil",
    authDemoQuickTitle: "1-Bosish bilan Demo Hisoblar",
    authCustomerDemo: "Xaridor",
    authSellerDemo: "Safia Novvoy",
    authAdminDemo: "Admin",
    authNoAccount: "Hisobingiz yo'qmi?",
    authHaveAccount: "Allaqachon hisobingiz bormi?",
    authSigningIn: "Kirilmoqda...",
    authSigningUp: "Hisob ochilmoqda...",
    authSignInBtn: "Tizimga Kirish",
    authSignUpBtn: "Ro'yxatdan O'tish",

    sellerOrdersTitle: "Buyurtmalarni Bajarish va Qabulni Tasdiqlash",
    sellerOrdersSubtitle: "Ortiqcha taom buyurtmalarini tayyorlang va xaridorlarning 6 xonali maxsus kodlarini tasdiqlang.",
    sellerDeskSubtitle: "Xaridor tashrif buyurganda kodni so'rang (masalan: BUP-XXXX) va tasdiqlang.",
    sellerTabAll: "Barchasi",
    sellerTabConfirmed: "Tasdiqlangan",
    sellerTabReady: "Olib ketishga tayyor",
    sellerTabCollected: "Olib ketilgan",
    sellerTabCancelled: "Bekor qilingan",
    sellerMarkReadyBtn: "Tayyor holatga o'tkazish",
    sellerVerifyPickupCodeBtn: "Kodni tekshirish",
    sellerNoOrdersFound: "Buyurtmalar topilmadi",
    sellerNoOrdersFoundDesc: "Tanlangan holatda hozircha buyurtmalar yo'q.",
    backToSellerDashboard: "Sotuvchi paneliga qaytish",
    sellerKpiRevenue: "Qayta Tiklangan Daromad",
    sellerKpiRevenueSub: "Ortiqcha taomlardan olingan tushum",
    sellerKpiMeals: "Qutqarilgan Porsiyalar",
    sellerKpiMealsSub: "Isrof bo'lishdan saqlab qolingan",
    sellerKpiPending: "Kutilayotgan Buyurtmalar",
    sellerKpiPendingSub: "Bugungi olib ketish uchun tayyor",
    sellerKpiActive: "Faol Takliflar",
    sellerKpiActiveSub: "porsiya sotuvda",
    sellerQuickDeskTitle: "Olib Ketish Kodini Tekshirish Shoxobchasi",
    sellerQuickDeskSubtitle: "Xaridor do'konga kelganda 6 xonali maxsus kodini so'rang va taomni topshiring.",
    sellerNavOrdersCardTitle: "Buyurtmalar Ro'yxati",
    sellerNavOrdersCardDesc: "Bugungi buyurtmalarni ko'rish, tayyor holatga o'tkazish va kodlarni tasdiqlash.",
    sellerNavListingsCardTitle: "Ortiqcha Taomlar Ombori",
    sellerNavListingsCardDesc: "Kunlik yangi taomlar va Surprise Box paketlarini 30% dan 50% gacha chegirma bilan joylang.",
    sellerNavProfileCardTitle: "Do'kon Ma'lumotlari",
    sellerNavProfileCardDesc: "Do'kon manzili, ish vaqti, Toshkent shahridagi tuman va telefon raqamini tahrirlang.",
    sellerProfileTitle: "Do'kon Ma'lumotlari Sozlamalari",
    sellerProfileSubtitle: "Xaridorlar uchun do'kon manzili va aloqa telefonini doimo yangilab boring.",
    sellerSavedSuccess: "Ma'lumotlar muvaffaqiyatli saqlandi!",
    sellerSaveBtn: "O'zgarishlarni Saqlash",
    sellerSavingBtn: "Saqlanmoqda...",
    sellerBioLabel: "Do'kon Haqida Qisqacha",
    orderDetailsBtn: "Tafsilotlar",
    orderNoOrders: "Hozircha buyurtmalar yo'q",
    orderLoginPrompt: "Buyurtmalarni ko'rish uchun kiring",
    orderLoginDesc: "Olib ketish kodlari va buyurtmalar tarixini ko'rish uchun profilingizga kiring.",
    orderBackToOrders: "Buyurtmalar ro'yxatiga qaytish",
    orderNotFound: "Buyurtma topilmadi",
    orderCopiedNotification: "Kod nusxalandi!",
    orderConfirmCancelDialog: "Haqiqatan ham buyurtmani bekor qilmoqchimisiz? Taom zaxiraga qaytariladi.",
  },
  ru: {
    appName: "BarakaUP",
    appTagline: "Не выбрасывай — сберегай!",
    announcement: "Спасайте вкусную и свежую еду в Узбекистане со скидками от 30% до 50%!",
    saveFoodPrompt: "Лучший выбор для природы!",
    language: "Выберите язык",
    brandTagline: "Не выбрасывай — сберегай",
    searchBtn: "Поиск",
    
    navHome: "Главная",
    navDeals: "Предложения",
    navMap: "Карта заведений",
    navHowItWorks: "Как это работает",
    navSafety: "Безопасность",
    navFoodSafety: "Безопасность еды",
    navOrders: "Мои заказы",
    navSellerDashboard: "Кабинет продавца",
    navAdminConsole: "Админ-панель",
    navSignIn: "Войти",
    navSignUp: "Регистрация",
    navSignOut: "Выйти",
    navCart: "Корзина",
    navLanguage: "Язык",
    
    heroBadge: "ДВИЖЕНИЕ ПРОТИВ ПИЩЕВЫХ ОТХОДОВ В УЗБЕКИСТАНЕ",
    heroTitle: "Вкусная еда не должна пропадать!",
    heroHighlight: "от 30% до 50%. Без потерь.",
    heroSubtitle: "Популярные рестораны, пекарни и кафе Ташкента продают свежие нетронутые излишки и Сюрприз-Боксы по сниженным ценам.",
    heroSearchPlaceholder: "Поиск продукта, заведения или блюда...",
    heroSearchButton: "Найти блюда",
    heroMealsRescued: "Спасено порций",
    heroDiscountRange: "Гарантия скидки",
    heroSafetyPledge: "Безопасность 100%",
    heroBannerTitle: "Скидки сегодня до 50%",
    heroBannerCta: "Смотреть ➔",
    heroDiscount: "Скидки сегодня до 50%",
    heroCta: "Посмотреть блюда",
    
    categoriesTitle: "Категории",
    categoryAll: "Все",
    categoryBakery: "Хлеб и выпечка",
    categoryMeals: "Готовые блюда",
    categoryFruits: "Овощи и фрукты",
    categoryDrinks: "Напитки",
    categoryDairy: "Молочные продукты",
    popularTitle: "Самые популярные блюда",
    popularSubtitle: "Доступно прямо сейчас в Ташкенте",
    popularAll: "Смотреть все",
    
    sloganNature: "Лучший выбор для природы!",
    sloganNoWaste: "Вкусная еда не должна пропадать!",
    sloganBetterFuture: "Вместе к лучшему будущему!",
    ecoTitle: "ЛУЧШИЙ ВЫБОР ДЛЯ ПРИРОДЫ",
    sloganTitle: "Вкусная еда не должна пропадать!",
    sloganSubtext: "Не выбрасывай — сберегай. Экономия, качественные продукты и локальные заведения.",
    sloganPillEco: "Экономно",
    sloganPillQuality: "Качественные блюда",
    sloganPillLocal: "Местные заведения",

    howItWorksTitle: "Как работает BarakaUP?",
    howItWorksSubtitle: "Простые 3 шага",
    step1Title: "Выберите излишки",
    step1Desc: "Найдите свежие блюда со скидкой 30%–50% в ресторанах и пекарнях Ташкента.",
    step2Title: "Оплатите онлайн",
    step2Desc: "Оплатите через Click, Payme или тестовый шлюз и мгновенно получите код самовывоза.",
    step3Title: "Заберите заказ",
    step3Desc: "Придите в заведение в указанное время, покажите код сотруднику и заберите заказ.",

    safetyTitle: "Стандарт Безопасности Еды BarakaUP",
    safetyDesc: "Мы никогда не выставляем блюда, подававшиеся на столы гостям. Только свежеприготовленные и нераспроданные порции прямо из сертифицированных кухонь.",
    safetyPoint1: "Прозрачная маркировка аллергенов",
    safetyPoint2: "Четкие интервалы самовывоза и сроки годности",
    safetyPoint3: "Только проверенные лицензированные кухни",
    safetyPoint4: "Одноразовый криптографический код выдачи",

    catAll: "Все",
    catSurpriseBox: "Сюрприз-Бокс 🎁",
    catBakery: "Хлеб и выпечка",
    catMeals: "Готовые блюда",
    catDesserts: "Десерты и сладости",
    catDairy: "Молочные продукты",
    catGroceries: "Овощи и фрукты",
    catDrinks: "Напитки",
    
    cardOff: "скидка",
    cardSurpriseBox: "Сюрприз-Бокс 🎁",
    cardPickupWindow: "Время самовывоза",
    cardPickup: "Самовывоз",
    cardToday: "Сегодня",
    cardAvailableStock: "В наличии",
    cardStock: "В наличии",
    cardOnlyLeft: "Осталось всего",
    cardPortions: "шт.",
    cardAddToBag: "В корзину",
    cardAddToCart: "В корзину",
    cardAdded: "Добавлено!",
    cardSavings: "Экономия",
    cardOriginalPrice: "Обычная цена",
    cardDiscountedPrice: "Цена со скидкой",
    cardStoreDistance: "км от вас",
    cardRating: "Рейтинг",
    cardAllergens: "Информация об аллергенах",
    cardDietary: "Особенности",
    cardSafetyGuarantee: "100% свежие излишки с кухни, никогда не подававшиеся на столы",
    cardBackToMarketplace: "Назад к предложениям",
    cardViewDeals: "Посмотреть блюда",
    
    cartTitle: "Корзина",
    cartEmpty: "Ваша корзина пуста",
    cartEmptyDesc: "Добавьте излишки еды или Сюрприз-Боксы от заведений Ташкента.",
    cartBrowse: "Выбрать блюда",
    cartEmptyTitle: "Ваша корзина пуста",
    cartEmptySubtitle: "Добавьте излишки еды или Сюрприз-Боксы от заведений Ташкента.",
    cartBrowseButton: "Выбрать блюда",
    cartReservedItems: "Выбранные позиции",
    cartItemsTitle: "Товары в корзине",
    cartSummary: "Сумма заказа",
    cartSummaryTitle: "Сумма заказа",
    cartOriginalValue: "Исходная стоимость",
    cartSurplusSavings: "Ваша экономия",
    cartTotal: "Итого к оплате",
    cartTotalToPay: "Итого к оплате",
    cartSelectPayment: "Способ оплаты",
    cartPaymentMethod: "Способ оплаты",
    cartOrderButton: "Оформить заказ ➔",
    cartMockPayment: "Тестовая оплата (Разработка)",
    cartMockDesc: "Мгновенное подтверждение без ввода карты",
    cartClickDesc: "Оплата картой через Click Uzbekistan",
    cartPaymeDesc: "Оплата картой через Payme Uzbekistan",
    cartConfirmAndPay: "Оплатить и забронировать",
    cartProcessing: "Бронирование...",
    cartOneMerchantNotice: "Заказ самовывоза должен быть из одного заведения.",
    
    ordersTitle: "Мои заказы",
    ordersSubtitle: "Покажите эти коды при получении заказа в заведении",
    ordersTabAll: "Все",
    ordersTabActive: "Активные",
    ordersTabCompleted: "Завершенные",
    orderConfirmed: "Заказ подтвержден! 🥗",
    orderCollected: "Заказ выдан! 🎉",
    orderCancelled: "Заказ отменен",
    pickupCodeTitle: "КОД САМОВЫВОЗА",
    pickupShowMerchant: "Покажите этот код сотруднику при получении:",
    pickupLocationTitle: "Адрес самовывоза",
    orderPickupCodeTitle: "ВАШ КОД САМОВЫВОЗА",
    orderShowAtPickup: "Покажите этот код сотруднику при получении:",
    orderCopyCode: "Скопировать код",
    orderCopied: "Скопировано!",
    orderStatusTitle: "Статус заказа",
    orderStepConfirmed: "Подтвержден",
    orderStepReady: "Готов к выдаче",
    orderStepCollected: "Получен",
    orderLocationTitle: "Где и когда забрать",
    orderReceiptTitle: "Чек заказа",
    orderCancelButton: "Отменить заказ",
    orderCancelling: "Отмена...",
    orderCannotCancel: "Отмена невозможна после начала времени самовывоза.",
    
    mapTitle: "Карта заведений",
    mapSubtitle: "Находите заведения с излишками рядом с вами",
    mapNearbyStores: "Заведения поблизости",
    mapSelectStore: "Выберите заведение",
    mapDirections: "Маршрут",
    
    pickupVerifyTitle: "Проверить код",
    sellerVerifyTitle: "Проверка кода самовывоза",
    sellerVerifyInputPlaceholder: "Введите BUP-XXXX",
    sellerVerifyButton: "Подтвердить выдачу",
    sellerVerifying: "Проверка...",
    sellerAddSurpriseDrop: "Добавить излишки еды",
    adminTitle: "Панель администратора BarakaUP",

    navProfile: "Профиль",
    authSignInTitle: "Вход в аккаунт BarakaUP",
    authSignUpTitle: "Регистрация в BarakaUP",
    authSignInSubtitle: "Войдите, чтобы получать коды самовывоза и персональные скидки.",
    authSignUpSubtitle: "Спасайте вкусную еду с выгодой или подключите ваше заведение к платформе.",
    authEmail: "Электронная почта",
    authPassword: "Пароль",
    authName: "Имя и фамилия",
    authPhone: "Номер телефона",
    authRoleCustomer: "Я покупатель",
    authRoleSeller: "Ресторан / Пекарня",
    authSellerManagerName: "Имя управляющего или менеджера",
    authStoreName: "Название заведения или магазина",
    authCategory: "Категория",
    authCity: "Город",
    authDistrict: "Район",
    authAddress: "Точный адрес",
    authDemoQuickTitle: "Быстрый вход в Demo-аккаунты",
    authCustomerDemo: "Покупатель",
    authSellerDemo: "Пекарня Safia",
    authAdminDemo: "Админ",
    authNoAccount: "Ещё нет аккаунта?",
    authHaveAccount: "Уже зарегистрированы?",
    authSigningIn: "Вход...",
    authSigningUp: "Создание аккаунта...",
    authSignInBtn: "Войти в систему",
    authSignUpBtn: "Зарегистрироваться",

    sellerOrdersTitle: "Выдача заказов и подтверждение кодов",
    sellerOrdersSubtitle: "Подготавливайте заказы излишков и подтверждайте 6-значные коды покупателей.",
    sellerDeskSubtitle: "При визите покупателя запросите код (например: BUP-XXXX) и подтвердите.",
    sellerTabAll: "Все",
    sellerTabConfirmed: "Подтверждённые",
    sellerTabReady: "Готовы к выдаче",
    sellerTabCollected: "Выдано",
    sellerTabCancelled: "Отменённые",
    sellerMarkReadyBtn: "Отметить готовым к выдаче",
    sellerVerifyPickupCodeBtn: "Проверить код",
    sellerNoOrdersFound: "Заказов не найдено",
    sellerNoOrdersFoundDesc: "В выбранном статусе пока нет заказов.",
    backToSellerDashboard: "Назад в панель продавца",
    sellerKpiRevenue: "Возвращённая выручка",
    sellerKpiRevenueSub: "Выручка от спасения излишков",
    sellerKpiMeals: "Спасённые порции",
    sellerKpiMealsSub: "Спасено от списания и утилизации",
    sellerKpiPending: "Ожидающие выдачи",
    sellerKpiPendingSub: "Готовы к выдаче на сегодня",
    sellerKpiActive: "Активные предложения",
    sellerKpiActiveSub: "порций в наличии",
    sellerQuickDeskTitle: "Быстрая выдача по коду",
    sellerQuickDeskSubtitle: "Когда покупатель пришёл, запросите 6-значный код и выдайте заказ.",
    sellerNavOrdersCardTitle: "Список заказов",
    sellerNavOrdersCardDesc: "Просмотр заказов на сегодня, перевод в статус готовности и подтверждение кодов.",
    sellerNavListingsCardTitle: "Склад излишков и предложений",
    sellerNavListingsCardDesc: "Размещайте свежие блюда и Surprise Box со скидкой от 30% до 50%.",
    sellerNavProfileCardTitle: "Профиль и филиал",
    sellerNavProfileCardDesc: "Адрес самовывоза, район Ташкента, категория и контактный номер телефона.",
    sellerProfileTitle: "Настройки профиля заведения",
    sellerProfileSubtitle: "Поддерживайте актуальный адрес самовывоза и контактный телефон для покупателей.",
    sellerSavedSuccess: "Данные успешно сохранены!",
    sellerSaveBtn: "Сохранить изменения",
    sellerSavingBtn: "Сохранение...",
    sellerBioLabel: "Краткое описание заведения",
    orderDetailsBtn: "Подробнее",
    orderNoOrders: "Пока нет заказов",
    orderLoginPrompt: "Войдите для просмотра заказов",
    orderLoginDesc: "Войдите в свой профиль, чтобы видеть коды получения и историю заказов.",
    orderBackToOrders: "Назад к заказам",
    orderNotFound: "Заказ не найден",
    orderCopiedNotification: "Код скопирован!",
    orderConfirmCancelDialog: "Вы действительно хотите отменить заказ? Еда вернется в остатки заведения.",
  },
  en: {
    appName: "BarakaUP",
    appTagline: "Rescue Surplus, Save Budget!",
    announcement: "Save safe, delicious surplus food in Uzbekistan at 30% to 50% discount!",
    saveFoodPrompt: "A better choice for nature!",
    language: "Choose Language",
    brandTagline: "Rescue Surplus, Save Budget",
    searchBtn: "Search",
    
    navHome: "Home",
    navDeals: "Food Deals",
    navMap: "Store Map",
    navHowItWorks: "How It Works",
    navSafety: "Safety Pledge",
    navFoodSafety: "Food Safety",
    navOrders: "My Orders",
    navSellerDashboard: "Seller Portal",
    navAdminConsole: "Admin Console",
    navSignIn: "Sign In",
    navSignUp: "Sign Up",
    navSignOut: "Sign Out",
    navCart: "Bag",
    navLanguage: "Language",
    
    heroBadge: "UZBEKISTAN'S FOOD-SURPLUS MOVEMENT",
    heroTitle: "Good food shouldn't go to waste!",
    heroHighlight: "30% to 50% Off. Zero Waste.",
    heroSubtitle: "Top restaurants, bakeries, and cafes in Tashkent offer unserved, fresh daily surplus and Surprise Boxes at half price.",
    heroSearchPlaceholder: "Search bakery, plov, croissants, or neighborhood...",
    heroSearchButton: "Browse Deals",
    heroMealsRescued: "Meals Rescued",
    heroDiscountRange: "Mandated Discounts",
    heroSafetyPledge: "Food Safety 100%",
    heroBannerTitle: "Today's Discounts Up to 50%",
    heroBannerCta: "Explore ➔",
    heroDiscount: "Today's Discounts Up to 50%",
    heroCta: "Browse Deals",
    
    categoriesTitle: "Categories",
    categoryAll: "All",
    categoryBakery: "Bread & Bakery",
    categoryMeals: "Ready Meals",
    categoryFruits: "Fruits & Veggies",
    categoryDrinks: "Drinks",
    categoryDairy: "Dairy Products",
    popularTitle: "Most Popular Surplus Deals",
    popularSubtitle: "Available right now in Tashkent",
    popularAll: "See all",
    
    sloganNature: "Better choice for the environment!",
    sloganNoWaste: "Good food shouldn't go to waste!",
    sloganBetterFuture: "Together toward a greener future!",
    ecoTitle: "BETTER CHOICE FOR NATURE",
    sloganTitle: "Good food shouldn't go to waste!",
    sloganSubtext: "Rescue surplus, save money. Economic savings, premium food, and local stores.",
    sloganPillEco: "Economical",
    sloganPillQuality: "Quality Food",
    sloganPillLocal: "Local Stores",

    howItWorksTitle: "How BarakaUP Works",
    howItWorksSubtitle: "Simple 3 Steps",
    step1Title: "Discover Surplus Drops",
    step1Desc: "Find fresh surplus food and Mystery Surprise Boxes at 30% to 50% discount.",
    step2Title: "Order & Pay Securely",
    step2Desc: "Pay via Click, Payme, or test mode and receive your instant 6-character Pickup Code.",
    step3Title: "Collect & Enjoy",
    step3Desc: "Head to the store during your scheduled pickup window, show your code, and collect.",

    safetyTitle: "BarakaUP Strict Food Safety Standard",
    safetyDesc: "We never list food that has been served to customers or left on dining tables. Every listing comes directly from unserved commercial kitchen surplus.",
    safetyPoint1: "Transparent allergen & dietary labeling",
    safetyPoint2: "Strict pickup windows & expiry timestamps",
    safetyPoint3: "Licensed commercial food businesses only",
    safetyPoint4: "Single-collection cryptographically secure codes",

    catAll: "All",
    catSurpriseBox: "Surprise Box 🎁",
    catBakery: "Bakery & Bread",
    catMeals: "Prepared Meals",
    catDesserts: "Desserts & Pastry",
    catDairy: "Dairy Products",
    catGroceries: "Fruits & Veggies",
    catDrinks: "Drinks",
    
    cardOff: "OFF",
    cardSurpriseBox: "Surprise Box 🎁",
    cardPickupWindow: "Pickup Window",
    cardPickup: "Pickup",
    cardToday: "Today",
    cardAvailableStock: "Available",
    cardStock: "Stock",
    cardOnlyLeft: "Only left",
    cardPortions: "items",
    cardAddToBag: "Add to Bag",
    cardAddToCart: "Add to Bag",
    cardAdded: "Added!",
    cardSavings: "Savings",
    cardOriginalPrice: "Original Price",
    cardDiscountedPrice: "Surplus Price",
    cardStoreDistance: "km away",
    cardRating: "Rating",
    cardAllergens: "Allergen Disclosures",
    cardDietary: "Dietary Tags",
    cardSafetyGuarantee: "100% fresh kitchen surplus, never served to dining tables",
    cardBackToMarketplace: "Back to Food Deals",
    cardViewDeals: "View Deals",
    
    cartTitle: "Shopping Bag",
    cartEmpty: "Your Bag is Empty",
    cartEmptyDesc: "Explore discounted surplus food and Surprise Boxes in Tashkent.",
    cartBrowse: "Discover Food Drops",
    cartEmptyTitle: "Your Bag is Empty",
    cartEmptySubtitle: "Explore discounted surplus food and Surprise Boxes in Tashkent.",
    cartBrowseButton: "Discover Food Drops",
    cartReservedItems: "Reserved Items",
    cartItemsTitle: "Items in Bag",
    cartSummary: "Order Summary",
    cartSummaryTitle: "Order Summary",
    cartOriginalValue: "Original Value",
    cartSurplusSavings: "Surplus Savings",
    cartTotal: "Total to Pay",
    cartTotalToPay: "Total to Pay",
    cartSelectPayment: "Select Payment Provider",
    cartPaymentMethod: "Payment Method",
    cartOrderButton: "Place Order ➔",
    cartMockPayment: "Development Mock Gateway",
    cartMockDesc: "Instant simulated authorization without cards",
    cartClickDesc: "Click Uzbekistan Online Payment",
    cartPaymeDesc: "Payme Uzbekistan Online Payment",
    cartConfirmAndPay: "Confirm & Pay",
    cartProcessing: "Reserving...",
    cartOneMerchantNotice: "All items in a pickup order must come from one merchant.",
    
    ordersTitle: "My Orders",
    ordersSubtitle: "Show these collection codes to partner merchants at pickup",
    ordersTabAll: "All",
    ordersTabActive: "Active",
    ordersTabCompleted: "Completed",
    orderConfirmed: "Order Confirmed! 🥗",
    orderCollected: "Order Collected! 🎉",
    orderCancelled: "Order Cancelled",
    pickupCodeTitle: "PICKUP CODE",
    pickupShowMerchant: "Show this code to the merchant at collection:",
    pickupLocationTitle: "Pickup Location",
    orderPickupCodeTitle: "YOUR SECURE PICKUP CODE",
    orderShowAtPickup: "Show this code to the merchant at collection:",
    orderCopyCode: "Copy Code",
    orderCopied: "Copied!",
    orderStatusTitle: "Order Status",
    orderStepConfirmed: "Confirmed",
    orderStepReady: "Ready for Pickup",
    orderStepCollected: "Collected",
    orderLocationTitle: "Pickup Location & Schedule",
    orderReceiptTitle: "Itemized Receipt",
    orderCancelButton: "Cancel Order",
    orderCancelling: "Cancelling...",
    orderCannotCancel: "Orders cannot be cancelled after the scheduled pickup starts.",
    
    mapTitle: "Store & Kitchen Map",
    mapSubtitle: "Find partner restaurants and bakeries with active surplus drops nearby",
    mapNearbyStores: "Nearby Partner Stores",
    mapSelectStore: "Select a Store",
    mapDirections: "Open Directions",
    
    pickupVerifyTitle: "Verify Code",
    sellerVerifyTitle: "Verify Customer Collection Code",
    sellerVerifyInputPlaceholder: "Enter BUP-XXXX",
    sellerVerifyButton: "Verify & Hand Over",
    sellerVerifying: "Checking...",
    sellerAddSurpriseDrop: "Publish Surplus Drop",
    adminTitle: "BarakaUP Administration Console",

    navProfile: "Profile",
    authSignInTitle: "Sign In to BarakaUP",
    authSignUpTitle: "Create Your BarakaUP Account",
    authSignInSubtitle: "Sign in to access your secure pickup codes and surplus food drops.",
    authSignUpSubtitle: "Rescue surplus meals or connect your kitchen to Uzbekistan's zero-waste platform.",
    authEmail: "Email Address",
    authPassword: "Password",
    authName: "Full Name",
    authPhone: "Phone Number",
    authRoleCustomer: "I'm a Customer",
    authRoleSeller: "Kitchen / Merchant",
    authSellerManagerName: "Manager or Owner Name",
    authStoreName: "Store or Cafe Name",
    authCategory: "Category",
    authCity: "City",
    authDistrict: "District",
    authAddress: "Physical Address",
    authDemoQuickTitle: "1-Click Demo Accounts",
    authCustomerDemo: "Customer",
    authSellerDemo: "Safia Bakery",
    authAdminDemo: "Admin",
    authNoAccount: "Don't have an account?",
    authHaveAccount: "Already have an account?",
    authSigningIn: "Signing in...",
    authSigningUp: "Creating account...",
    authSignInBtn: "Sign In",
    authSignUpBtn: "Create Account",

    sellerOrdersTitle: "Fulfill Orders & Verify Pickups",
    sellerOrdersSubtitle: "Prepare surplus food orders and verify customers' 6-digit collection codes.",
    sellerDeskSubtitle: "Ask customer for their pickup code (e.g. BUP-XXXX) upon arrival.",
    sellerTabAll: "All",
    sellerTabConfirmed: "Confirmed",
    sellerTabReady: "Ready for Pickup",
    sellerTabCollected: "Collected",
    sellerTabCancelled: "Cancelled",
    sellerMarkReadyBtn: "Mark as Ready",
    sellerVerifyPickupCodeBtn: "Check Pickup Code",
    sellerNoOrdersFound: "No orders found",
    sellerNoOrdersFoundDesc: "No orders in this status currently.",
    backToSellerDashboard: "Back to Seller Portal",
    sellerKpiRevenue: "Recovered Revenue",
    sellerKpiRevenueSub: "Revenue earned from surplus meals",
    sellerKpiMeals: "Rescued Portions",
    sellerKpiMealsSub: "Prevented from going to food waste",
    sellerKpiPending: "Pending Pickups",
    sellerKpiPendingSub: "Ready for pickup today",
    sellerKpiActive: "Active Surplus Drops",
    sellerKpiActiveSub: "portions currently on sale",
    sellerQuickDeskTitle: "Quick Collection Code Desk",
    sellerQuickDeskSubtitle: "Ask the customer for their 6-digit pickup code upon arrival.",
    sellerNavOrdersCardTitle: "Order Management",
    sellerNavOrdersCardDesc: "Review today's orders, mark ready for pickup, and verify customer codes.",
    sellerNavListingsCardTitle: "Surplus Inventory",
    sellerNavListingsCardDesc: "Publish fresh daily kitchen surplus and Surprise Boxes at 30% to 50% discount.",
    sellerNavProfileCardTitle: "Store Profile",
    sellerNavProfileCardDesc: "Store address, pickup location, Tashkent district, category, and phone number.",
    sellerProfileTitle: "Store Profile Settings",
    sellerProfileSubtitle: "Keep your pickup address and contact phone number up-to-date for customers.",
    sellerSavedSuccess: "Profile updated successfully!",
    sellerSaveBtn: "Save Changes",
    sellerSavingBtn: "Saving...",
    sellerBioLabel: "Store Short Description",
    orderDetailsBtn: "Details",
    orderNoOrders: "No orders yet",
    orderLoginPrompt: "Sign in to view your orders",
    orderLoginDesc: "Sign in to view your secure pickup codes and past surplus orders.",
    orderBackToOrders: "Back to Orders",
    orderNotFound: "Order Not Found",
    orderCopiedNotification: "Code copied!",
    orderConfirmCancelDialog: "Are you sure you want to cancel this order? The items will be returned to inventory.",
  },
};
