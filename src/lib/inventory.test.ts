import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { prisma } from './prisma';
import { reserveStockTransaction, cancelOrderAndRestoreStock } from './inventory';
import { verifyPinAttemptAtomic } from './pickup';

const isSkipped = process.env.SKIP_DB_TESTS === '1';

describe.skipIf(isSkipped)('Inventory & Concurrency Service', () => {
  let businessId: string;
  let testUserId: string;

  beforeEach(async () => {
    // Fails immediately if DB is unreachable
    await prisma.$queryRaw`SELECT 1`;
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
        city: 'Andijon',
        district: 'Andijon shahar',
        address: 'Bobur shox ko‘chasi 12',
        phone: '+998901234567',
      },
    });
    businessId = business.id;
  });

  afterEach(async () => {
    await prisma.orderItem.deleteMany();
    await prisma.paymentTransaction.deleteMany();
    await prisma.order.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('atomically decrements stock and keeps ACTIVE if quantity remains', async () => {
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
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Evening Plov Portion',
        description: 'Andijan wedding plov surplus',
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
      await cancelOrderAndRestoreStock(tx, order.id, 'Test cancel');
    });

    const restoredListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(restoredListing?.quantity).toBe(2);
    expect(restoredListing?.status).toBe('ACTIVE');
  });

  it('handles 10 concurrent cancellations of the same order restoring stock exactly once', async () => {
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Concurrent Cancel Non Bread',
        description: 'Tandir bread',
        category: 'Bakery',
        originalPrice: 10000,
        discountPercentage: 40,
        discountedPrice: 6000,
        quantity: 0,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'SOLD_OUT',
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-TEST-RACE-001',
        customerId: testUserId,
        businessId,
        totalOriginal: 20000,
        totalDiscounted: 12000,
        pickupCode: 'BUP-RC01',
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        status: 'CONFIRMED',
        orderItems: {
          create: [
            {
              listingId: listing.id,
              title: listing.title,
              quantity: 2,
              pricePerUnit: 6000,
              totalPrice: 12000,
            },
          ],
        },
      },
    });

    // Launch 10 simultaneous cancellation attempts
    const attempts = Array.from({ length: 10 }).map(() =>
      prisma.$transaction((tx) => cancelOrderAndRestoreStock(tx, order.id, 'Parallel cancel test'))
    );

    const results = await Promise.allSettled(attempts);
    const successful = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    // Exactly 1 winner
    expect(successful.length).toBe(1);
    // Exactly 9 losers
    expect(failed.length).toBe(9);

    // Stock must be restored exactly once (0 + 2 = 2, NOT 20)
    const finalListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(finalListing?.quantity).toBe(2);
    expect(finalListing?.status).toBe('ACTIVE');

    const finalOrder = await prisma.order.findUnique({ where: { id: order.id } });
    expect(finalOrder?.status).toBe('CANCELLED');
  });

  it('does not reactivate listing to ACTIVE upon cancellation if listing has expired', async () => {
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Expired Evening Samsa',
        description: 'Hot samsa from yesterday',
        category: 'Bakery',
        originalPrice: 15000,
        discountPercentage: 40,
        discountedPrice: 9000,
        quantity: 0,
        pickupStart: new Date(Date.now() - 7200000),
        pickupEnd: new Date(Date.now() - 3600000), // Expired 1 hour ago
        expiryDate: new Date(Date.now() - 3600000),
        status: 'SOLD_OUT',
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-TEST-EXP-001',
        customerId: testUserId,
        businessId,
        totalOriginal: 15000,
        totalDiscounted: 9000,
        pickupCode: 'BUP-EXP1',
        pickupStart: new Date(Date.now() - 7200000),
        pickupEnd: new Date(Date.now() - 3600000),
        status: 'CONFIRMED',
        orderItems: {
          create: [
            {
              listingId: listing.id,
              title: listing.title,
              quantity: 1,
              pricePerUnit: 9000,
              totalPrice: 9000,
            },
          ],
        },
      },
    });

    await prisma.$transaction((tx) => cancelOrderAndRestoreStock(tx, order.id, 'Cancel expired test'));

    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing?.quantity).toBe(1);
    // MUST NOT be ACTIVE because pickupEnd has passed
    expect(updatedListing?.status).not.toBe('ACTIVE');
  });

  it('does not reactivate listing to ACTIVE upon cancellation if listing was suspended by admin', async () => {
    const listing = await prisma.listing.create({
      data: {
        businessId,
        title: 'Suspended Dish',
        description: 'Flagged for moderation',
        category: 'Meals',
        originalPrice: 30000,
        discountPercentage: 40,
        discountedPrice: 18000,
        quantity: 0,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'SUSPENDED',
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-TEST-SUSP-001',
        customerId: testUserId,
        businessId,
        totalOriginal: 30000,
        totalDiscounted: 18000,
        pickupCode: 'BUP-SUS1',
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        status: 'CONFIRMED',
        orderItems: {
          create: [
            {
              listingId: listing.id,
              title: listing.title,
              quantity: 1,
              pricePerUnit: 18000,
              totalPrice: 18000,
            },
          ],
        },
      },
    });

    await prisma.$transaction((tx) => cancelOrderAndRestoreStock(tx, order.id, 'Cancel suspended test'));

    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing?.quantity).toBe(1);
    // MUST NOT be ACTIVE because it was suspended
    expect(updatedListing?.status).toBe('SUSPENDED');
  });

  it('atomically increments failedPinAttempts on incorrect PIN, but does NOT increment on correct PIN', async () => {
    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-PIN-TEST-001',
        customerId: testUserId,
        businessId,
        totalOriginal: 20000,
        totalDiscounted: 12000,
        pickupCode: 'BUP-PIN1',
        pinCode: '4821',
        failedPinAttempts: 0,
        isPinLocked: false,
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        status: 'CONFIRMED',
      },
    });

    // 1. Correct PIN attempt
    const correctResult = await prisma.$transaction((tx) =>
      verifyPinAttemptAtomic(tx, order.id, '4821')
    );
    expect(correctResult.success).toBe(true);
    expect(correctResult.isLocked).toBe(false);

    const orderAfterCorrect = await prisma.order.findUnique({ where: { id: order.id } });
    expect(orderAfterCorrect?.failedPinAttempts).toBe(0);
    expect(orderAfterCorrect?.isPinLocked).toBe(false);

    // 2. Incorrect PIN attempt #1
    const fail1 = await prisma.$transaction((tx) =>
      verifyPinAttemptAtomic(tx, order.id, '9999')
    );
    expect(fail1.success).toBe(false);
    expect(fail1.remainingAttempts).toBe(4);

    const orderAfterFail1 = await prisma.order.findUnique({ where: { id: order.id } });
    expect(orderAfterFail1?.failedPinAttempts).toBe(1);
    expect(orderAfterFail1?.isPinLocked).toBe(false);
  });
});
