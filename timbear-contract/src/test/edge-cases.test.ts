// Level 9: Edge Cases & Stress Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 9: Edge Cases - Minimum Values", () => {
  test("Buy 1 share (minimum amount)", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Min share test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const cost = simulator.buyShares(marketId, 1n, true, 1000000n);

    expect(cost).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(1n);
  });

  test("Sell 1 share", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Min sell test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    simulator.buyShares(marketId, 10n, true, 1000000n);
    const refund = simulator.sellShares(marketId, 1n, true, 0n);

    expect(refund).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(9n);
  });

  test("Create market with minimum liquidity parameter", () => {
    const simulator = new TimbearSimulator();

    // Very low liquidity (but not zero)
    const marketId = simulator.createMarket(
      "Min liquidity",
      BigInt(Date.now() + 86400000),
      1n
    );

    expect(marketId).toBe(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.liquidityParameter).toBe(1n);
  });

  test("Market with very low liquidity has high slippage", () => {
    const simulator = new TimbearSimulator();

    const lowLiqMarket = simulator.createMarket(
      "Low liq slippage",
      BigInt(Date.now() + 86400000),
      100n // Very low
    );

    const cost = simulator.buyShares(lowLiqMarket, 1n, true, 100000000n);

    // Even 1 share should have significant cost
    expect(cost).toBeGreaterThan(100n);
  });
});

describe("Level 9: Edge Cases - Large Values", () => {
  test("Buy very large amount of shares", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Large share test",
      BigInt(Date.now() + 86400000),
      10000000n // High liquidity to handle large trade
    );

    const largeAmount = 1000n;
    const cost = simulator.buyShares(
      marketId,
      largeAmount,
      true,
      100000000000n
    );

    expect(cost).toBeGreaterThan(0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(largeAmount);
  });

  test("Market with very high liquidity parameter", () => {
    const simulator = new TimbearSimulator();

    const highLiq = 100000000n;
    const marketId = simulator.createMarket(
      "High liquidity",
      BigInt(Date.now() + 86400000),
      highLiq
    );

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.liquidityParameter).toBe(highLiq);
  });

  test("High liquidity market has low slippage", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Low slippage test",
      BigInt(Date.now() + 86400000),
      100000000n // Very high liquidity
    );

    const cost1 = simulator.buyShares(marketId, 10n, true, 100000000n);
    const cost2 = simulator.buyShares(marketId, 10n, true, 100000000n);

    // Second purchase should have minimal price increase
    const priceIncrease = cost2 - cost1;
    const percentIncrease = (priceIncrease * 100n) / cost1;

    expect(percentIncrease).toBeLessThan(5n); // Less than 5% increase
  });

  test("Accumulate large position over time", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Accumulation test",
      BigInt(Date.now() + 86400000),
      10000000n
    );

    let totalShares = 0n;
    const trades = 50;

    for (let i = 0; i < trades; i++) {
      simulator.buyShares(marketId, 10n, true, 100000000n);
      totalShares += 10n;
    }

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    expect(market.yesShares).toBe(totalShares);
    expect(totalShares).toBe(BigInt(trades) * 10n);
  });
});

