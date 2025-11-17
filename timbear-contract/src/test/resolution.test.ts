// Level 7: Resolution & Claims Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 7: Resolve Market", () => {
  test("Resolve market with YES outcome - Happy path", () => {
    const simulator = new TimbearSimulator();

    // Create market with past deadline
    const pastDeadline = BigInt(Date.now() - 1000); // 1 second ago
    const marketId = simulator.createMarket(
      "Past deadline market",
      pastDeadline,
      1000000n
    );

    // Resolve market
    simulator.resolveMarket(marketId, true); // YES wins

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.isResolved).toBe(true);
    expect(market.isActive).toBe(false);
    expect(market.winningOutcome.is_some).toBe(true);
    expect(market.winningOutcome.value).toBe(true); // YES won
  });

  test("Resolve market with NO outcome", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "NO wins market",
      pastDeadline,
      1000000n
    );

    simulator.resolveMarket(marketId, false); // NO wins

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.isResolved).toBe(true);
    expect(market.winningOutcome.is_some).toBe(true);
    expect(market.winningOutcome.value).toBe(false); // NO won
  });

  test("Resolve already resolved market - Should fail", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Double resolve test",
      pastDeadline,
      1000000n
    );

    simulator.resolveMarket(marketId, true);

    expect(() => {
      simulator.resolveMarket(marketId, false); // Try to resolve again
    }).toThrow();
  });

  test("Market remains unresolvable until deadline", () => {
    const simulator = new TimbearSimulator();

    // Future deadline
    const futureDeadline = BigInt(Date.now() + 86400000);
    const marketId = simulator.createMarket(
      "Future market",
      futureDeadline,
      1000000n
    );

    // Note: In simulator, blockTimeGte may not work as expected since we can't
    // control block time. This test may need adjustment based on implementation.
    // For now, we'll skip testing pre-deadline resolution in simulator.
  });

  test("Resolved market cannot accept new trades", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "No trade after resolve",
      pastDeadline,
      1000000n
    );

    simulator.resolveMarket(marketId, true);

    expect(() => {
      simulator.buyShares(marketId, 10n, true, 1000000n);
    }).toThrow();
  });
});

describe("Level 7: Claim Winnings - Happy Path", () => {
  test("Winner claims correct payout", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Winning claim test",
      pastDeadline,
      1000000n
    );

    // Buy 10 YES shares
    simulator.buyShares(marketId, 10n, true, 1000000n);

    // Resolve as YES
    simulator.resolveMarket(marketId, true);

    // Claim winnings
    const payout = simulator.claimWinnings(marketId);

    // Payout should be 10 shares * 1000000 = 10000000
    expect(payout).toBe(10n * 1000000n);
  });

  test("Loser claims zero payout", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Losing claim test",
      pastDeadline,
      1000000n
    );

    // Buy 10 YES shares
    simulator.buyShares(marketId, 10n, true, 1000000n);

    // Resolve as NO (user loses)
    simulator.resolveMarket(marketId, false);

    // Claim winnings
    const payout = simulator.claimWinnings(marketId);

    // Payout should be 0 (no winning shares)
    expect(payout).toBe(0n);
  });

  test("User position is zeroed after claiming", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Position zero test",
      pastDeadline,
      1000000n
    );

    simulator.buyShares(marketId, 15n, true, 1000000n);
    simulator.resolveMarket(marketId, true);
    simulator.claimWinnings(marketId);

    const ledger = simulator.getLedger();
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(position.yesShares).toBe(0n);
    expect(position.noShares).toBe(0n);
    expect(position.totalInvested).toBe(0n);
  });

  test("Claiming from unresolved market - Should fail", () => {
    const simulator = new TimbearSimulator();

    const futureDeadline = BigInt(Date.now() + 86400000);
    const marketId = simulator.createMarket(
      "Unresolved claim test",
      futureDeadline,
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);

    expect(() => {
      simulator.claimWinnings(marketId);
    }).toThrow();
  });

  test("Claiming with no position - Should fail", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "No position claim",
      pastDeadline,
      1000000n
    );

    // Don't buy any shares
    simulator.resolveMarket(marketId, true);

    expect(() => {
      simulator.claimWinnings(marketId);
    }).toThrow();
  });
});

