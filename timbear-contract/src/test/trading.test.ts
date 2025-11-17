// Level 5-6: Trading & Market Dynamics Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 5: Buy Shares - Happy Path", () => {
  test("Buy YES shares successfully", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Buy YES test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost = simulator.buyShares(marketId, 10n, true, 1000000n);

    expect(cost).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    // Market should have 10 YES shares
    expect(market.yesShares).toBe(10n);
    expect(market.noShares).toBe(0n);
    expect(market.totalVolume).toBe(cost);
  });

  test("Buy NO shares successfully", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Buy NO test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost = simulator.buyShares(marketId, 15n, false, 1000000n);

    expect(cost).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.yesShares).toBe(0n);
    expect(market.noShares).toBe(15n);
  });

  test("User position is created after first purchase", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Position creation test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const ledger1 = simulator.getLedger();
    const adminKey = ledger1.adminAddress;

    // Initially no position
    expect(ledger1.userPositions.member(marketId)).toBe(false);

    const cost = simulator.buyShares(marketId, 20n, true, 1000000n);

    const ledger2 = simulator.getLedger();

    // Position should now exist
    expect(ledger2.userPositions.member(marketId)).toBe(true);

    const marketPositions = ledger2.userPositions.lookup(marketId);
    expect(marketPositions.member(adminKey)).toBe(true);

    const position = marketPositions.lookup(adminKey);
    expect(position.yesShares).toBe(20n);
    expect(position.noShares).toBe(0n);
    expect(position.totalInvested).toBe(cost);
  });

  test("User position updates on subsequent purchases", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Position update test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost1 = simulator.buyShares(marketId, 10n, true, 1000000n);
    const cost2 = simulator.buyShares(marketId, 5n, true, 1000000n);

    const ledger = simulator.getLedger();
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(position.yesShares).toBe(15n); // 10 + 5
    expect(position.totalInvested).toBe(cost1 + cost2);
  });

  test("Total volume increases with each trade", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Volume test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost1 = simulator.buyShares(marketId, 10n, true, 1000000n);
    const cost2 = simulator.buyShares(marketId, 8n, false, 1000000n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.totalVolume).toBe(cost1 + cost2);
  });

  test("Cost respects maxCost limit", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "MaxCost test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Calculate actual cost
    const actualCost = simulator.calculateBuyCost(marketId, 10n, true);

    // Use a generous maxCost
    const maxCost = actualCost + 100000n;

    const cost = simulator.buyShares(marketId, 10n, true, maxCost);

    expect(cost).toBeLessThanOrEqual(maxCost);
  });
});

describe("Level 5: Buy Shares - Validation", () => {
  test("Buying with maxCost too low - Should fail", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Low maxCost test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    expect(() => {
      simulator.buyShares(marketId, 10n, true, 1n); // maxCost too low
    }).toThrow();
  });

  test("Buying when system is paused - Should fail", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Paused buy test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.setPaused(true);

    expect(() => {
      simulator.buyShares(marketId, 10n, true, 1000000n);
    }).toThrow();
  });

  test("Buying in non-existent market - Should fail", () => {
    const simulator = new TimbearSimulator();

    expect(() => {
      simulator.buyShares(999n, 10n, true, 1000000n); // Market doesn't exist
    }).toThrow();
  });
});

describe("Level 5: Sell Shares", () => {
  test("Sell shares successfully", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Sell test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // First buy shares
    simulator.buyShares(marketId, 20n, true, 1000000n);

    // Then sell some
    const refund = simulator.sellShares(marketId, 10n, true, 0n);

    expect(refund).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(market.yesShares).toBe(10n); // 20 - 10
    expect(position.yesShares).toBe(10n);
  });

  test("Sell all shares", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Sell all test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.buyShares(marketId, 15n, true, 1000000n);
    const refund = simulator.sellShares(marketId, 15n, true, 0n);

    expect(refund).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.yesShares).toBe(0n);
  });

  test("Selling more shares than owned - Should fail", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Oversell test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);

    expect(() => {
      simulator.sellShares(marketId, 20n, true, 0n); // Don't have 20 shares
    }).toThrow();
  });

  test("Selling with no position - Should fail", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "No position sell test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    expect(() => {
      simulator.sellShares(marketId, 5n, true, 0n);
    }).toThrow();
  });

  test("Sell refund is less than buy cost (spread)", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Spread test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const buyCost = simulator.buyShares(marketId, 10n, true, 1000000n);
    const sellRefund = simulator.sellShares(marketId, 10n, true, 0n);

    // Due to market dynamics, immediate sell gives less than buy cost
    expect(sellRefund).toBeLessThan(buyCost);
  });
});

