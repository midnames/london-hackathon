/**
 * Helper utilities for Timbear operations
 */

import type { Market } from "../dist/contract/index.cjs";
import { InvalidParameterError } from "../types/errors";

/**
 * Convert public key bytes to ZswapCoinPublicKey struct
 */
export function toZswapPublicKey(bytes: Uint8Array): { bytes: Uint8Array } {
  if (bytes.length !== 32) {
    throw new InvalidParameterError("publicKey", "Must be exactly 32 bytes");
  }
  return { bytes };
}

/**
 * Check if market is currently tradeable
 */
export function isMarketTradeable(market: Market, currentTime: bigint): boolean {
  return market.isActive && !market.isResolved && currentTime < market.deadline;
}

/**
 * Get winning outcome from Maybe type
 */
export function getWinningOutcome(market: Market): boolean | null {
  return market.winningOutcome.is_some ? market.winningOutcome.value : null;
}

/**
 * Calculate total liquidity in market
 */
export function getTotalLiquidity(market: Market): bigint {
  return market.yesShares + market.noShares;
}

/**
 * Calculate time remaining until deadline
 */
export function getTimeRemaining(market: Market, currentTime: bigint): bigint {
  return market.deadline > currentTime ? market.deadline - currentTime : 0n;
}

/**
 * Calculate price impact in basis points (1 bp = 0.01%)
 */
export function calculatePriceImpactBps(
  currentPrice: bigint,
  effectivePrice: bigint,
  scale: bigint
): bigint {
  if (currentPrice === 0n) return 0n;

  const diff =
    effectivePrice > currentPrice
      ? effectivePrice - currentPrice
      : currentPrice - effectivePrice;

  // Return basis points (10000 = 100%)
  return (diff * 10000n * scale) / (currentPrice * scale);
}

/**
 * Format probability from price and liquidity parameter
 */
export function formatProbability(price: bigint, liquidityParam: bigint): string {
  if (liquidityParam === 0n) return "0.00%";
  const percentage = Number((price * 10000n) / liquidityParam) / 100;
  return `${percentage.toFixed(2)}%`;
}

/**
 * Format time remaining as human-readable string
 */
export function formatTimeRemaining(ms: bigint): string {
  const seconds = Number(ms / 1000n);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

/**
 * Convert Maybe type to nullable value
 */
export function maybeToNullable<T>(maybe: {
  is_some: boolean;
  value: T;
}): T | null {
  return maybe.is_some ? maybe.value : null;
}

/**
 * Create a Some value for Maybe type
 */
export function some<T>(value: T): { is_some: boolean; value: T } {
  return { is_some: true, value };
}

/**
 * Create a None value for Maybe type
 */
export function none<T>(): { is_some: boolean; value: T } {
  return { is_some: false, value: undefined as T };
}

/**
 * Calculate slippage percentage (in basis points)
 */
export function calculateSlippage(
  expected: bigint,
  actual: bigint
): bigint {
  if (expected === 0n) return 0n;
  const diff = actual > expected ? actual - expected : expected - actual;
  return (diff * 10000n) / expected;
}

/**
 * Apply slippage tolerance to a value
 */
export function applySlippage(
  value: bigint,
  slippageBps: bigint,
  direction: "max" | "min"
): bigint {
  if (direction === "max") {
    return (value * (10000n + slippageBps)) / 10000n;
  } else {
    return (value * (10000n - slippageBps)) / 10000n;
  }
}

/**
 * Validate market deadline
 */
export function validateDeadline(
  deadline: bigint,
  currentTime: bigint
): boolean {
  return deadline > currentTime;
}

/**
 * Calculate effective price per share
 */
export function calculateEffectivePrice(
  totalCost: bigint,
  shares: bigint,
  liquidityParam: bigint
): bigint {
  if (shares === 0n) return 0n;
  return (totalCost * liquidityParam) / shares;
}
