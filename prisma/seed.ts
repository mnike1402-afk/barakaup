import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting BarakaUP seed...');

  // Clean existing data
  await prisma.auditLog.deleteMany();
  await prisma.paymentTransaction.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.listing.deleteMany();
  await prisma.businessProfile.deleteMany();
  await prisma.user.deleteMany();

  // Baseline Launch Zone District for Andijon (if not already populated by geo pipeline)
  const existingDistrict = await prisma.district.findFirst({
    where: { code: 1703401 },
  });
  if (!existingDistrict) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO "District" ("code", "name", "nameRu", "regionName", "isLaunchZone", "geom", "createdAt")
      VALUES (
        1703401,
        'Andijon shahri',
        'город Андижан',
        'Andijon viloyati',
        true,
        ST_Multi(ST_GeomFromText('POLYGON((72.25 40.70, 72.45 40.70, 72.45 40.85, 72.25 40.85, 72.25 40.70))', 4326)),
        CURRENT_TIMESTAMP
      )
      ON CONFLICT ("code") DO NOTHING;
    `);
  }

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Admin Account
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@barakaup.uz',
      name: 'BarakaUP Platform Admin',
      phone: '+998712000001',
      role: 'ADMIN',
      passwordHash,
    },
  });

  // 2. Demo Customer Account
  const customerUser = await prisma.user.create({
    data: {
      email: 'customer@barakaup.uz',
      name: 'Aziz Rakhimov',
      phone: '+998901112233',
      role: 'CUSTOMER',
      passwordHash,
    },
  });

  // 3. Demo Seller 1: Safia Bakery & Cafe
  const safiaUser = await prisma.user.create({
    data: {
      email: 'seller@safia.uz',
      name: 'Madina Safia Manager',
      phone: '+998781400040',
      role: 'SELLER',
      passwordHash,
    },
  });

  const safiaBusiness = await prisma.businessProfile.create({
    data: {
      userId: safiaUser.id,
      businessName: 'Andijon Tandir Nonvoyxonasi',
      category: 'Bakery',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Bobur shoh ko‘chasi 12, Birlik MFY, Andijon',
      phone: '+998742234567',
      bio: 'Andijonning mashhur issiq tandir nonlari, patirlari va kechki pishiriqlari.',
      bannerImage: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
      latitude: 40.7835,
      longitude: 72.3455,
      isVerified: true,
    },
  });

  // 4. Demo Seller 2: Vodiy Shirinliklari
  const breadlyUser = await prisma.user.create({
    data: {
      email: 'seller@vodiy.uz',
      name: 'Temur Shirinliklar Egasi',
      phone: '+998916113344',
      role: 'SELLER',
      passwordHash,
    },
  });

  const breadlyBusiness = await prisma.businessProfile.create({
    data: {
      userId: breadlyUser.id,
      businessName: 'Vodiy Shirinliklari Qandolatchilik',
      category: 'Cafe',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Fitrat ko‘chasi 8, Yangi turmush MFY, Andijon',
      phone: '+998916113344',
      bio: 'Yevropa va milliy shirinliklar, maxsus kofe hamda yangi pishiriqlar.',
      bannerImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      latitude: 40.7812,
      longitude: 72.3418,
      isVerified: true,
    },
  });

  // 5. Demo Seller 3: Bobur Osh Markazi
  const chustiyUser = await prisma.user.create({
    data: {
      email: 'seller@boburosh.uz',
      name: 'Bahriddin Oshpaz',
      phone: '+998905251122',
      role: 'SELLER',
      passwordHash,
    },
  });

  const chustiyBusiness = await prisma.businessProfile.create({
    data: {
      userId: chustiyUser.id,
      businessName: 'Bobur Osh Markazi',
      category: 'Restaurant',
      city: 'Andijon viloyati',
      district: 'Andijon shahri',
      address: 'Alisher Navoiy shox ko‘chasi 45, Navro‘z MFY, Andijon',
      phone: '+998905251122',
      bio: 'Haqiqiy Andijon devzira oshi, somsa va milliy taomlar.',
      bannerImage: 'https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=800&q=80',
      latitude: 40.7760,
      longitude: 72.3520,
      isVerified: true,
    },
  });

  // 6. Demo Seller 4: Asaka Choyxonasi & Somsa
  const korzinkaUser = await prisma.user.create({
    data: {
      email: 'seller@asaka.uz',
      name: 'Mansurbek Asaka Menejer',
      phone: '+998934448899',
      role: 'SELLER',
      passwordHash,
    },
  });

  const korzinkaBusiness = await prisma.businessProfile.create({
    data: {
      userId: korzinkaUser.id,
      businessName: 'Asaka Choyxonasi & Milliy Taomlar',
      category: 'Supermarket',
      city: 'Andijon viloyati',
      district: 'Asaka tumani',
      address: 'Asaka markazi 14, Xumo MFY, Asaka',
      phone: '+998934448899',
      bio: 'Asakaning mashhur tandir va varaqi somsasi, shirin choy va milliy taomlari.',
      bannerImage: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?auto=format&fit=crop&w=800&q=80',
      latitude: 40.6410,
      longitude: 72.2380,
      isVerified: true,
    },
  });

  // Update PostGIS geometry for businesses
  await prisma.$executeRaw`
    UPDATE "BusinessProfile" 
    SET location = ST_SetSRID(ST_Point(longitude, latitude), 4326)
    WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
  `;


  // Pickup times today
  const now = new Date();
  const pickupStart1 = new Date(now.getTime() + 2 * 3600000); // 2 hours from now
  const pickupEnd1 = new Date(now.getTime() + 5 * 3600000);   // 5 hours from now
  const expiryDate1 = new Date(now.getTime() + 24 * 3600000); // 24 hours from now

  // Listings for Safia Bakery
  const listingSafia1 = await prisma.listing.create({
    data: {
      businessId: safiaBusiness.id,
      title: 'Safia Evening Surprise Box',
      description: 'A delightful bundle of 4–6 assorted sweet and savory bakery items from today’s fresh bake (croissants, Danish pastries, or artisanal bread). Great value!',
      listingType: 'SURPRISE_BOX',
      category: 'Surprise Box',
      originalPrice: 80000,
      discountPercentage: 50,
      discountedPrice: 40000,
      quantity: 6,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Gluten, Dairy, Eggs, Nuts',
      dietaryTags: 'Halal, Vegetarian',
      imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  const listingSafia2 = await prisma.listing.create({
    data: {
      businessId: safiaBusiness.id,
      title: 'Almond & Butter Croissants (Set of 3)',
      description: 'Buttery French croissants filled with rich almond cream and dusted with powdered sugar. Baked fresh this morning.',
      listingType: 'STANDARD',
      category: 'Bakery',
      originalPrice: 54000,
      discountPercentage: 40,
      discountedPrice: 32400,
      quantity: 4,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Gluten, Almonds, Dairy, Eggs',
      dietaryTags: 'Halal, Vegetarian',
      imageUrl: 'https://images.unsplash.com/photo-1623334044303-241021148842?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  // Listings for Breadly
  const listingBreadly1 = await prisma.listing.create({
    data: {
      businessId: breadlyBusiness.id,
      title: 'Artisan Sourdough Loaf & Baguette Bundle',
      description: 'Naturally fermented 36-hour sourdough bread loaf plus one classic French baguette. Safe and crusty.',
      listingType: 'STANDARD',
      category: 'Bakery',
      originalPrice: 45000,
      discountPercentage: 35,
      discountedPrice: 29250,
      quantity: 5,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Gluten',
      dietaryTags: 'Halal, Vegan',
      imageUrl: 'https://images.unsplash.com/photo-1589367920969-ab8e050bbb04?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  const listingBreadly2 = await prisma.listing.create({
    data: {
      businessId: breadlyBusiness.id,
      title: 'Breadly Cafe Sweet Treats Surprise Box',
      description: 'Assorted brownies, cookies, cinnamon rolls, and mini tarts packaged safely in an eco-friendly box.',
      listingType: 'SURPRISE_BOX',
      category: 'Surprise Box',
      originalPrice: 70000,
      discountPercentage: 45,
      discountedPrice: 38500,
      quantity: 3,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Gluten, Dairy, Chocolate',
      dietaryTags: 'Halal, Vegetarian',
      imageUrl: 'https://images.unsplash.com/photo-1579372786545-d24232daf58c?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  // Listings for Chustiy Osh
  const listingChustiy1 = await prisma.listing.create({
    data: {
      businessId: chustiyBusiness.id,
      title: 'Traditional Tashkent Wedding Plov (2 Portions)',
      description: 'Unserved kitchen surplus of tender beef, laser rice, sweet yellow carrots, chickpeas, and raisins, kept safely at commercial hot-holding standards.',
      listingType: 'STANDARD',
      category: 'Meals',
      originalPrice: 75000,
      discountPercentage: 40,
      discountedPrice: 45000,
      quantity: 8,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'None',
      dietaryTags: 'Halal',
      imageUrl: 'https://images.unsplash.com/photo-1633964913295-ceb43826e7c9?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  const listingChustiy2 = await prisma.listing.create({
    data: {
      businessId: chustiyBusiness.id,
      title: 'Tandir Somsa Assortment (Set of 4)',
      description: 'Crisp layered clay-oven somsa with minced beef, onions, and cumin. Strictly fresh kitchen surplus, never served to dining tables.',
      listingType: 'STANDARD',
      category: 'Meals',
      originalPrice: 48000,
      discountPercentage: 35,
      discountedPrice: 31200,
      quantity: 5,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Gluten, Beef',
      dietaryTags: 'Halal',
      imageUrl: 'https://images.unsplash.com/photo-1608897013039-887f21d8c804?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  // Listings for Korzinka Supermarket
  const listingKorzinka1 = await prisma.listing.create({
    data: {
      businessId: korzinkaBusiness.id,
      title: 'Dairy & Cheese Saver Bag',
      description: 'Safe pasteurized yogurt, local curd cheese (tvorog), and butter nearing best-before dates. Stored strictly in cold chain.',
      listingType: 'SURPRISE_BOX',
      category: 'Dairy',
      originalPrice: 65000,
      discountPercentage: 50,
      discountedPrice: 32500,
      quantity: 7,
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      expiryDate: expiryDate1,
      allergens: 'Dairy',
      dietaryTags: 'Halal, Vegetarian',
      imageUrl: 'https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=800&q=80',
      status: 'ACTIVE',
    },
  });

  // Create an initial sample order for Customer
  const sampleOrder = await prisma.order.create({
    data: {
      orderNumber: 'BUP-2026-1001',
      customerId: customerUser.id,
      businessId: safiaBusiness.id,
      totalOriginal: 80000,
      totalDiscounted: 40000,
      status: 'READY_FOR_PICKUP',
      pickupCode: 'BUP-7M4Q',
      pinCode: '4821',
      pickupStart: pickupStart1,
      pickupEnd: pickupEnd1,
      paymentMethod: 'CLICK',
      paymentStatus: 'PAID',
      orderItems: {
        create: [
          {
            listingId: listingSafia1.id,
            title: listingSafia1.title,
            quantity: 1,
            pricePerUnit: 40000,
            totalPrice: 40000,
          },
        ],
      },
      paymentTransaction: {
        create: {
          provider: 'CLICK',
          providerTxId: 'click_tx_seed_1001',
          amount: 40000,
          status: 'COMPLETED',
        },
      },
    },
  });

  console.log('✅ Seed completed successfully:');
  console.log(`- 1 Admin: ${adminUser.email}`);
  console.log(`- 1 Customer: ${customerUser.email}`);
  console.log(`- 4 Verified Sellers: Safia, Breadly, Chustiy, Korzinka`);
  console.log(`- 7 Surplus Listings & Surprise Boxes in Tashkent`);
  console.log(`- 1 Sample Order: #${sampleOrder.orderNumber} (Code: ${sampleOrder.pickupCode})`);
}

main()
  .catch((e) => {
    console.error('❌ Error in seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
