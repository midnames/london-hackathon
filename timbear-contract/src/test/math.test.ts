// Level 3: Math Helper Tests
import { describe, expect, test } from "bun:test";
import { TimbearSimulator } from "./timbear-simulator.js";

describe("Level 3: Math Helpers - Division and Modulo", () => {
  test("Division with exact result", () => {
    const simulator = new TimbearSimulator();
    // Test 1000 / 10 = 100
    expect(simulator.div(1000n, 10n)).toBe(100n);
  });

  test("Division with remainder", () => {
    const simulator = new TimbearSimulator();
    // Test 100 / 7 = 14 (with remainder 2)
    expect(simulator.div(100n, 7n)).toBe(14n);
  });

  test("Division with large numbers", () => {
    const simulator = new TimbearSimulator();
    // Test 1000000 / 3 = 333333
    expect(simulator.div(1000000n, 3n)).toBe(333333n);
  });

  test("Modulo operation", () => {
    const simulator = new TimbearSimulator();
    // Test 100 % 7 = 2
    expect(simulator.mod(100n, 7n)).toBe(2n);
  });

  test("Modulo with exact division", () => {
    const simulator = new TimbearSimulator();
    // Test 100 % 10 = 0
    expect(simulator.mod(100n, 10n)).toBe(0n);
  });

  test("Division by 1", () => {
    const simulator = new TimbearSimulator();
    expect(simulator.div(12345n, 1n)).toBe(12345n);
  });
});

describe("Level 3: Math Helpers - Exponential Function", () => {
  test("exp(0) equals scale", () => {
    const simulator = new TimbearSimulator();
    // e^0 = 1 (scaled by 1000000 = 1000000)
    const scale = 1000000n;
    expect(simulator.exp(0n, scale)).toBe(scale);
  });

  test("exp(1) approximately equals e", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // e^1 ≈ 2.718281828 (scaled: ~2718281)
    const result = simulator.exp(
      scale, // x = 1 (scaled)
      scale
    );
    // Allow some tolerance for fixed-point arithmetic
    const expectedE = 2718281n;
    const diff = result > expectedE
      ? result - expectedE
      : expectedE - result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });

  test("exp(2) approximately equals e^2", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // e^2 ≈ 7.389056 (scaled: ~7389056)
    const result = simulator.exp(
      2n * scale, // x = 2 (scaled)
      scale
    );

    const expectedE2 = 7389056n;
    const diff = result > expectedE2
      ? result - expectedE2
      : expectedE2 - result;

    expect(diff).toBeLessThan(10000n); // Within 0.01
  });

  test("exp is monotonically increasing", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result1 = simulator.exp(
      500000n, // 0.5
      scale
    );

    const result2 = simulator.exp(
      1000000n, // 1.0
      scale
    );

    const result3 = simulator.exp(
      1500000n, // 1.5
      scale
    );

    expect(result1).toBeLessThan(result2);
    expect(result2).toBeLessThan(result3);
  });
});

describe("Level 3: Math Helpers - Natural Logarithm", () => {
  test("ln(1) equals 0", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // ln(1) = 0
    const result = simulator.ln(
      scale, // x = 1 (scaled)
      scale
    );

    expect(result).toBe(0n);
  });

  test("ln(e) approximately equals 1", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    // ln(e) ≈ 1
    const e = 2718281n; // Approximation of e
    const result = simulator.ln(
      e,
      scale
    );

    // Result should be close to 1000000 (1.0 scaled)
    const diff = result > scale
      ? result - scale
      : scale - result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });

  test("ln is monotonically increasing", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result1 = simulator.ln(
      1000000n, // ln(1)
      scale
    );

    const result2 = simulator.ln(
      2000000n, // ln(2)
      scale
    );

    const result3 = simulator.ln(
      3000000n, // ln(3)
      scale
    );

    expect(result1).toBeLessThan(result2);
    expect(result2).toBeLessThan(result3);
  });

  test("exp(ln(x)) approximately equals x", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;
    const testValue = 5000000n; // 5.0

    // Calculate ln(5)
    const lnResult = simulator.ln(
      testValue,
      scale
    );

    // Calculate exp(ln(5))
    const expResult = simulator.exp(
      lnResult,
      scale
    );

    // Should get back approximately 5.0
    const diff = expResult > testValue
      ? expResult - testValue
      : testValue - expResult;

    expect(diff).toBeLessThan(2000n); // Within 0.002 tolerance
  });

  test("ln(2) approximately equals 0.693", () => {
    const simulator = new TimbearSimulator();
    const scale = 1000000n;

    const result = simulator.ln(
      2000000n, // 2.0
      scale
    );

    // ln(2) ≈ 0.693147 (scaled: 693147)
    const expectedLn2 = 693147n;
    const diff = result > expectedLn2
      ? result - expectedLn2
      : expectedLn2 - result;

    expect(diff).toBeLessThan(1000n); // Within 0.001
  });
});
