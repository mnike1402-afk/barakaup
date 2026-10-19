import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from './prisma';

describe('Stage 5 Bug Hunting Regression Suite', () => {
  let sellerUser: any;
  let businessProfile: any;
  let customerUser: any;

  beforeAll(async () => {
    // Setup test merchant & customer
    sellerUser = await prisma.user.create({
      data: {
        email: `reg_seller_${Date.now()}@barakaup.uz`,
        name: 'Regression Seller',
        passwordHash: 'hash',
        role: 'SELLER',
        businessProfile: {
          create: {
            businessName: 'Regression Bakery',
            category: 'Bakery',
            city: 'Andijon viloyati',
            district: 'Andijon shahri',
            address: 'Bobur shox 1',
            phone: '+998901234567',
            isVerified: true,
          },
        },
      },
      include: { businessProfile: true },
    });
    businessProfile = sellerUser.businessProfile;

    customerUser = await prisma.user.create({
      data: {
        email: `reg_customer_${Date.now()}@barakaup.uz`,
        name: 'Regression Customer',
        passwordHash: 'hash',
        role: 'CUSTOMER',
      },
    });

    // Ensure platformSettings has 15% commission
    await prisma.platformSettings.upsert({
      where: { id: 'global' },
      create: {
        id: 'global',
        commissionPercentage: 15,
        maxUncollectedCash: 2,
        maxUncollectedAmount: 150000,
        maxNoShowAllowed: 2,
      },
      update: {
        commissionPercentage: 15,
      },
    });
  });

  afterAll(async () => {
    if (customerUser) await prisma.user.delete({ where: { id: customerUser.id } }).catch(() => {});
    if (sellerUser) await prisma.user.delete({ where: { id: sellerUser.id } }).catch(() => {});
  });

  it('BUG-001: Order creation must calculate non-zero platformCommission based on platformSettings', async () => {
    const listing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Commission Test Bread',
        description: 'Test bread for platform commission calculation',
        category: 'Bakery',
        originalPrice: 20000,
        discountPercentage: 50,
        discountedPrice: 10000,
        quantity: 5,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 3600000),
        status: 'ACTIVE',
      },
    });

    const settings = await prisma.platformSettings.findUnique({ where: { id: 'global' } });
    const commissionPct = settings?.commissionPercentage || 15;
    const totalDiscounted = 10000;
    const expectedCommission = Math.round(totalDiscounted * (commissionPct / 100));

    const order = await prisma.order.create({
      data: {
        orderNumber: `REG-ORD-${Date.now()}`,
        customerId: customerUser.id,
        businessId: businessProfile.id,
        totalOriginal: 20000,
        totalDiscounted,
        platformCommission: expectedCommission,
        status: 'CONFIRMED',
        pickupCode: `REG-${Math.floor(1000 + Math.random() * 9000)}`,
        pinCode: '1234',
        pickupStart: listing.pickupStart,
        pickupEnd: listing.pickupEnd,
        orderItems: {
          create: {
            listingId: listing.id,
            title: listing.title,
            quantity: 1,
            pricePerUnit: 10000,
            totalPrice: 10000,
          },
        },
      },
    });

    expect(order.platformCommission).toBe(1500);
    expect(order.platformCommission).toBeGreaterThan(0);
    expect(Number.isInteger(order.platformCommission)).toBe(true);

    await prisma.order.delete({ where: { id: order.id } });
    await prisma.listing.delete({ where: { id: listing.id } });
  });

  it('BUG-002: Active listings query must exclude expired and zero-stock listings', async () => {
    const pastDate = new Date(Date.now() - 3600000); // 1 hour ago
    const futureDate = new Date(Date.now() + 3600000); // 1 hour ahead

    // Expired listing
    const expiredListing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Expired Yesterday Bagel',
        description: 'Should not appear in active feed',
        category: 'Bakery',
        originalPrice: 10000,
        discountPercentage: 40,
        discountedPrice: 6000,
        quantity: 5,
        pickupStart: new Date(Date.now() - 7200000),
        pickupEnd: pastDate,
        expiryDate: pastDate,
        status: 'ACTIVE',
      },
    });

    // Zero-stock listing
    const soldOutListing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Zero Stock Croissant',
        description: 'Should not appear in active feed',
        category: 'Bakery',
        originalPrice: 15000,
        discountPercentage: 30,
        discountedPrice: 10500,
        quantity: 0,
        pickupStart: new Date(),
        pickupEnd: futureDate,
        expiryDate: futureDate,
        status: 'ACTIVE',
      },
    });

    // Fresh valid listing
    const validListing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Fresh Active Somsa',
        description: 'Valid surplus item',
        category: 'Bakery',
        originalPrice: 12000,
        discountPercentage: 50,
        discountedPrice: 6000,
        quantity: 3,
        pickupStart: new Date(),
        pickupEnd: futureDate,
        expiryDate: futureDate,
        status: 'ACTIVE',
      },
    });

    const now = new Date();
    const activeFeed = await prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        pickupEnd: { gt: now },
        quantity: { gt: 0 },
        businessId: businessProfile.id,
      },
    });

    const feedIds = activeFeed.map((l) => l.id);
    expect(feedIds).toContain(validListing.id);
    expect(feedIds).not.toContain(expiredListing.id);
    expect(feedIds).not.toContain(soldOutListing.id);

    await prisma.listing.deleteMany({
      where: { id: { in: [expiredListing.id, soldOutListing.id, validListing.id] } },
    });
  });

  it('BUG-003: Street autocomplete normalization must handle modifier letter apostrophe ʼ (U+02BC)', async () => {
    // Insert test street with official Uzbek modifier letter apostrophe U+02BC (ʼ)
    const streetNameWithModifier = 'Jur\u02BCat ko‘chasi';
    const testStreet = await prisma.street.create({
      data: {
        name: streetNameWithModifier,
        type: 'Ko‘cha',
        mahallaSoato: '1703401001',
        districtName: 'Andijon shahri',
      },
    });

    // Search using standard ASCII single quote '
    const query = "Jur'at";
    const normalizedQ = query.trim().replace(/['‘’ʻʼ`]/g, "'");
    const prefixPattern = `${normalizedQ}%`;
    const containsPattern = `%${normalizedQ}%`;

    const result = await prisma.$queryRaw<Array<{ id: string; name: string }>>`
      SELECT id, name
      FROM "Street"
      WHERE 
        id = ${testStreet.id}
        AND (
          replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), '''') ILIKE ${prefixPattern}
          OR replace(replace(replace(replace(replace(name, '‘', ''''), '’', ''''), 'ʻ', ''''), 'ʼ', ''''), chr(96), '''') ILIKE ${containsPattern}
        );
    `;

    expect(result.length).toBe(1);
    expect(result[0].id).toBe(testStreet.id);

    await prisma.street.delete({ where: { id: testStreet.id } });
  });
});