describe("Level 6: Market Dynamics - Price Movement", () => {
  test("Large YES purchase increases YES price significantly", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Price movement test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const initialYesPrice = simulator.calculatePrice(marketId, true);

    // Buy large amount of YES shares
    simulator.buyShares(marketId, 100n, true, 10000000n);

    const finalYesPrice = simulator.calculatePrice(marketId, true);

    expect(finalYesPrice).toBeGreaterThan(initialYesPrice);
    expect(finalYesPrice).toBeGreaterThan(600000n); // Should be > 60%
  });

  test("Balancing trades converge prices back to 50%", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Balance test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Buy YES shares
    simulator.buyShares(marketId, 50n, true, 10000000n);

    const yesPriceAfterYes = simulator.calculatePrice(marketId, true);
    expect(yesPriceAfterYes).toBeGreaterThan(500000n);

    // Buy similar amount of NO shares to balance
    simulator.buyShares(marketId, 50n, false, 10000000n);

    const yesPriceAfterBalance = simulator.calculatePrice(marketId, true);
    const noPriceAfterBalance = simulator.calculatePrice(marketId, false);

    // Prices should be closer to 50/50
    const diff = yesPriceAfterBalance > noPriceAfterBalance
      ? yesPriceAfterBalance - noPriceAfterBalance
      : noPriceAfterBalance - yesPriceAfterBalance;

    expect(diff).toBeLessThan(100000n); // Within 10% of each other
  });

  test("Price impact is larger with lower liquidity", () => {
    const simulator = new TimbearSimulator();

    const lowLiqMarket = simulator.createMarket(
      "Low liquidity",
      BigInt(Date.now() + 86400000),
      500000n // Low liquidity
    );

    const highLiqMarket = simulator.createMarket(
      "High liquidity",
      BigInt(Date.now() + 86400000),
      2000000n // High liquidity
    );

    const initialLowPrice = simulator.calculatePrice(lowLiqMarket, true);
    const initialHighPrice = simulator.calculatePrice(highLiqMarket, true);

    // Buy same amount in both markets
    simulator.buyShares(lowLiqMarket, 10n, true, 1000000n);
    simulator.buyShares(highLiqMarket, 10n, true, 1000000n);

    const finalLowPrice = simulator.calculatePrice(lowLiqMarket, true);
    const finalHighPrice = simulator.calculatePrice(highLiqMarket, true);

    const lowPriceChange = finalLowPrice - initialLowPrice;
    const highPriceChange = finalHighPrice - initialHighPrice;

    // Low liquidity market should have larger price change
    expect(lowPriceChange).toBeGreaterThan(highPriceChange);
  });
});

describe("Level 6: Multiple Trades Sequence", () => {
  test("Series of buys and sells maintains consistency", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Trade sequence test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Trade sequence
    simulator.buyShares(marketId, 10n, true, 1000000n);
    simulator.buyShares(marketId, 5n, false, 1000000n);
    simulator.sellShares(marketId, 3n, true, 0n);
    simulator.buyShares(marketId, 8n, true, 1000000n);
    simulator.sellShares(marketId, 2n, false, 0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    // Final position: (10 - 3 + 8) YES = 15 YES
    expect(position.yesShares).toBe(15n);
    // Final position: (5 - 2) NO = 3 NO
    expect(position.noShares).toBe(3n);

    // Market shares should match
    expect(market.yesShares).toBe(15n);
    expect(market.noShares).toBe(3n);

    // Total invested should be positive
    expect(position.totalInvested).toBeGreaterThan(0n);
  });

  test("Total invested accumulates correctly", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Investment tracking",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost1 = simulator.buyShares(marketId, 10n, true, 1000000n);
    const cost2 = simulator.buyShares(marketId, 5n, false, 1000000n);

    const ledger = simulator.getLedger();
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(position.totalInvested).toBe(cost1 + cost2);
  });

  test("Multiple small trades vs one large trade", () => {
    const simulator1 = new TimbearSimulator();
    const simulator2 = new TimbearSimulator();

    const market1 = simulator1.createMarket(
      "Multiple trades",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const market2 = simulator2.createMarket(
      "Single trade",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Multiple small trades
    let totalCostMultiple = 0n;
    for (let i = 0; i < 10; i++) {
      totalCostMultiple += simulator1.buyShares(market1, 1n, true, 1000000n);
    }

    // One large trade
    const costSingle = simulator2.buyShares(market2, 10n, true, 1000000n);

    // Multiple small trades should cost less due to less slippage
    expect(totalCostMultiple).toBeLessThan(costSingle);
  });
});