describe("Level 9: Economic Invariants", () => {
  test("LMSR cost is always increasing with shares", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Cost monotonic test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const costs: bigint[] = [];

    for (let i = 1; i <= 10; i++) {
      const cost = simulator.calculateBuyCost(marketId, BigInt(i), true);
      costs.push(cost);
    }

    // Each cost should be greater than or equal to the previous
    for (let i = 1; i < costs.length; i++) {
      expect(costs[i]).toBeGreaterThanOrEqual(costs[i - 1] as any);
    }
  });

  test("Buy cost always greater than immediate sell refund", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "No arbitrage test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const amounts = [1n, 5n, 10n, 25n, 50n];

    for (const amount of amounts) {
      const buyCost = simulator.calculateBuyCost(marketId, amount, true);

      // Buy the shares
      simulator.buyShares(marketId, amount, true, 100000000n);

      // Calculate immediate sell refund
      const ledger = simulator.getLedger();
      const market = ledger.markets.lookup(marketId);

      const sellRefundResult =
        simulator.contract.impureCircuits.calculateSellRefund(
          simulator.circuitContext,
          market,
          amount,
          true
        );
      simulator.circuitContext = sellRefundResult.context;

      // Buy cost should always be > sell refund (no instant profit)
      expect(buyCost).toBeGreaterThan(sellRefundResult.result);
    }
  });

  test("Prices always sum to approximately 100%", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Price sum invariant",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Test at various states
    for (let i = 0; i < 20; i++) {
      const yesPrice = simulator.calculatePrice(marketId, true);
      const noPrice = simulator.calculatePrice(marketId, false);
      const sum = yesPrice + noPrice;

      // Should always be close to 1000000 (100%)
      expect(sum).toBeGreaterThan(990000n);
      expect(sum).toBeLessThan(1010000n);

      // Buy some shares to change state for next iteration
      if (i % 2 === 0) {
        simulator.buyShares(marketId, 5n, true, 10000000n);
      } else {
        simulator.buyShares(marketId, 5n, false, 10000000n);
      }
    }
  });

  test("Total volume only increases", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Volume monotonic",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    let previousVolume = 0n;

    for (let i = 0; i < 10; i++) {
      simulator.buyShares(marketId, 5n, true, 10000000n);

      const ledger = simulator.getLedger();
      const market = ledger.markets.lookup(marketId);

      expect(market.totalVolume).toBeGreaterThan(previousVolume);
      previousVolume = market.totalVolume;
    }
  });
});

describe("Level 9: Stress Tests", () => {
  test("Create many markets", () => {
    const simulator = new TimbearSimulator();

    const numMarkets = 20;

    for (let i = 0; i < numMarkets; i++) {
      const marketId = simulator.createMarket(
        `Market ${i}`,
        BigInt(Date.now() + 86400000),
        1000000n
      );
      expect(marketId).toBe(BigInt(i));
    }

    const ledger = simulator.getLedger();
    expect(ledger.totalMarketsCreated).toBe(BigInt(numMarkets));
    expect(ledger.markets.size()).toBe(BigInt(numMarkets));
  });

  test("Many sequential trades", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Sequential stress",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const numTrades = 100;

    for (let i = 0; i < numTrades; i++) {
      const isYes = i % 2 === 0;
      simulator.buyShares(marketId, 1n, isYes, 10000000n);
    }

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    // Should have 50 YES and 50 NO shares
    expect(market.yesShares).toBe(50n);
    expect(market.noShares).toBe(50n);
  });

  test("Alternating buy/sell stress test", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Buy/sell stress",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    for (let i = 0; i < 20; i++) {
      // Buy
      simulator.buyShares(marketId, 10n, true, 10000000n);

      // Sell half
      simulator.sellShares(marketId, 5n, true, 0n);
    }

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    // Should end with 100 YES shares (20 * (10 - 5))
    expect(market.yesShares).toBe(100n);
  });

  test("Multiple markets with cross-trading", () => {
    const simulator = new TimbearSimulator();

    const markets: bigint[] = [];

    // Create 5 markets
    for (let i = 0; i < 5; i++) {
      markets.push(
        simulator.createMarket(
          `Market ${i}`,
          BigInt(Date.now() + 86400000),
          1000000n
        )
      );
    }

    // Trade across all markets
    for (let round = 0; round < 10; round++) {
      for (const marketId of markets) {
        simulator.buyShares(marketId, 5n, round % 2 === 0, 10000000n);
      }
    }

    const ledger = simulator.getLedger();

    // Each market should have 50 shares on one side
    for (const marketId of markets) {
      const market = ledger.markets.lookup(marketId);
      const totalShares = market.yesShares + market.noShares;
      expect(totalShares).toBe(50n);
    }
  });
});

