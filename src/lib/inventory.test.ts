import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { prisma } from './prisma';
import { reserveStockTransaction, restoreStockTransaction } from './inventory';

describe('Inventory & Concurrency Service', () => {
  let businessId: string;
  let testUserId: string;
  let dbAvailable = false;

  beforeAll(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbAvailable = true;
    } catch {
      console.warn('\n⚠️ [NOTICE] PostgreSQL server not running at localhost:5432. Skipping live DB integration tests. (Run "docker compose up -d" to execute live DB tests).');
    }
  });

  beforeEach(async () => {
    if (!dbAvailable) return;
    // Clean up test data
    await prisma.orderItem.deleteMany();
    await prisma.paymentTransaction.deleteMany();
    await prisma.order.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.user.deleteMany();

    // Create test user and business
    const user = await prisma.user.create({
      data: {
        email: 'seller@test.uz',
        name: 'Test Baker',
        role: 'SELLER',
        passwordHash: 'hash',
      },
    });
    testUserId = user.id;

    const business = await prisma.businessProfile.create({
      data: {
        userId: user.id,
        businessName: 'Chustiy Bakery',
        category: 'Bakery',
        city: 'Tashkent',
        district: 'Chilanzar',
        address: 'Chilanzar 5',
        phone: '+998901234567',
      },
    });
    businessId = business.id;
  });

  afterEach(async () => {
    if (!dbAvailable) return;
    await prisma.orderItem.deleteMany();
    await prisma.paymentTransaction.deleteMany();
    await prisma.order.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('atomically decrements stock and keeps ACTIVE if quantity remains', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Fresh Non Bread',
        description: 'Tandir bread from evening bake',
        category: 'Bakery',
        originalPrice: 10000,
        discountPercentage: 40,
        discountedPrice: 6000,
        quantity: 5,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'ACTIVE',
      },
    });

    await prisma.$transaction(async (tx) => {
      await reserveStockTransaction(tx, [{ listingId: listing.id, quantity: 2 }]);
    });

    const updated = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updated?.quantity).toBe(3);
    expect(updated?.status).toBe('ACTIVE');
  });

  it('marks listing as SOLD_OUT when quantity reaches 0', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Limited Chocolate Eclairs',
        description: 'Artisan eclairs',
        category: 'Desserts',
        originalPrice: 20000,
        discountPercentage: 50,
        discountedPrice: 10000,
        quantity: 2,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'ACTIVE',
      },
    });

    await prisma.$transaction(async (tx) => {
      await reserveStockTransaction(tx, [{ listingId: listing.id, quantity: 2 }]);
    });

    const updated = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updated?.quantity).toBe(0);
    expect(updated?.status).toBe('SOLD_OUT');
  });

  it('prevents overselling and throws error if requested quantity exceeds stock', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Surprise Croissant Box',
        description: 'Assorted croissants',
        listingType: 'SURPRISE_BOX',
        category: 'Bakery',
        originalPrice: 35000,
        discountPercentage: 40,
        discountedPrice: 21000,
        quantity: 1,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'ACTIVE',
      },
    });

    await expect(
      prisma.$transaction(async (tx) => {
        await reserveStockTransaction(tx, [{ listingId: listing.id, quantity: 2 }]);
      })
    ).rejects.toThrow(/Insufficient inventory/);

    // Verify stock did not change (atomic rollback)
    const intact = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(intact?.quantity).toBe(1);
    expect(intact?.status).toBe('ACTIVE');
  });

  it('restores stock and switches SOLD_OUT back to ACTIVE on order cancellation', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Evening Plov Portion',
        description: 'Tashkent wedding plov surplus',
        category: 'Meals',
        originalPrice: 40000,
        discountPercentage: 35,
        discountedPrice: 26000,
        quantity: 0,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'SOLD_OUT',
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-TEST-1001',
        customerId: testUserId,
        businessId,
        totalOriginal: 40000,
        totalDiscounted: 26000,
        pickupCode: 'BUP-TEST',
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        status: 'CONFIRMED',
        orderItems: {
          create: [
            {
              listingId: listing.id,
              title: listing.title,
              quantity: 2,
              pricePerUnit: 26000,
              totalPrice: 52000,
            },
          ],
        },
      },
    });

    await prisma.$transaction(async (tx) => {
      await restoreStockTransaction(tx, order.id);
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED' },
      });
    });

    const restoredListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(restoredListing?.quantity).toBe(2);
    expect(restoredListing?.status).toBe('ACTIVE');
  });
});
