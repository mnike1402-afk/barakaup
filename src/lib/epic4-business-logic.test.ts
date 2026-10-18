import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from './prisma';
import {
  ORDER_STATUSES,
  isValidTransition,
  assertValidTransition,
  canCustomerCancelOrder,
  canVerifyPickup,
} from './order-state';
import {
  releaseExpiredCheckoutHolds,
  autoCloseExpiredListings,
  autoProcessNoShowOrders,
} from './cron-jobs';
import { generatePickupCode, generatePinCode, generateQrToken, verifyQrToken, verifyPinAttemptAtomic } from './pickup';
import { cancelOrderAndRestoreStock } from './inventory';

describe('Epic 4: Business Logic & State Machine Suite', () => {
  let testCustomer: any;
  let testMerchant: any;
  let testBusiness: any;
  let testListing: any;

  beforeAll(async () => {
    // Clean and seed dedicated test actors
    testCustomer = await prisma.user.create({
      data: {
        email: `epic4_customer_${Date.now()}@test.uz`,
        name: 'Epic 4 Test Customer',
        phone: '+998901239999',
        passwordHash: 'dummy_hash',
        role: 'CUSTOMER',
        noShowCount: 0,
      },
    });

    testMerchant = await prisma.user.create({
      data: {
        email: `epic4_merchant_${Date.now()}@test.uz`,
        name: 'Epic 4 Merchant',
        phone: '+998901238888',
        passwordHash: 'dummy_hash',
        role: 'SELLER',
      },
    });

    testBusiness = await prisma.businessProfile.create({
      data: {
        userId: testMerchant.id,
        businessName: 'Epic 4 Oshxona',
        category: 'Restaurant',
        city: 'Andijon',
        district: 'Andijon shahar',
        address: 'Amir Temur ko‘chasi, 44',
        latitude: 40.7821,
        longitude: 72.3442,
        phone: '+998901238888',
      },
    });

    testListing = await prisma.listing.create({
      data: {
        businessId: testBusiness.id,
        title: 'Lavash Surplus Set',
        description: 'Fresh surplus lavash with drink',
        category: 'Fast Food',
        originalPrice: 40000,
        discountPercentage: 40,
        discountedPrice: 24000,
        quantity: 10,
        weightGrams: 450,
        pickupStart: new Date(Date.now() + 3600000),
        pickupEnd: new Date(Date.now() + 7200000),
        expiryDate: new Date(Date.now() + 7200000),
        status: 'ACTIVE',
      },
    });
  });

  afterAll(async () => {
    // Clean up
    if (testBusiness) {
      await prisma.review.deleteMany({ where: { businessId: testBusiness.id } });
      await prisma.orderItem.deleteMany({ where: { order: { businessId: testBusiness.id } } });
      await prisma.paymentTransaction.deleteMany({ where: { order: { businessId: testBusiness.id } } });
      await prisma.order.deleteMany({ where: { businessId: testBusiness.id } });
      await prisma.listing.deleteMany({ where: { businessId: testBusiness.id } });
      await prisma.businessProfile.delete({ where: { id: testBusiness.id } });
    }
    if (testCustomer) await prisma.user.delete({ where: { id: testCustomer.id } });
    if (testMerchant) await prisma.user.delete({ where: { id: testMerchant.id } });
  });

  describe('1. Unified State Machine Transitions', () => {
    it('allows valid progressive transitions', () => {
      expect(isValidTransition('CREATED', 'PAID')).toBe(true);
      expect(isValidTransition('CREATED', 'CONFIRMED')).toBe(true);
      expect(isValidTransition('PAID', 'READY_FOR_PICKUP')).toBe(true);
      expect(isValidTransition('CONFIRMED', 'READY_FOR_PICKUP')).toBe(true);
      expect(isValidTransition('READY_FOR_PICKUP', 'COMPLETED')).toBe(true);
    });

    it('rejects invalid or backwards transitions', () => {
      expect(isValidTransition('COMPLETED', 'CREATED')).toBe(false);
      expect(isValidTransition('CANCELLED', 'PAID')).toBe(false);
      expect(isValidTransition('EXPIRED', 'READY_FOR_PICKUP')).toBe(false);
      expect(isValidTransition('CREATED', 'COMPLETED')).toBe(false);

      expect(() => assertValidTransition('COMPLETED', 'CREATED')).toThrow('INVALID_ORDER_TRANSITION');
    });

    it('handles customer cancellation rules', () => {
      const futureDate = new Date(Date.now() + 3600000);
      const pastDate = new Date(Date.now() - 3600000);

      expect(canCustomerCancelOrder('PAID', futureDate).canCancel).toBe(true);
      expect(canCustomerCancelOrder('PAID', pastDate).canCancel).toBe(false);
      expect(canCustomerCancelOrder('COMPLETED', futureDate).canCancel).toBe(false);
      expect(canCustomerCancelOrder('CANCELLED', futureDate).canCancel).toBe(false);
    });
  });

  describe('2. 10-Minute Hold Reservation & Idempotent Release Cron', () => {
    it('releases expired checkout holds idempotently and restores inventory', async () => {
      const initialStock = testListing.quantity;

      // Create an order with heldUntil in the past
      const heldOrder = await prisma.order.create({
        data: {
          orderNumber: `BUP-TEST-HOLD-${Date.now()}`,
          customerId: testCustomer.id,
          businessId: testBusiness.id,
          totalOriginal: 40000,
          totalDiscounted: 24000,
          status: 'CREATED',
          pickupCode: `BUP-HLD${Math.floor(1000 + Math.random() * 9000)}`,
          pickupStart: new Date(),
          pickupEnd: new Date(Date.now() + 3600000),
          paymentMethod: 'CLICK',
          heldUntil: new Date(Date.now() - 60000), // Expired 1 min ago
          orderItems: {
            create: [
              {
                listingId: testListing.id,
                title: testListing.title,
                quantity: 2,
                pricePerUnit: testListing.discountedPrice,
                totalPrice: 48000,
              },
            ],
          },
        },
      });

      // Decrement listing stock to simulate checkout hold
      await prisma.listing.update({
        where: { id: testListing.id },
        data: { quantity: { decrement: 2 } },
      });

      // Run cron job pass 1
      const result1 = await releaseExpiredCheckoutHolds();
      expect(result1).toBeGreaterThanOrEqual(1);

      // Verify order transitioned to EXPIRED
      const updatedOrder = await prisma.order.findUniqueOrThrow({ where: { id: heldOrder.id } });
      expect(updatedOrder.status).toBe('EXPIRED');

      // Verify stock was restored
      const updatedListing = await prisma.listing.findUniqueOrThrow({ where: { id: testListing.id } });
      expect(updatedListing.quantity).toBe(initialStock);

      // Run cron job pass 2 (idempotency check)
      const result2 = await releaseExpiredCheckoutHolds();
      // Should not re-release or double-restore stock
      const unchangedListing = await prisma.listing.findUniqueOrThrow({ where: { id: testListing.id } });
      expect(unchangedListing.quantity).toBe(initialStock);
    });
  });

  describe('3. Auto-close Expired Listings & Auto-process NO_SHOW', () => {
    it('auto-closes listings past pickupEnd', async () => {
      const pastListing = await prisma.listing.create({
        data: {
          businessId: testBusiness.id,
          title: 'Yesterday Past Plov',
          description: 'Surplus plov',
          category: 'Meals',
          originalPrice: 35000,
          discountPercentage: 40,
          discountedPrice: 21000,
          quantity: 3,
          pickupStart: new Date(Date.now() - 7200000),
          pickupEnd: new Date(Date.now() - 3600000), // Ended 1 hr ago
          expiryDate: new Date(Date.now() - 3600000),
          status: 'ACTIVE',
        },
      });

      const res = await autoCloseExpiredListings();
      expect(res).toBeGreaterThanOrEqual(1);

      const check = await prisma.listing.findUniqueOrThrow({ where: { id: pastListing.id } });
      expect(check.status).toBe('EXPIRED');
    });

    it('marks uncollected orders as NO_SHOW and increments customer counter', async () => {
      const uncollectedOrder = await prisma.order.create({
        data: {
          orderNumber: `BUP-TEST-NS-${Date.now()}`,
          customerId: testCustomer.id,
          businessId: testBusiness.id,
          totalOriginal: 40000,
          totalDiscounted: 24000,
          status: 'READY_FOR_PICKUP',
          pickupCode: `BUP-NS${Math.floor(1000 + Math.random() * 9000)}`,
          pickupStart: new Date(Date.now() - 7200000),
          pickupEnd: new Date(Date.now() - 1800000), // Ended 30 min ago
          paymentMethod: 'CASH',
        },
      });

      const initialNoShows = (await prisma.user.findUniqueOrThrow({ where: { id: testCustomer.id } })).noShowCount;

      const res = await autoProcessNoShowOrders();
      expect(res).toBeGreaterThanOrEqual(1);

      const orderCheck = await prisma.order.findUniqueOrThrow({ where: { id: uncollectedOrder.id } });
      expect(orderCheck.status).toBe('NO_SHOW');

      const userCheck = await prisma.user.findUniqueOrThrow({ where: { id: testCustomer.id } });
      expect(userCheck.noShowCount).toBe(initialNoShows + 1);
    });
  });

  describe('4. Dual QR + 4-digit PIN Verification with Lockout', () => {
    it('generates real decodable pickup codes and verifiable HMAC QR tokens', () => {
      const code = generatePickupCode();
      expect(code).toMatch(/^BUP-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/);

      const pin = generatePinCode();
      expect(pin).toMatch(/^\d{4}$/);

      const fakeOrderId = 'order_test_123';
      const token = generateQrToken(fakeOrderId, 3600, 'test-secret-key-32-chars-at-least');
      const verify = verifyQrToken(fakeOrderId, token, 'test-secret-key-32-chars-at-least');
      expect(verify.valid).toBe(true);
      expect(verify.orderId).toBe(fakeOrderId);
    });

    it('atomically tracks failed PIN attempts and locks after 5 failures', async () => {
      const pinOrder = await prisma.order.create({
        data: {
          orderNumber: `BUP-TEST-PIN-${Date.now()}`,
          customerId: testCustomer.id,
          businessId: testBusiness.id,
          totalOriginal: 40000,
          totalDiscounted: 24000,
          status: 'READY_FOR_PICKUP',
          pickupCode: `BUP-P${Math.floor(1000 + Math.random() * 9000)}`,
          pinCode: '7744',
          pickupStart: new Date(),
          pickupEnd: new Date(Date.now() + 3600000),
          paymentMethod: 'MOCK',
        },
      });

      // 4 wrong attempts
      for (let i = 0; i < 4; i++) {
        const attempt = await prisma.$transaction(async (tx) => {
          return verifyPinAttemptAtomic(tx, pinOrder.id, '0000');
        });
        expect(attempt.success).toBe(false);
        expect(attempt.isLocked).toBe(false);
      }

      // 5th wrong attempt triggers lock
      const fifthAttempt = await prisma.$transaction(async (tx) => {
        return verifyPinAttemptAtomic(tx, pinOrder.id, '0000');
      });
      expect(fifthAttempt.success).toBe(false);
      expect(fifthAttempt.isLocked).toBe(true);

      // Correct PIN should now be blocked because account/order PIN is locked
      const blockedAttempt = await prisma.$transaction(async (tx) => {
        return verifyPinAttemptAtomic(tx, pinOrder.id, '7744');
      });
      expect(blockedAttempt.success).toBe(false);
      expect(blockedAttempt.reason).toBe('PIN_LOCKED');
    });
  });

  describe('5. Customer Reviews & Personal Impact Calculation', () => {
    it('creates reviews on completed orders and prevents duplicates', async () => {
      const completedOrder = await prisma.order.create({
        data: {
          orderNumber: `BUP-TEST-REV-${Date.now()}`,
          customerId: testCustomer.id,
          businessId: testBusiness.id,
          totalOriginal: 60000,
          totalDiscounted: 36000,
          status: 'COMPLETED',
          pickupCode: `BUP-R${Math.floor(1000 + Math.random() * 9000)}`,
          pickupStart: new Date(),
          pickupEnd: new Date(Date.now() + 3600000),
          paymentMethod: 'MOCK',
          orderItems: {
            create: [
              {
                listingId: testListing.id,
                title: testListing.title,
                quantity: 2,
                pricePerUnit: 18000,
                totalPrice: 36000,
              },
            ],
          },
        },
      });

      const review = await prisma.review.create({
        data: {
          orderId: completedOrder.id,
          customerId: testCustomer.id,
          businessId: testBusiness.id,
          rating: 5,
          comment: 'Excellent fresh food, wonderful mission!',
        },
      });

      expect(review.rating).toBe(5);

      // Attempt duplicate review
      await expect(
        prisma.review.create({
          data: {
            orderId: completedOrder.id,
            customerId: testCustomer.id,
            businessId: testBusiness.id,
            rating: 4,
          },
        })
      ).rejects.toThrow();
    });
  });
});
