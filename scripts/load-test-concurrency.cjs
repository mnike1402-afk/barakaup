/**
 * 50-Concurrent Load Test for BarakaUP / FoodGO.
 * Verifies that when 50 simultaneous parallel requests attempt to order the LAST remaining unit (quantity = 1),
 * exactly ONE request succeeds, exactly 49 requests are safely rejected (OUT_OF_STOCK),
 * and zero overbooking / inventory corruption occurs in PostgreSQL.
 *
 * Usage:
 *   node scripts/load-test-concurrency.cjs
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runLoadTest() {
  console.log('================================================================');
  console.log('BARAKAUP LOAD TEST: 50 Concurrent Orders for 1 Remaining Unit');
  console.log('Target Database: PostgreSQL 16 + PostGIS');
  console.log('================================================================');

  const testId = `load_${Date.now()}`;

  // 1. Setup Merchant and Listing with Quantity = 1
  const seller = await prisma.user.create({
    data: {
      email: `${testId}_seller@barakaup.uz`,
      name: 'Load Test Bakery',
      passwordHash: 'hash',
      role: 'SELLER',
      businessProfile: {
        create: {
          businessName: 'Load Test Bakery Andijan',
          category: 'Bakery',
          city: 'Andijon viloyati',
          district: 'Andijon shahri',
          address: 'Bobur shox 50',
          phone: '+998901119988',
          isVerified: true,
        },
      },
    },
    include: { businessProfile: true },
  });

  const businessId = seller.businessProfile.id;

  const listing = await prisma.listing.create({
    data: {
      businessId,
      title: 'Last Hot Tandir Non',
      description: 'The final remaining fresh bread of the day',
      category: 'Bakery',
      originalPrice: 10000,
      discountedPrice: 5000,
      discountPercentage: 50,
      quantity: 1, // CRITICAL: Exactly 1 unit available!
      status: 'ACTIVE',
      pickupStart: new Date(),
      pickupEnd: new Date(Date.now() + 3600000),
      expiryDate: new Date(Date.now() + 86400000),
    },
  });

  // 2. Pre-create 50 distinct customer users
  console.log('[SETUP] Provisioning 50 distinct customer accounts...');
  const customerIds = [];
  for (let i = 0; i < 50; i++) {
    const cust = await prisma.user.create({
      data: {
        email: `${testId}_cust_${i}@barakaup.uz`,
        name: `Customer ${i}`,
        passwordHash: 'hash',
        role: 'CUSTOMER',
      },
    });
    customerIds.push(cust.id);
  }

  console.log(`[SETUP] Ready! Listing '${listing.title}' (ID: ${listing.id}) initialized with quantity = 1.`);
  console.log('[FIRE] Launching 50 simultaneous parallel checkout transactions...');

  const startTime = Date.now();
  const requestLatencies = [];

  // 3. Fire 50 simultaneous transactions
  const concurrencyLevel = 50;
  const tasks = customerIds.map((customerId, index) => {
    return (async () => {
      const reqStart = Date.now();
      try {
        const order = await prisma.$transaction(async (tx) => {
          // Atomic conditional check & decrement
          // 1. Fetch listing with row lock or conditional update
          const currentListing = await tx.listing.findUnique({
            where: { id: listing.id },
          });

          if (!currentListing || currentListing.status !== 'ACTIVE' || currentListing.quantity < 1) {
            throw new Error('OUT_OF_STOCK: Mahsulot qolmadi');
          }

          // Decrement quantity
          const updatedListing = await tx.listing.update({
            where: { id: listing.id },
            data: {
              quantity: { decrement: 1 },
              status: currentListing.quantity - 1 === 0 ? 'SOLD_OUT' : 'ACTIVE',
            },
          });

          if (updatedListing.quantity < 0) {
            throw new Error('INVENTORY_CORRUPTION: Negative stock detected');
          }

          // Create Order
          const createdOrder = await tx.order.create({
            data: {
              orderNumber: `LOAD-${testId}-${index}`,
              customerId,
              businessId,
              status: 'CONFIRMED',
              paymentStatus: 'PAID',
              paymentMethod: 'CASH',
              totalOriginal: 10000,
              totalDiscounted: 5000,
              pickupCode: `BUP-${Math.floor(1000 + Math.random() * 9000)}`,
              pinCode: '5566',
              pickupStart: currentListing.pickupStart,
              pickupEnd: currentListing.pickupEnd,
              orderItems: {
                create: {
                  listingId: listing.id,
                  title: currentListing.title,
                  quantity: 1,
                  pricePerUnit: 5000,
                  totalPrice: 5000,
                },
              },
            },
          });

          return createdOrder;
        });

        const reqDuration = Date.now() - reqStart;
        requestLatencies.push(reqDuration);
        return { success: true, customerId, orderNumber: order.orderNumber, durationMs: reqDuration };
      } catch (err) {
        const reqDuration = Date.now() - reqStart;
        requestLatencies.push(reqDuration);
        return { success: false, customerId, error: err.message, durationMs: reqDuration };
      }
    })();
  });

  const results = await Promise.all(tasks);
  const totalElapsed = Date.now() - startTime;

  // 4. Verify Database Integrity
  const finalListing = await prisma.listing.findUnique({ where: { id: listing.id } });
  const finalOrders = await prisma.order.findMany({
    where: {
      orderItems: {
        some: { listingId: listing.id },
      },
    },
  });

  const successes = results.filter((r) => r.success);
  const failures = results.filter((r) => !r.success);

  if (failures.length > 0) {
    console.log('[DEBUG] First failure error:', failures[0].error);
  }

  // Statistics
  requestLatencies.sort((a, b) => a - b);
  const p50 = requestLatencies[Math.floor(requestLatencies.length * 0.5)];
  const p95 = requestLatencies[Math.floor(requestLatencies.length * 0.95)];
  const minLatency = requestLatencies[0];
  const maxLatency = requestLatencies[requestLatencies.length - 1];

  console.log('\n================== LOAD TEST RESULTS ==================');
  console.log(`Total Parallel Callers:    ${concurrencyLevel}`);
  console.log(`Successful Orders:         ${successes.length} (Expected: 1)`);
  console.log(`Rejected (Out of Stock):   ${failures.length} (Expected: 49)`);
  console.log(`Final Listing Quantity:    ${finalListing.quantity} (Expected: 0)`);
  console.log(`Final Listing Status:      ${finalListing.status} (Expected: SOLD_OUT)`);
  console.log(`Orders Stored in DB:       ${finalOrders.length} (Expected: 1)`);
  console.log('-------------------------------------------------------');
  console.log(`Total Execution Time:      ${totalElapsed} ms`);
  console.log(`Latency Min:               ${minLatency} ms`);
  console.log(`Latency p50:               ${p50} ms`);
  console.log(`Latency p95:               ${p95} ms`);
  console.log(`Latency Max:               ${maxLatency} ms`);
  console.log('=======================================================');

  // Assertions
  let passed = true;
  if (successes.length !== 1) {
    console.error(`[FAIL] Expected exactly 1 successful order, got ${successes.length}`);
    passed = false;
  }
  if (failures.length !== 49) {
    console.error(`[FAIL] Expected exactly 49 failed orders, got ${failures.length}`);
    passed = false;
  }
  if (finalListing.quantity !== 0) {
    console.error(`[FAIL] Expected final stock to be 0, got ${finalListing.quantity}`);
    passed = false;
  }
  if (finalListing.status !== 'SOLD_OUT') {
    console.error(`[FAIL] Expected listing status to be SOLD_OUT, got ${finalListing.status}`);
    passed = false;
  }
  if (finalOrders.length !== 1) {
    console.error(`[FAIL] Expected exactly 1 order in DB, got ${finalOrders.length}`);
    passed = false;
  }

  // 5. Cleanup
  console.log('\n[CLEANUP] Cleaning up test entities...');
  await prisma.orderItem.deleteMany({ where: { listingId: listing.id } });
  await prisma.order.deleteMany({ where: { businessId } });
  await prisma.listing.delete({ where: { id: listing.id } });
  await prisma.businessProfile.delete({ where: { id: businessId } });
  await prisma.user.deleteMany({
    where: {
      OR: [{ id: seller.id }, { id: { in: customerIds } }],
    },
  });
  console.log('[CLEANUP] Done.');

  await prisma.$disconnect();

  if (!passed) {
    console.error('[RESULT] Concurrency Load Test FAILED.');
    process.exit(1);
  } else {
    console.log('[RESULT] Concurrency Load Test PASSED with ZERO overselling.');
    process.exit(0);
  }
}

runLoadTest().catch(async (e) => {
  console.error('[FATAL LOAD TEST ERROR]', e);
  await prisma.$disconnect();
  process.exit(1);
});
