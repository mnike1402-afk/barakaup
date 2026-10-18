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

import uzMessages from '../../messages/uz.json';
import ruMessages from '../../messages/ru.json';

export const translations: Record<Language, Translations> = {
  uz: uzMessages as unknown as Translations,
  ru: ruMessages as unknown as Translations,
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
    heroSubtitle: "Top restaurants, bakeries, and cafes in Andijan offer unserved, fresh daily surplus and Surprise Boxes at half price.",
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
    popularSubtitle: "Available right now in Andijan",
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
    cartEmptyDesc: "Explore discounted surplus food and Surprise Boxes in Andijan.",
    cartBrowse: "Discover Food Drops",
    cartEmptyTitle: "Your Bag is Empty",
    cartEmptySubtitle: "Explore discounted surplus food and Surprise Boxes in Andijan.",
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
    sellerNavProfileCardDesc: "Store address, pickup location, Andijan district, category, and phone number.",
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

