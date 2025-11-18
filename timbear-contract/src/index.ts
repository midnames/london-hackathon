/**
 * Timbear Prediction Market SDK
 *
 * Main entry point for the Timbear prediction market API.
 * Provides both read and write operations for interacting with Timbear markets.
 */

// ============================================================================
// Core API Client
// ============================================================================

export {
  TimbearClient,
  createTimbearClient,
} from "./api.js";

export type {
  TimbearClientConfig,
  CreateMarketParams,
  CreateMarketResult,
  BuySharesParams,
  BuySharesResult,
  SellSharesParams,
  SellSharesResult,
  Quote,
  MarketFilter,
  UserPositionWithMarket,
  MarketStats,
} from "./api.js";

// ============================================================================
// Write Operations
// ============================================================================

export {
  timbearContractInstance,
  createMarket,
  buyShares,
  sellShares,
  resolveMarket,
  claimWinnings,
  setPaused,
  setAdmin,
  buySharesWithSlippage,
  claimMultipleMarkets,
} from "./timbear-operations.js";

// ============================================================================
// Contract Types
// ============================================================================

export type {
  Market,
  UserPosition,
  Ledger,
} from "./dist/contract/index.cjs";

export { Contract, ledger } from "./dist/contract/index.cjs";
export { witnesses, type TimbearPrivateState } from "./witnesses.js";

// ============================================================================
// Result Types
// ============================================================================

export type {
  Result,
  Success,
  Failure,
} from "./types/results.js";

export {
  success,
  failure,
  wrapAsync,
} from "./types/results.js";

// ============================================================================
// Error Types
// ============================================================================

export {
  TimbearError,
  MarketNotFoundError,
  MarketNotActiveError,
  MarketAlreadyResolvedError,
  MarketDeadlinePassedError,
  ContractPausedError,
  InsufficientSharesError,
  SlippageExceededError,
  InvalidParameterError,
  NetworkError,
} from "./types/errors.js";

// ============================================================================
// Helper Utilities
// ============================================================================

export {
  toZswapPublicKey,
  isMarketTradeable,
  getWinningOutcome,
  getTotalLiquidity,
  getTimeRemaining,
  calculatePriceImpactBps,
  formatProbability,
  formatTimeRemaining,
  maybeToNullable,
  some,
  none,
  calculateSlippage,
  applySlippage,
  validateDeadline,
  calculateEffectivePrice,
} from "./utils/helpers.js";
