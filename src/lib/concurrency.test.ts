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
});
