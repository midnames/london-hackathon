import type { UserPosition } from "../api";
import type { Market } from "../dist/contract/index.cjs";
/**
 * Market creation parameters
 */
export interface CreateMarketParams {
  /** The question or proposition */
  question: string;
  /** Deadline timestamp (milliseconds) */
  deadline: bigint;
  /** LMSR liquidity parameter */
  liquidityParameter: bigint;
}

/**
 * Result of creating a market
 */
export interface CreateMarketResult {
  /** The new market ID */
  marketId: bigint;
}

/**
 * Parameters for buying shares
 */
export interface BuySharesParams {
  /** Market ID */
  marketId: bigint;
  /** Number of shares to buy */
  amount: bigint;
  /** True for YES shares, false for NO */
  isYes: boolean;
  /** Maximum acceptable cost (slippage protection) */
  maxCost: bigint;
}

/**
 * Result of buying shares
 */
export interface BuySharesResult {
  /** Actual cost paid */
  cost: bigint;
  /** Shares purchased */
  sharesPurchased: bigint;
}

/**
 * Parameters for selling shares
 */
export interface SellSharesParams {
  /** Market ID */
  marketId: bigint;
  /** Number of shares to sell */
  amount: bigint;
  /** True for YES shares, false for NO */
  isYes: boolean;
  /** Minimum acceptable refund (slippage protection) */
  minRefund: bigint;
}

/**
 * Result of selling shares
 */
export interface SellSharesResult {
  /** Actual refund received */
  refund: bigint;
  /** Shares sold */
  sharesSold: bigint;
}

/**
 * Buy/sell quote with price information
 */
export interface Quote {
  /** Estimated cost (buy) or refund (sell) */
  costOrRefund: bigint;
  /** Current market price */
  currentPrice: bigint;
  /** Effective price per share */
  effectivePrice: bigint;
  /** Price impact percentage (scaled by 1e6 = 0.01%) */
  priceImpactBps: bigint;
}

/**
 * Market query filters
 */
export interface MarketFilter {
  /** Filter by active status */
  isActive?: boolean;
  /** Filter by resolved status */
  isResolved?: boolean;
  /** Only markets with volume above this threshold */
  minVolume?: bigint;
  /** Maximum number of results */
  limit?: number;
}

/**
 * User position with market data
 */
export interface UserPositionWithMarket {
  marketId: bigint;
  market: Market;
  position: UserPosition;
  /** Estimated current value of the position */
  estimatedValue: bigint;
}

/**
 * Market statistics
 */
export interface MarketStats {
  market: Market;
  /** Total liquidity (yes + no shares) */
  totalLiquidity: bigint;
  /** Current YES price */
  yesPrice: bigint;
  /** Current NO price */
  noPrice: bigint;
  /** Whether market is currently tradeable */
  isTradeable: boolean;
  /** Time remaining until deadline (0 if passed) */
  timeRemaining: bigint;
}
