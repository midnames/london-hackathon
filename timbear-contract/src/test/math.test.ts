// Level 3: Math Helper Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator";

describe("Level 3: Math Helpers - Division and Modulo", () => {
  test("Division with exact result", () => {
    const simulator = new TimbearSimulator();

    // Test 100 / 10 = 10
    const result = simulator.contract.impureCircuits.div(
      simulator.circuitContext,
      100n,
      10n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(10n);
  });

  test("Division with remainder", () => {
    const simulator = new TimbearSimulator();

    // Test 100 / 7 = 14 (with remainder 2)
    const result = simulator.contract.impureCircuits.div(
      simulator.circuitContext,
      100n,
      7n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(14n);
  });

  test("Division with large numbers", () => {
    const simulator = new TimbearSimulator();

    // Test 1000000 / 3 = 333333
    const result = simulator.contract.impureCircuits.div(
      simulator.circuitContext,
      1000000n,
      3n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(333333n);
  });

  test("Modulo operation", () => {
    const simulator = new TimbearSimulator();

    // Test 100 % 7 = 2
    const result = simulator.contract.impureCircuits.mod(
      simulator.circuitContext,
      100n,
      7n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(2n);
  });

  test("Modulo with exact division", () => {
    const simulator = new TimbearSimulator();

    // Test 100 % 10 = 0
    const result = simulator.contract.impureCircuits.mod(
      simulator.circuitContext,
      100n,
      10n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(0n);
  });

  test("Division by 1", () => {
    const simulator = new TimbearSimulator();

    const result = simulator.contract.impureCircuits.div(
      simulator.circuitContext,
      12345n,
      1n
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(12345n);
  });
});

describe("Level 3: Math Helpers - Exponential Function", () => {
  test("exp(0) equals scale", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // e^0 = 1 (scaled by 1000000 = 1000000)
    const result = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      0n,
      scale
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(scale);
  });

  test("exp(1) approximately equals e", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // e^1 ≈ 2.718281828 (scaled: ~2718281)
    const result = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      scale, // x = 1 (scaled)
      scale
    );
    simulator.circuitContext = result.context;

    // Allow some tolerance for fixed-point arithmetic
    const expectedE = 2718281n;
    const diff =
      result.result > expectedE
        ? result.result - expectedE
        : expectedE - result.result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });

  test("exp(2) approximately equals e^2", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // e^2 ≈ 7.389056 (scaled: ~7389056)
    const result = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      2n * scale, // x = 2 (scaled)
      scale
    );
    simulator.circuitContext = result.context;

    const expectedE2 = 7389056n;
    const diff =
      result.result > expectedE2
        ? result.result - expectedE2
        : expectedE2 - result.result;

    expect(diff).toBeLessThan(10000n); // Within 0.01
  });

  test("exp is monotonically increasing", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result1 = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      500000n, // 0.5
      scale
    );
    simulator.circuitContext = result1.context;

    const result2 = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      1000000n, // 1.0
      scale
    );
    simulator.circuitContext = result2.context;

    const result3 = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      1500000n, // 1.5
      scale
    );
    simulator.circuitContext = result3.context;

    expect(result1.result).toBeLessThan(result2.result);
    expect(result2.result).toBeLessThan(result3.result);
  });
});

describe("Level 3: Math Helpers - Natural Logarithm", () => {
  test("ln(1) equals 0", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // ln(1) = 0
    const result = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      scale, // x = 1 (scaled)
      scale
    );
    simulator.circuitContext = result.context;

    expect(result.result).toBe(0n);
  });

  test("ln(e) approximately equals 1", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // ln(e) ≈ 1
    const e = 2718281n; // Approximation of e
    const result = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      e,
      scale
    );
    simulator.circuitContext = result.context;

    // Result should be close to 1000000 (1.0 scaled)
    const diff =
      result.result > scale ? result.result - scale : scale - result.result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });

  test("ln is monotonically increasing", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result1 = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      1000000n, // ln(1)
      scale
    );
    simulator.circuitContext = result1.context;

    const result2 = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      2000000n, // ln(2)
      scale
    );
    simulator.circuitContext = result2.context;

    const result3 = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      3000000n, // ln(3)
      scale
    );
    simulator.circuitContext = result3.context;

    expect(result1.result).toBeLessThan(result2.result);
    expect(result2.result).toBeLessThan(result3.result);
  });

  test("exp(ln(x)) approximately equals x", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;
    const testValue = 5000000n; // 5.0

    // Calculate ln(5)
    const lnResult = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      testValue,
      scale
    );
    simulator.circuitContext = lnResult.context;

    // Calculate exp(ln(5))
    const expResult = simulator.contract.impureCircuits.exp(
      simulator.circuitContext,
      lnResult.result,
      scale
    );
    simulator.circuitContext = expResult.context;

    // Should get back approximately 5.0
    const diff =
      expResult.result > testValue
        ? expResult.result - testValue
        : testValue - expResult.result;

    expect(diff).toBeLessThan(2000n); // Within 0.002 tolerance
  });

  test("ln(2) approximately equals 0.693", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result = simulator.contract.impureCircuits.ln(
      simulator.circuitContext,
      2000000n, // 2.0
      scale
    );
    simulator.circuitContext = result.context;

    // ln(2) ≈ 0.693147 (scaled: 693147)
    const expectedLn2 = 693147n;
    const diff =
      result.result > expectedLn2
        ? result.result - expectedLn2
        : expectedLn2 - result.result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });
});