describe("Level 9: Full Lifecycle Stress Test", () => {
  test("Complete market lifecycle with stress", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const marketId = simulator.createMarket(
      "Lifecycle stress",
      pastDeadline,
      1000000n
    );

    // Heavy trading
    let totalYesShares = 0n;
    let totalNoShares = 0n;

    for (let i = 0; i < 30; i++) {
      if (i % 3 === 0) {
        simulator.buyShares(marketId, 10n, true, 100000000n);
        totalYesShares += 10n;
      } else if (i % 3 === 1) {
        simulator.buyShares(marketId, 8n, false, 100000000n);
        totalNoShares += 8n;
      } else {
        // Sell some
        if (totalYesShares > 5n) {
          simulator.sellShares(marketId, 2n, true, 0n);
          totalYesShares -= 2n;
        }
      }
    }

    const ledger1 = simulator.getLedger();
    const market1 = ledger1.markets.lookup(marketId);

    expect(market1.yesShares).toBe(totalYesShares);
    expect(market1.noShares).toBe(totalNoShares);

    // Resolve
    simulator.resolveMarket(marketId, true);

    // Claim
    const payout = simulator.claimWinnings(marketId);
    expect(payout).toBe(totalYesShares * 1000000n);

    const ledger2 = simulator.getLedger();
    const adminKey = ledger2.adminAddress;
    const position = ledger2.userPositions.lookup(marketId).lookup(adminKey);

    expect(position.yesShares).toBe(0n);
    expect(position.noShares).toBe(0n);
  });

  test("Multiple markets full lifecycle", () => {
    const simulator = new TimbearSimulator();

    const pastDeadline = BigInt(Date.now() - 1000);
    const numMarkets = 5;
    const markets: bigint[] = [];

    // Create markets
    for (let i = 0; i < numMarkets; i++) {
      markets.push(
        simulator.createMarket(`Lifecycle market ${i}`, pastDeadline, 1000000n)
      );
    }

    // Trade in each
    for (const marketId of markets) {
      simulator.buyShares(marketId, 10n, true, 10000000n);
      simulator.buyShares(marketId, 5n, false, 10000000n);
    }

    // Resolve all with alternating outcomes
    for (let i = 0; i < markets.length; i++) {
      simulator.resolveMarket(markets[i] as any, i % 2 === 0);
    }

    // Claim from all
    let totalPayout = 0n;
    for (const marketId of markets) {
      totalPayout += simulator.claimWinnings(marketId);
    }

    expect(totalPayout).toBeGreaterThan(0n);
  });
});

describe("Level 9: Boundary Conditions", () => {
  test("Market at exactly 0/100 probability distribution", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Extreme distribution",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    // Buy a lot of YES shares to push probability very high
    for (let i = 0; i < 20; i++) {
      simulator.buyShares(marketId, 50n, true, 1000000000n);
    }

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    // YES should be very high (but not exactly 100%)
    expect(yesPrice).toBeGreaterThan(900000n); // > 90%
    expect(yesPrice).toBeLessThanOrEqual(1000000n);

    // NO should be very low (but not exactly 0%)
    expect(noPrice).toBeGreaterThanOrEqual(0n);
    expect(noPrice).toBeLessThan(100000n); // < 10%
  });

  test("Sell exactly all shares", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Exact sell all",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const amount = 42n;
    simulator.buyShares(marketId, amount, true, 10000000n);
    simulator.sellShares(marketId, amount, true, 0n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);
    const adminKey = ledger.adminAddress;
    const position = ledger.userPositions.lookup(marketId).lookup(adminKey);

    expect(market.yesShares).toBe(0n);
    expect(position.yesShares).toBe(0n);
  });

  test("Market with equal YES/NO positions", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Perfect balance",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const amount = 100n;
    simulator.buyShares(marketId, amount, true, 100000000n);
    simulator.buyShares(marketId, amount, false, 100000000n);

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.yesShares).toBe(amount);
    expect(market.noShares).toBe(amount);

    const yesPrice = simulator.calculatePrice(marketId, true);
    const noPrice = simulator.calculatePrice(marketId, false);

    // Should be approximately 50/50
    const diff = yesPrice > noPrice ? yesPrice - noPrice : noPrice - yesPrice;
    expect(diff).toBeLessThan(50000n); // Within 5%
  });
});
