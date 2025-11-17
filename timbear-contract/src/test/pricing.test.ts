// Level 4: LMSR Pricing Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 4: LMSR Cost Function", () => {
  test("lmsrCost with zero shares", () => {
    const simulator = new TimbearSimulator();
    const b = 1000000n; // liquidity parameter

    const result = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      0n, // no YES shares
      0n // no NO shares
    );
    simulator.circuitContext = result.context;

    // Cost should be b * ln(2) when shares are equal at 0
    // ln(e^0 + e^0) = ln(2) ≈ 0.693
    // Cost = b * ln(2) ≈ 693147
    const expectedCost = 693147n;
    const diff =
      result.result > expectedCost
        ? result.result - expectedCost
        : expectedCost - result.result;

    expect(diff).toBeLessThan(10000n); // Within tolerance
  });

  test("lmsrCost with equal shares", () => {
    const simulator = new TimbearSimulator();
    const b = 1000000n;

    const result = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      100n, // 100 YES shares
      100n // 100 NO shares
    );
    simulator.circuitContext = result.context;

    // When shares are equal, cost is approximately b * ln(2 * e^(shares/b))
    expect(result.result).toBeGreaterThan(0n);
  });

  test("lmsrCost increases with YES shares", () => {
    const simulator = new TimbearSimulator();
    const b = 1000000n;

    const result1 = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      0n,
      0n
    );
    simulator.circuitContext = result1.context;

    const result2 = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      100n, // Add YES shares
      0n
    );
    simulator.circuitContext = result2.context;

    const result3 = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      200n, // More YES shares
      0n
    );
    simulator.circuitContext = result3.context;

    expect(result2.result).toBeGreaterThan(result1.result);
    expect(result3.result).toBeGreaterThan(result2.result);
  });

  test("lmsrCost increases with NO shares", () => {
    const simulator = new TimbearSimulator();
    const b = 1000000n;

    const result1 = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      0n,
      0n
    );
    simulator.circuitContext = result1.context;

    const result2 = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      0n,
      100n // Add NO shares
    );
    simulator.circuitContext = result2.context;

    expect(result2.result).toBeGreaterThan(result1.result);
  });

  test("lmsrCost is symmetric for YES and NO", () => {
    const simulator = new TimbearSimulator();
    const b = 1000000n;

    const costWithYes = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      100n, // YES shares
      0n
    );
    simulator.circuitContext = costWithYes.context;

    const costWithNo = simulator.contract.impureCircuits.lmsrCost(
      simulator.circuitContext,
      b,
      0n,
      100n // NO shares
    );
    simulator.circuitContext = costWithNo.context;

    // Costs should be equal due to symmetry
    expect(costWithYes.result).toBe(costWithNo.result);
  });
});

describe("Level 4: Price Calculation", () => {
  test("calculatePrice with new market - Should be ~50/50", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "50/50 market",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    // Prices should be approximately 500000 (50%)
    // Allow some tolerance
    expect(yesPrice).toBeGreaterThan(450000n);
    expect(yesPrice).toBeLessThan(550000n);
    expect(noPrice).toBeGreaterThan(450000n);
    expect(noPrice).toBeLessThan(550000n);

    // YES + NO should approximately equal 1000000 (100%)
    const sum = yesPrice + noPrice;
    expect(sum).toBeGreaterThan(990000n);
    expect(sum).toBeLessThan(1010000n);
  });

  test("calculatePrice after simulated YES shares increase", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "YES bias market",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Simulate market with more YES shares by buying
    simulator.buyShares(marketId, 100n, true, 1000000n);

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    // YES price should be > 50%
    expect(yesPrice).toBeGreaterThan(500000n);
    // NO price should be < 50%
    expect(noPrice).toBeLessThan(500000n);
  });

  test("calculatePrice after simulated NO shares increase", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "NO bias market",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Simulate market with more NO shares
    simulator.buyShares(marketId, 100n, false, 1000000n);

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    // NO price should be > 50%
    expect(noPrice).toBeGreaterThan(500000n);
    // YES price should be < 50%
    expect(yesPrice).toBeLessThan(500000n);
  });

  test("Prices sum to approximately 100%", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Price sum test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Buy some shares to create imbalance
    simulator.buyShares(marketId, 50n, true, 1000000n);
    simulator.buyShares(marketId, 30n, false, 1000000n);

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    const sum = yesPrice + noPrice;

    // Sum should be very close to 1000000 (100%)
    expect(sum).toBeGreaterThan(990000n);
    expect(sum).toBeLessThan(1010000n);
  });

  test("Price is always between 0% and 100%", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Price bounds test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Test with various share amounts
    for (let i = 0; i < 5; i++) {
      simulator.buyShares(marketId, BigInt(10 + i * 20), true, 10000000n);

      const yesPrice = simulator.calculatePrice(marketId, true);
      const noPrice = simulator.calculatePrice(marketId, false);

      expect(yesPrice).toBeGreaterThanOrEqual(0n);
      expect(yesPrice).toBeLessThanOrEqual(1000000n);
      expect(noPrice).toBeGreaterThanOrEqual(0n);
      expect(noPrice).toBeLessThanOrEqual(1000000n);
    }
  });
});