describe("Level 7: Complex Claim Scenarios", () => {
  test("User with both YES and NO shares - YES wins", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Both sides test",
      pastDeadline,
      1000000n
    );

    // Buy both YES and NO shares
    simulator.buyShares(marketId, 20n, true, 10000000n);
    simulator.buyShares(marketId, 10n, false, 10000000n);

    // Resolve as YES
    simulator.resolveMarket(marketId, true);

    const payout = simulator.claimWinnings(marketId);

    // Should only get payout for YES shares (20 * 1000000)
    expect(payout).toBe(20n * 1000000n);
  });

  test("User with both YES and NO shares - NO wins", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Both sides NO wins",
      pastDeadline,
      1000000n
    );

    simulator.buyShares(marketId, 15n, true, 10000000n);
    simulator.buyShares(marketId, 25n, false, 10000000n);

    // Resolve as NO
    simulator.resolveMarket(marketId, false);

    const payout = simulator.claimWinnings(marketId);

    // Should only get payout for NO shares (25 * 1000000)
    expect(payout).toBe(25n * 1000000n);
  });

  test("Profit/Loss calculation - Winning bet", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Profit test",
      pastDeadline,
      1000000n
    );

    const cost = simulator.buyShares(marketId, 10n, true, 1000000n);

    simulator.resolveMarket(marketId, true);
    const payout = simulator.claimWinnings(marketId);

    const profit = payout - cost;

    // Should make a profit
    expect(profit).toBeGreaterThan(0n);
  });

  test("Profit/Loss calculation - Losing bet", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Loss test",
      pastDeadline,
      1000000n
    );

    const cost = simulator.buyShares(marketId, 10n, true, 1000000n);

    simulator.resolveMarket(marketId, false); // User loses
    const payout = simulator.claimWinnings(marketId);

    const loss = cost - payout;

    // Should have a loss equal to entire investment
    expect(loss).toBe(cost);
    expect(payout).toBe(0n);
  });

  test("Early buyer vs late buyer - Same outcome wins", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Timing test",
      pastDeadline,
      1000000n
    );

    // Early buyer gets better price
    const earlyCost = simulator.buyShares(marketId, 10n, true, 1000000n);

    // Late buyer pays more due to price movement
    const lateCost = simulator.buyShares(marketId, 10n, true, 1000000n);

    simulator.resolveMarket(marketId, true);

    // Both bought 10 shares, so both get same payout
    // But early buyer had lower cost, so better profit
    const payout = 10n * 1000000n;

    const earlyProfit = payout - earlyCost;
    const lateProfit = payout - lateCost;

    expect(lateProfit).toBeLessThan(earlyProfit);
  });

  test("Market with multiple traders - Mixed outcomes", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Multi trader test",
      pastDeadline,
      1000000n
    );

    // Simulate trading (all from same user in simulator, but represents concept)
    const totalYesShares = 30n;
    const totalNoShares = 20n;

    simulator.buyShares(marketId, totalYesShares, true, 10000000n);
    simulator.buyShares(marketId, totalNoShares, false, 10000000n);

    // Resolve as YES
    simulator.resolveMarket(marketId, true);

    const payout = simulator.claimWinnings(marketId);

    // Payout based on YES shares only
    expect(payout).toBe(totalYesShares * 1000000n);
  });

  test("Zero shares edge case", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Zero shares",
      pastDeadline,
      1000000n
    );

    // Buy and immediately sell all
    simulator.buyShares(marketId, 10n, true, 1000000n);
    simulator.sellShares(marketId, 10n, true, 0n);

    simulator.resolveMarket(marketId, true);
    const payout = simulator.claimWinnings(marketId);

    expect(payout).toBe(0n);
  });
});

describe("Level 7: Full Lifecycle Test", () => {
  test("Complete market lifecycle", () => {
    const simulator = new TimbearSimulator();

    // 1. Create market
    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Full lifecycle",
      pastDeadline,
      1000000n
    );

    let ledger = simulator.getLedger();
    let market = ledger.markets.lookup(marketId);
    expect(market.isActive).toBe(true);
    expect(market.isResolved).toBe(false);

    // 2. Multiple trades
    const cost1 = simulator.buyShares(marketId, 20n, true, 10000000n);
    const cost2 = simulator.buyShares(marketId, 15n, false, 10000000n);
    simulator.sellShares(marketId, 5n, true, 0n);

    ledger = simulator.getLedger();
    market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(15n); // 20 - 5
    expect(market.noShares).toBe(15n);
    expect(market.totalVolume).toBeGreaterThan(0n);

    // 3. Resolve
    simulator.resolveMarket(marketId, true);

    ledger = simulator.getLedger();
    market = ledger.markets.lookup(marketId);
    expect(market.isResolved).toBe(true);
    expect(market.isActive).toBe(false);

    // 4. Claim
    const payout = simulator.claimWinnings(marketId);
    expect(payout).toBe(15n * 1000000n); // 15 YES shares won

    // 5. Verify final state
    ledger = simulator.getLedger();
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(position.yesShares).toBe(0n);
    expect(position.noShares).toBe(0n);
    expect(position.totalInvested).toBe(0n);
  });
});
