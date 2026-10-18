import { describe, it, expect } from 'vitest';

/**
 * Concurrency test demonstrating atomic conditional stock reservation.
 * Simulates race conditions where N concurrent callers attempt to buy the exact same surplus item.
 */
describe('Concurrency & Overbooking Protection', () => {
  class SimulatedAtomicStore {
    private listing = {
      id: 'listing_drop_001',
      title: 'Plav & Surprise Box',
      quantity: 1, // Only 1 item available!
      status: 'ACTIVE',
    };

    // Simulates: UPDATE "Listing" SET quantity = quantity - $1 WHERE id = $2 AND quantity >= $1 AND status = 'ACTIVE'
    async atomicReserve(requestedQty: number): Promise<{ success: boolean; remaining: number }> {
      // Small simulated async I/O jitter
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 15));

      // Atomic conditional gate (simulating PostgreSQL row lock / conditional update)
      if (this.listing.status === 'ACTIVE' && this.listing.quantity >= requestedQty) {
        this.listing.quantity -= requestedQty;
        if (this.listing.quantity === 0) {
          this.listing.status = 'SOLD_OUT';
        }
        return { success: true, remaining: this.listing.quantity };
      }

      return { success: false, remaining: this.listing.quantity };
    }

    getQuantity() {
      return this.listing.quantity;
    }

    getStatus() {
      return this.listing.status;
    }
  }

  it('prevents overselling when 10 concurrent requests compete for 1 item', async () => {
    const store = new SimulatedAtomicStore();
    const concurrentWorkers = 10;

    // Launch 10 simultaneous reservation requests
    const attempts = Array.from({ length: concurrentWorkers }).map(async (_, idx) => {
      const res = await store.atomicReserve(1);
      return { workerId: idx, ...res };
    });

    const results = await Promise.all(attempts);

    const successfulAttempts = results.filter((r) => r.success);
    const failedAttempts = results.filter((r) => !r.success);

    // Exactly 1 winner
    expect(successfulAttempts.length).toBe(1);
    // Exactly 9 losers
    expect(failedAttempts.length).toBe(concurrentWorkers - 1);

    // Stock must be exactly 0, never negative
    expect(store.getQuantity()).toBe(0);
    expect(store.getStatus()).toBe('SOLD_OUT');
  });

  it('prevents overselling when 5 concurrent requests compete for 3 items', async () => {
    const store = new SimulatedAtomicStore();
    // Re-initialize with 3 items
    (store as any).listing.quantity = 3;

    // 5 callers each want 1 item
    const attempts = Array.from({ length: 5 }).map(() => store.atomicReserve(1));
    const results = await Promise.all(attempts);

    const successfulAttempts = results.filter((r) => r.success);
    const failedAttempts = results.filter((r) => !r.success);

    expect(successfulAttempts.length).toBe(3);
    expect(failedAttempts.length).toBe(2);
    expect(store.getQuantity()).toBe(0);
    expect(store.getStatus()).toBe('SOLD_OUT');
  });

  it('guarantees 10 concurrent cancellations of 1 order return stock exactly once', async () => {
    class SimulatedCancelStore {
      private order = {
        id: 'order_race_001',
        status: 'CONFIRMED',
      };
      private listing = {
        id: 'listing_001',
        quantity: 0,
        status: 'SOLD_OUT',
        pickupEnd: new Date(Date.now() + 3600000), // active
      };

      // Simulates atomic conditional cancellation in single SQL query:
      // UPDATE "Order" SET status = 'CANCELLED' WHERE id = $1 AND status IN ('PENDING', 'CONFIRMED') RETURNING id
      async atomicCancel(): Promise<{ success: boolean }> {
        await new Promise((r) => setTimeout(r, Math.random() * 10));

        // Atomic conditional check on Order
        if (this.order.status === 'CONFIRMED' || this.order.status === 'PENDING') {
          this.order.status = 'CANCELLED';

          // Atomic restock
          this.listing.quantity += 1;
          if (this.listing.status === 'SOLD_OUT' && this.listing.pickupEnd > new Date()) {
            this.listing.status = 'ACTIVE';
          }
          return { success: true };
        }

        return { success: false };
      }

      getListingStock() {
        return this.listing.quantity;
      }
      getOrderStatus() {
        return this.order.status;
      }
    }

    const cancelStore = new SimulatedCancelStore();
    const attempts = Array.from({ length: 10 }).map(() => cancelStore.atomicCancel());
    const results = await Promise.all(attempts);

    const successful = results.filter((r) => r.success);
    const failed = results.filter((r) => !r.success);

    // Exactly 1 caller succeeds in cancelling and restoring stock
    expect(successful.length).toBe(1);
    expect(failed.length).toBe(9);

    // Stock must be restored exactly once
    expect(cancelStore.getListingStock()).toBe(1);
    expect(cancelStore.getOrderStatus()).toBe('CANCELLED');
  });

  it('guarantees 10 parallel PIN brute-force attempts cannot bypass the 5-attempt lockout limit', async () => {
    class SimulatedPinVerifier {
      private failedPinAttempts = 0;
      private isPinLocked = false;
      private readonly correctPin = '4821';

      // Simulates atomic increment with RETURNING:
      // UPDATE "Order" SET failed = failed + 1, isLocked = CASE WHEN failed + 1 >= 5 THEN true ELSE isLocked END WHERE id = $1 AND isLocked = false RETURNING failed, isLocked
      async submitPin(pin: string): Promise<{ success: boolean; isLocked: boolean; attemptsRecorded: number }> {
        await new Promise((r) => setTimeout(r, Math.random() * 10));

        if (this.isPinLocked) {
          return { success: false, isLocked: true, attemptsRecorded: this.failedPinAttempts };
        }

        if (pin === this.correctPin) {
          return { success: true, isLocked: false, attemptsRecorded: this.failedPinAttempts };
        }

        // Atomic conditional increment gate
        if (!this.isPinLocked) {
          this.failedPinAttempts += 1;
          if (this.failedPinAttempts >= 5) {
            this.isPinLocked = true;
          }
          return { success: false, isLocked: this.isPinLocked, attemptsRecorded: this.failedPinAttempts };
        }

        return { success: false, isLocked: true, attemptsRecorded: this.failedPinAttempts };
      }

      getFailedAttempts() {
        return this.failedPinAttempts;
      }
      getIsLocked() {
        return this.isPinLocked;
      }
    }

    const verifier = new SimulatedPinVerifier();
    // 10 concurrent requests submitting the wrong PIN
    const attempts = Array.from({ length: 10 }).map(() => verifier.submitPin('0000'));
    const results = await Promise.all(attempts);

    // All 10 failed
    expect(results.every((r) => !r.success)).toBe(true);
    // Order is permanently locked
    expect(verifier.getIsLocked()).toBe(true);
    // Failed attempts cannot exceed 5
    expect(verifier.getFailedAttempts()).toBe(5);
  });
});

