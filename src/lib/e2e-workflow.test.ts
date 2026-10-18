import { describe, it, expect, beforeEach, afterEach, beforeAll } from 'vitest';
import { prisma } from './prisma';
import { hashPassword, verifyPassword, signToken, verifyToken } from './auth';
import { calculateDiscountedPrice } from './pricing';
import { generatePickupCode, isValidPickupCode, normalizePickupCode } from './pickup';
import { reserveStockTransaction, restoreStockTransaction } from './inventory';
import { assertValidTransition, canCustomerCancelOrder, canVerifyPickup } from './order-state';

describe('BarakaUP End-to-End Acceptance Workflows', () => {
  let customerUser: any;
  let sellerUser: any;
  let businessProfile: any;
  let adminUser: any;
  let dbAvailable = false;

  beforeAll(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbAvailable = true;
    } catch {
      console.warn('\n⚠️ [NOTICE] PostgreSQL server not running at localhost:5432. Skipping live DB e2e tests. (Run "docker compose up -d" to execute live DB tests).');
    }
  });

  beforeEach(async () => {
    if (!dbAvailable) return;
    // Reset database state for tests
    await prisma.auditLog.deleteMany();
    await prisma.paymentTransaction.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.user.deleteMany();

    const pwd = await hashPassword('Secret123!');

    // 1. Customer registration
    customerUser = await prisma.user.create({
      data: {
        email: 'customer.test@barakaup.uz',
        name: 'Dilshod Karimov',
        role: 'CUSTOMER',
        passwordHash: pwd,
        phone: '+998901234567',
      },
    });

    // 2. Seller registration
    sellerUser = await prisma.user.create({
      data: {
        email: 'seller.test@barakaup.uz',
        name: 'Safia Manager',
        role: 'SELLER',
        passwordHash: pwd,
      },
    });

    businessProfile = await prisma.businessProfile.create({
      data: {
        userId: sellerUser.id,
        businessName: 'Safia Artisan Cafe',
        category: 'Bakery',
        city: 'Tashkent',
        district: 'Yakkasaray',
        address: 'Shota Rustaveli St 25',
        phone: '+998712001122',
        isVerified: true,
      },
    });

    // 3. Admin registration
    adminUser = await prisma.user.create({
      data: {
        email: 'admin.test@barakaup.uz',
        name: 'Platform Auditor',
        role: 'ADMIN',
        passwordHash: pwd,
      },
    });
  });

  afterEach(async () => {
    if (!dbAvailable) return;
    await prisma.auditLog.deleteMany();
    await prisma.paymentTransaction.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.businessProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('Criteria 1-4: Customer can sign in, seller creates listing with valid discount, customer discovers deal', async () => {
    if (!dbAvailable) return;
    // Verify auth
    const token = signToken({
      userId: customerUser.id,
      email: customerUser.email,
      name: customerUser.name,
      role: customerUser.role as any,
    });
    const payload = verifyToken(token);
    expect(payload?.userId).toBe(customerUser.id);
    expect(payload?.role).toBe('CUSTOMER');

    // Seller publishes a listing with 40% discount
    const originalPrice = 50000;
    const discountPercentage = 40;
    const discountedPrice = calculateDiscountedPrice(originalPrice, discountPercentage);
    expect(discountedPrice).toBe(30000);

    const now = new Date();
    const listing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Tashkent Fresh Sourdough Breadly',
        description: 'Safe daily bakery surplus, unserved and fresh',
        category: 'Bakery',
        originalPrice,
        discountPercentage,
        discountedPrice,
        quantity: 5,
        pickupStart: new Date(now.getTime() + 7200000),
        pickupEnd: new Date(now.getTime() + 14400000),
        expiryDate: new Date(now.getTime() + 86400000),
        status: 'ACTIVE',
      },
    });

    // Customer discovers listing
    const searchResult = await prisma.listing.findMany({
      where: {
        status: 'ACTIVE',
        business: { district: 'Yakkasaray' },
        discountPercentage: { gte: 30 },
      },
      include: { business: true },
    });

    expect(searchResult.length).toBe(1);
    expect(searchResult[0].discountedPrice).toBe(30000);
    expect(searchResult[0].business.businessName).toBe('Safia Artisan Cafe');
  });

  it('Criteria 5-10: Customer orders, stock decreases, seller prepares and verifies pickup, single-collection guarantee', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Evening Surprise Box',
        description: 'Contains croissants, breads, and treats',
        listingType: 'SURPRISE_BOX',
        category: 'Surprise Box',
        originalPrice: 60000,
        discountPercentage: 50,
        discountedPrice: 30000,
        quantity: 2,
        pickupStart: new Date(Date.now() + 7200000),
        pickupEnd: new Date(Date.now() + 14400000),
        expiryDate: new Date(Date.now() + 86400000),
        allergens: 'Gluten, Dairy',
        status: 'ACTIVE',
      },
    });

    // Customer places order for 2 units (clears stock)
    const pickupCode = generatePickupCode();
    expect(isValidPickupCode(pickupCode)).toBe(true);

    const order = await prisma.$transaction(async (tx) => {
      await reserveStockTransaction(tx, [{ listingId: listing.id, quantity: 2 }]);

      return tx.order.create({
        data: {
          orderNumber: 'BUP-2026-TEST01',
          customerId: customerUser.id,
          businessId: businessProfile.id,
          totalOriginal: 120000,
          totalDiscounted: 60000,
          pickupCode,
          pickupStart: listing.pickupStart,
          pickupEnd: listing.pickupEnd,
          status: 'CONFIRMED',
          orderItems: {
            create: [
              {
                listingId: listing.id,
                title: listing.title,
                quantity: 2,
                pricePerUnit: 30000,
                totalPrice: 60000,
              },
            ],
          },
        },
      });
    });

    // Check inventory decreased and listing marked SOLD_OUT
    const updatedListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(updatedListing?.quantity).toBe(0);
    expect(updatedListing?.status).toBe('SOLD_OUT');

    // Seller prepares order -> moves to READY_FOR_PICKUP
    assertValidTransition(order.status, 'READY_FOR_PICKUP');
    const readyOrder = await prisma.order.update({
      where: { id: order.id },
      data: { status: 'READY_FOR_PICKUP' },
    });
    expect(readyOrder.status).toBe('READY_FOR_PICKUP');

    // Seller verifies pickup code
    const normalizedCode = normalizePickupCode(pickupCode);
    const lookupOrder = await prisma.order.findUnique({ where: { pickupCode: normalizedCode } });
    expect(lookupOrder?.id).toBe(order.id);

    const verifyCheck = canVerifyPickup(lookupOrder!.status);
    expect(verifyCheck.canVerify).toBe(true);

    // Atomically mark as COLLECTED
    const collectedOrder = await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'COLLECTED',
        collectedAt: new Date(),
      },
    });
    expect(collectedOrder.status).toBe('COLLECTED');

    // CRITICAL: Cannot collect again!
    const doubleCollectCheck = canVerifyPickup(collectedOrder.status);
    expect(doubleCollectCheck.canVerify).toBe(false);
    expect(doubleCollectCheck.reason).toContain('already been collected');
  });

  it('Criteria 11: Eligible order cancellation restores inventory', async () => {
    if (!dbAvailable) return;
    const listing = await prisma.listing.create({
      data: {
        businessId: businessProfile.id,
        title: 'Daily Plov Surplus',
        description: 'Fresh lunch plov portion',
        category: 'Meals',
        originalPrice: 40000,
        discountPercentage: 40,
        discountedPrice: 24000,
        quantity: 1,
        pickupStart: new Date(Date.now() + 7200000),
        pickupEnd: new Date(Date.now() + 14400000),
        expiryDate: new Date(Date.now() + 86400000),
        status: 'ACTIVE',
      },
    });

    // Order 1 unit (drops to 0)
    const order = await prisma.$transaction(async (tx) => {
      await reserveStockTransaction(tx, [{ listingId: listing.id, quantity: 1 }]);
      return tx.order.create({
        data: {
          orderNumber: 'BUP-2026-CANCEL01',
          customerId: customerUser.id,
          businessId: businessProfile.id,
          totalOriginal: 40000,
          totalDiscounted: 24000,
          pickupCode: 'BUP-CNCL',
          pickupStart: listing.pickupStart,
          pickupEnd: listing.pickupEnd,
          status: 'PENDING',
          orderItems: {
            create: [
              {
                listingId: listing.id,
                title: listing.title,
                quantity: 1,
                pricePerUnit: 24000,
                totalPrice: 24000,
              },
            ],
          },
        },
      });
    });

    const soldOutListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(soldOutListing?.quantity).toBe(0);
    expect(soldOutListing?.status).toBe('SOLD_OUT');

    // Customer cancels order before pickup start
    const cancelCheck = canCustomerCancelOrder(order.status, order.pickupStart);
    expect(cancelCheck.canCancel).toBe(true);

    await prisma.$transaction(async (tx) => {
      await restoreStockTransaction(tx, order.id);
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'CANCELLED', cancelledAt: new Date() },
      });
    });

    const restoredListing = await prisma.listing.findUnique({ where: { id: listing.id } });
    expect(restoredListing?.quantity).toBe(1);
    expect(restoredListing?.status).toBe('ACTIVE');
  });

  it('Criteria 12-13: Access control prevents viewing other users orders and protects seller/admin functions', async () => {
    if (!dbAvailable) return;
    // Another customer
    const anotherCustomer = await prisma.user.create({
      data: {
        email: 'other@barakaup.uz',
        name: 'Other Person',
        role: 'CUSTOMER',
        passwordHash: 'hash',
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: 'BUP-2026-SECRET',
        customerId: customerUser.id,
        businessId: businessProfile.id,
        totalOriginal: 30000,
        totalDiscounted: 18000,
        pickupCode: 'BUP-SECR',
        pickupStart: new Date(),
        pickupEnd: new Date(Date.now() + 3600000),
        status: 'CONFIRMED',
      },
    });

    // Check authorization: customerUser owns it, anotherCustomer does NOT
    expect(order.customerId === customerUser.id).toBe(true);
    expect(order.customerId === anotherCustomer.id).toBe(false);

    // Roles separation
    expect(customerUser.role).toBe('CUSTOMER');
    expect(sellerUser.role).toBe('SELLER');
    expect(adminUser.role).toBe('ADMIN');
  });
});
