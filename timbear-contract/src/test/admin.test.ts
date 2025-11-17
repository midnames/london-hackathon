// Level 8: Admin Functions Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 8: Pause/Unpause System", () => {
  test("Admin can pause the system", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);

    const ledger = simulator.getLedger();
    expect(ledger.isPaused).toBe(true);
  });

  test("Admin can unpause the system", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);
    simulator.setPaused(false);

    const ledger = simulator.getLedger();
    expect(ledger.isPaused).toBe(false);
  });

  test("Creating market fails when paused", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);

    expect(() => {
      simulator.createMarket(
        "Paused market",
        BigInt(Date.now() + 86400000),
        1000000n
      );
    }).toThrow();
  });

  test("Trading fails when paused", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Pre-pause market",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.setPaused(true);

    expect(() => {
      simulator.buyShares(marketId, 10n, true, 1000000n);
    }).toThrow();
  });

  test("Trading works after unpausing", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Unpause test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.setPaused(true);
    simulator.setPaused(false);

    // Should work now
    const cost = simulator.buyShares(marketId, 10n, true, 1000000n);
    expect(cost).toBeGreaterThan(0n);
  });

  test("Multiple pause/unpause cycles", () => {
    const simulator = new TimbearSimulator();

    for (let i = 0; i < 3; i++) {
      simulator.setPaused(true);
      let ledger = simulator.getLedger();
      expect(ledger.isPaused).toBe(true);

      simulator.setPaused(false);
      ledger = simulator.getLedger();
      expect(ledger.isPaused).toBe(false);
    }
  });

  test("Selling fails when paused", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Sell pause test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Buy shares first
    simulator.buyShares(marketId, 20n, true, 1000000n);

    // Pause
    simulator.setPaused(true);

    // Try to sell
    expect(() => {
      simulator.sellShares(marketId, 10n, true, 0n);
    }).toThrow();
  });

  test("Resolution works when paused", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Pause resolve test",
      pastDeadline,
      1000000n
    );

    simulator.setPaused(true);

    // Resolution should still work (admin function)
    simulator.resolveMarket(marketId, true);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.isResolved).toBe(true);
  });

  test("Claiming works when paused", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Pause claim test",
      pastDeadline,
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);
    simulator.resolveMarket(marketId, true);

    simulator.setPaused(true);

    // Claiming should still work
    const payout = simulator.claimWinnings(marketId);
    expect(payout).toBe(10n * 1000000n);
  });
});

describe("Level 8: Emergency Pause Scenario", () => {
  test("Emergency pause mid-trading", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Emergency test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Some trading happens
    simulator.buyShares(marketId, 20n, true, 10000000n);
    simulator.buyShares(marketId, 15n, false, 10000000n);

    // Emergency pause
    simulator.setPaused(true);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    // Market state should be preserved
    expect(market.yesShares).toBe(20n);
    expect(market.noShares).toBe(15n);
    expect(market.isActive).toBe(true);

    // No new trades allowed
    expect(() => {
      simulator.buyShares(marketId, 5n, true, 1000000n);
    }).toThrow();
  });

  test("Resume after emergency pause", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Resume test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);

    // Pause
    simulator.setPaused(true);

    // Unpause and resume
    simulator.setPaused(false);
    const cost = simulator.buyShares(marketId, 5n, true, 1000000n);

    expect(cost).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(15n);
  });
});

describe("Level 8: Admin State Verification", () => {
  test("System starts unpaused", () => {
    const simulator = new TimbearSimulator();

    const ledger = simulator.getLedger();
    expect(ledger.isPaused).toBe(false);
  });

  test("Admin address is immutable during operations", () => {
    const simulator = new TimbearSimulator();

    const ledger1 = simulator.getLedger();
    const initialAdmin = ledger1.adminAddress;

    // Perform various operations
    const marketId = simulator.createMarket(
      "Admin check",
      BigInt(Date.now() + 86400000),
      1000000n
    );
    simulator.buyShares(marketId, 10n, true, 1000000n);
    simulator.setPaused(true);
    simulator.setPaused(false);

    const ledger2 = simulator.getLedger();
    const finalAdmin = ledger2.adminAddress;

    // Admin should remain the same
    expect(finalAdmin.bytes).toEqual(initialAdmin.bytes);
  });

  test("Pause state persists across operations", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);

    // Try various reads
    const ledger1 = simulator.getLedger();
    expect(ledger1.isPaused).toBe(true);

    // State queries shouldn't change pause state
    const ledger2 = simulator.getLedger();
    expect(ledger2.isPaused).toBe(true);
  });
});

describe("Level 8: Pause Edge Cases", () => {
  test("Double pause has no effect", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);
    simulator.setPaused(true); // Pause again

    const ledger = simulator.getLedger();
    expect(ledger.isPaused).toBe(true);

    // Can still unpause normally
    simulator.setPaused(false);
    const ledger2 = simulator.getLedger();
    expect(ledger2.isPaused).toBe(false);
  });

  test("Double unpause has no effect", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(false);
    simulator.setPaused(false); // Unpause again

    const ledger = simulator.getLedger();
    expect(ledger.isPaused).toBe(false);
  });

  test("Pause does not affect resolved markets", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Resolved pause test",
      pastDeadline,
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);
    simulator.resolveMarket(marketId, true);

    simulator.setPaused(true);

    // Can still claim from resolved market
    const payout = simulator.claimWinnings(marketId);
    expect(payout).toBe(10n * 1000000n);
  });

  test("Create market works immediately after unpause", () => {
    const simulator = new TimbearSimulator();

    simulator.setPaused(true);
    simulator.setPaused(false);

    // Should work immediately
    const marketId = simulator.createMarket(
      "Immediate unpause test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    expect(marketId).toBe(0n);
  });
});

describe("Level 8: Pause with Multiple Markets", () => {
  test("Pause affects all markets", () => {
    const simulator = new TimbearSimulator();

    const market1 = simulator.createMarket(
      "Market 1",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const market2 = simulator.createMarket(
      "Market 2",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const market3 = simulator.createMarket(
      "Market 3",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.setPaused(true);

    // All markets should reject trades
    expect(() => {
      simulator.buyShares(market1, 5n, true, 1000000n);
    }).toThrow();

    expect(() => {
      simulator.buyShares(market2, 5n, true, 1000000n);
    }).toThrow();

    expect(() => {
      simulator.buyShares(market3, 5n, true, 1000000n);
    }).toThrow();
  });

  test("Unpause restores all markets", () => {
    const simulator = new TimbearSimulator();

    const market1 = simulator.createMarket(
      "Market 1",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const market2 = simulator.createMarket(
      "Market 2",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.setPaused(true);
    simulator.setPaused(false);

    // All markets should work again
    const cost1 = simulator.buyShares(market1, 5n, true, 1000000n);
    const cost2 = simulator.buyShares(market2, 5n, false, 1000000n);

    expect(cost1).toBeGreaterThan(0n);
    expect(cost2).toBeGreaterThan(0n);
  });
});