describe("Level 4: Buy/Sell Cost Calculation", () => {
  test("calculateBuyCost returns positive cost", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Buy cost test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost = simulator.calculateBuyCost(marketId, 10n, true);

    expect(cost).toBeGreaterThan(0n);
  });

  test("Buying more shares costs more", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Buy scaling test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost10 = simulator.calculateBuyCost(marketId, 10n, true);
    const cost20 = simulator.calculateBuyCost(marketId, 20n, true);
    const cost50 = simulator.calculateBuyCost(marketId, 50n, true);

    expect(cost20).toBeGreaterThan(cost10);
    expect(cost50).toBeGreaterThan(cost20);
  });

  test("Cost increases when buying more of the expensive outcome", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Expensive outcome test",
      BigInt(Date.now() + 86400000),
      100n
    );

    // Buy YES shares to make YES more expensive
    simulator.buyShares(marketId, 1000n, true, 10000000n);

    // Now buying more YES should be more expensive than buying NO
    const yesCost = simulator.calculateBuyCost(marketId, 100n, true);
    const noCost = simulator.calculateBuyCost(marketId, 100n, false);

    expect(yesCost).toBeGreaterThan(noCost);
  });

  test("calculateBuyCost with different liquidity parameters", () => {
    const simulator = new TimbearSimulator();

    const marketIdLowLiq = simulator.createMarket(
      "Low liquidity",
      BigInt(Date.now() + 86400000),
      500000n // Lower liquidity
    );

    const marketIdHighLiq = simulator.createMarket(
      "High liquidity",
      BigInt(Date.now() + 86400000),
      2000000n // Higher liquidity
    );

    const costLowLiq = simulator.calculateBuyCost(marketIdLowLiq, 10n, true);
    const costHighLiq = simulator.calculateBuyCost(marketIdHighLiq, 10n, true);

    // Lower liquidity means higher price impact
    expect(costLowLiq).toBeGreaterThan(costHighLiq);
  });

  test("Buy cost is less than amount * 1000000", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Cost ceiling test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const amount = 50n;
    const cost = simulator.calculateBuyCost(marketId, amount, true);

    // Cost should be less than buying at 100% probability
    expect(cost).toBeLessThan(amount * 1000000n);
  });

  test("Sequential buy costs increase (slippage)", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Slippage test",
      BigInt(Date.now() + 86400000),
      100000n
    );

    // Calculate cost for first 10 shares
    const firstCost = simulator.calculateBuyCost(marketId, 100n, true);

    // Buy those shares
    simulator.buyShares(marketId, 100n, true, 10000000n);

    // Calculate cost for next 10 shares
    const secondCost = simulator.calculateBuyCost(marketId, 100n, true);

    // Second purchase should be more expensive due to price movement
    expect(secondCost).toBeGreaterThan(firstCost);
  });
});
