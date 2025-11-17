// Level 1-2: Basic Setup & Market Creation Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 1: Basic Setup & Initialization", () => {
  test("Contract initializes with correct default state", () => {
    const simulator = new TimbearSimulator();
    const ledger = simulator.getLedger();

    expect(ledger.totalMarketsCreated).toBe(0n);
    expect(ledger.isPaused).toBe(false);
    expect(ledger.markets.isEmpty()).toBe(true);
    expect(ledger.userPositions.isEmpty()).toBe(true);
  });

  test("Admin address is set correctly", () => {
    const simulator = new TimbearSimulator();
    const ledger = simulator.getLedger();

    // Admin address should be a valid ZswapCoinPublicKey (32 bytes)
    expect(ledger.adminAddress.bytes).toBeInstanceOf(Uint8Array);
    expect(ledger.adminAddress.bytes.length).toBe(32);
  });

  test("Markets map is empty on initialization", () => {
    const simulator = new TimbearSimulator();
    const ledger = simulator.getLedger();

    expect(ledger.markets.size()).toBe(0n);
  });

  test("Private state is empty", () => {
    const simulator = new TimbearSimulator();
    const privateState = simulator.getPrivateState();

    expect(Object.keys(privateState).length).toBe(0);
  });
});

describe("Level 2: Market Creation", () => {
  test("Create market - Happy path", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Will it rain tomorrow?",
      BigInt(Date.now() + 86400000), // 24 hours from now
      1000000n // liquidity parameter
    );

    expect(marketId).toBe(0n);

    const ledger = simulator.getLedger();
    expect(ledger.totalMarketsCreated).toBe(1n);
    expect(ledger.markets.member(0n)).toBe(true);

    const market = ledger.markets.lookup(0n);
    expect(market.id).toBe(0n);
    expect(market.question).toBe("Will it rain tomorrow?");
    expect(market.liquidityParameter).toBe(1000000n);
    expect(market.yesShares).toBe(0n);
    expect(market.noShares).toBe(0n);
    expect(market.isActive).toBe(true);
    expect(market.isResolved).toBe(false);
    expect(market.winningOutcome.is_some).toBe(false);
    expect(market.totalVolume).toBe(0n);
    expect(market.participantCount).toBe(0n);
  });

  test("Create multiple markets - IDs increment correctly", () => {
    const simulator = new TimbearSimulator();

    const marketId1 = simulator.createMarket(
      "Question 1",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const marketId2 = simulator.createMarket(
      "Question 2",
      BigInt(Date.now() + 86400000),
      2000000n
    );

    const marketId3 = simulator.createMarket(
      "Question 3",
      BigInt(Date.now() + 86400000),
      500000n
    );

    expect(marketId1).toBe(0n);
    expect(marketId2).toBe(1n);
    expect(marketId3).toBe(2n);

    const ledger = simulator.getLedger();
    expect(ledger.totalMarketsCreated).toBe(3n);
    expect(ledger.markets.size()).toBe(3n);

    // Verify each market has correct data
    expect(ledger.markets.lookup(0n).question).toBe("Question 1");
    expect(ledger.markets.lookup(1n).question).toBe("Question 2");
    expect(ledger.markets.lookup(2n).question).toBe("Question 3");
    expect(ledger.markets.lookup(1n).liquidityParameter).toBe(2000000n);
  });

  test("Create market with zero liquidity parameter - Should fail", () => {
    const simulator = new TimbearSimulator();

    expect(() => {
      simulator.createMarket(
        "Invalid market",
        BigInt(Date.now() + 86400000),
        0n // Invalid: zero liquidity
      );
    }).toThrow();
  });

  test("Create market when system is paused - Should fail", () => {
    const simulator = new TimbearSimulator();

    // Pause the system
    simulator.setPaused(true);

    expect(() => {
      simulator.createMarket(
        "Paused market",
        BigInt(Date.now() + 86400000),
        1000000n
      );
    }).toThrow();
  });

  test("Market creator is set correctly", () => {
    const simulator = new TimbearSimulator();

    const marketId = simulator.createMarket(
      "Creator test",
      BigInt(Date.now() + 86400000),
      1000000n
    );

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.creator.bytes).toBeInstanceOf(Uint8Array);
    expect(market.creator.bytes.length).toBe(32);
  });

  test("Market deadline is stored correctly", () => {
    const simulator = new TimbearSimulator();
    const futureTime = BigInt(Date.now() + 86400000);

    const marketId = simulator.createMarket(
      "Deadline test",
      futureTime,
      1000000n
    );

    const ledger = simulator.getLedger();
    const market = ledger.markets.lookup(marketId);

    expect(market.deadline).toBe(futureTime);
  });
});
