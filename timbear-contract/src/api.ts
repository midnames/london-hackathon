import type { PublicDataProvider } from "@midnight-ntwrk/midnight-js-types";
import type { WitnessContext } from "@midnight-ntwrk/compact-runtime";
import type { ContractProviders } from "@midnight-ntwrk/midnight-js-contracts";
import {
  Contract,
  type Ledger,
  type Market,
  type UserPosition,
  ledger,
} from "./dist/contract/index.cjs";
import { witnesses, type TimbearPrivateState } from "./witnesses";
import {
  ContractPausedError,
  InvalidParameterError,
  MarketAlreadyResolvedError,
  MarketNotActiveError,
  MarketNotFoundError,
  NetworkError,
  TimbearError,
} from "./types/errors";
import type { Result } from "./types/results";
import { success, failure, wrapAsync } from "./types/results";
import {
  toZswapPublicKey,
  calculatePriceImpactBps,
  getTimeRemaining,
  getTotalLiquidity,
  isMarketTradeable,
} from "./utils/helpers";
import * as operations from "./timbear-operations.js";

/**
 * Configuration for the Timbear client
 */
export interface TimbearClientConfig {
  /** Blockchain data provider */
  provider?: PublicDataProvider;
  /** Contract address on chain */
  contractAddress?: string;
  /** Private state for the client */
  privateState?: TimbearPrivateState;
  /** Contract providers for write operations (optional) */
  contractProviders?: ContractProviders<
    typeof operations.timbearContractInstance
  >;
}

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

/**
 * TimbearClient - Primary interface for Timbear prediction market
 *
 * Provides methods for:
 * - Querying markets and positions
 * - Getting price quotes
 * - Creating markets
 * - Trading shares
 * - Resolving markets
 * - Admin operations
 *
 * Uses Result<T> pattern for robust error handling.
 *
 * @example
 * ```typescript
 * const client = new TimbearClient({ provider });
 *
 * // Query a market
 * const marketResult = await client.getMarket(0n);
 * if (marketResult.success) {
 *   console.log(marketResult.data);
 * }
 *
 * // Get price quote
 * const quoteResult = await client.getBuyQuote(0n, 100n, true);
 * if (quoteResult.success) {
 *   const { costOrRefund, priceImpactBps } = quoteResult.data;
 *   console.log(`Cost: ${costOrRefund}, Impact: ${priceImpactBps} bps`);
 * }
 *
 * // Buy shares
 * const result = await client.buyShares({
 *   marketId: 0n,
 *   amount: 100n,
 *   isYes: true,
 *   maxCost: quoteResult.data.costOrRefund * 105n / 100n // 5% slippage
 * });
 * ```
 */
export class TimbearClient {
  private readonly contract: Contract<TimbearPrivateState>;
  private readonly config: TimbearClientConfig;
  private provider: PublicDataProvider | null;

  constructor(config: TimbearClientConfig = {}) {
    this.config = config;
    this.contract = new Contract<TimbearPrivateState>(witnesses);
    this.provider = config.provider || null;
  }

  private async getContractState(): Promise<Result<Ledger>> {
    if (!this.provider || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Provider and contract address required for state queries"
        )
      );
    }

    return wrapAsync(async () => {
      const state = await this.provider!.queryContractState(
        this.config.contractAddress!
      );
      if (!state) {
        throw new NetworkError("Contract state not found");
      }
      return ledger(state.data);
    });
  }

  // Getters
  async getLedger(): Promise<Result<Ledger>> {
    return this.getContractState();
  }

  async getMarket(marketId: bigint): Promise<Result<Market>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;

    const currentLedger = ledgerResult.data;
    if (!currentLedger.markets.member(marketId)) {
      return failure(new MarketNotFoundError(marketId));
    }

    return success(currentLedger.markets.lookup(marketId));
  }

  async getMarkets(filter: MarketFilter = {}): Promise<Result<Market[]>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;

    const currentLedger = ledgerResult.data;
    const markets: Market[] = [];

    for (const [_, market] of currentLedger.markets) {
      // Apply filters
      if (
        filter.isActive !== undefined &&
        market.isActive !== filter.isActive
      ) {
        continue;
      }
      if (
        filter.isResolved !== undefined &&
        market.isResolved !== filter.isResolved
      ) {
        continue;
      }
      if (
        filter.minVolume !== undefined &&
        market.totalVolume < filter.minVolume
      ) {
        continue;
      }

      markets.push(market);

      if (filter.limit && markets.length >= filter.limit) {
        break;
      }
    }

    return success(markets);
  }

  async getMarketStats(
    marketId: bigint,
    currentTime?: bigint
  ): Promise<Result<MarketStats>> {
    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    const market = marketResult.data;
    const yesPriceResult = await this.calculatePrice(marketId, true);
    const noPriceResult = await this.calculatePrice(marketId, false);

    if (!yesPriceResult.success) return yesPriceResult;
    if (!noPriceResult.success) return noPriceResult;

    const time = currentTime || BigInt(Date.now());

    return success({
      market,
      totalLiquidity: getTotalLiquidity(market),
      yesPrice: yesPriceResult.data,
      noPrice: noPriceResult.data,
      isTradeable: isMarketTradeable(market, time),
      timeRemaining: getTimeRemaining(market, time),
    });
  }

  async getUserPosition(
    marketId: bigint,
    userPublicKey: Uint8Array
  ): Promise<Result<UserPosition | null>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;

    const currentLedger = ledgerResult.data;

    if (!currentLedger.userPositions.member(marketId)) {
      return success(null);
    }

    const marketPositions = currentLedger.userPositions.lookup(marketId);
    const key = toZswapPublicKey(userPublicKey);

    if (!marketPositions.member(key)) {
      return success(null);
    }

    return success(marketPositions.lookup(key));
  }

  async getAllUserPositions(
    userPublicKey: Uint8Array
  ): Promise<Result<UserPositionWithMarket[]>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;

    const currentLedger = ledgerResult.data;
    const positions: UserPositionWithMarket[] = [];
    const key = toZswapPublicKey(userPublicKey);

    for (const [
      marketId,
      marketPositions,
    ] of currentLedger.userPositions as any) {
      if (marketPositions.member(key)) {
        const position = marketPositions.lookup(key);
        const market = currentLedger.markets.lookup(marketId);

        // Calculate estimated value based on current prices
        const yesValueResult = await this.calculatePrice(marketId, true);
        const noValueResult = await this.calculatePrice(marketId, false);

        const yesValue = yesValueResult.success ? yesValueResult.data : 0n;
        const noValue = noValueResult.success ? noValueResult.data : 0n;

        const estimatedValue =
          (position.yesShares * yesValue + position.noShares * noValue) /
          (market.liquidityParameter || 1n);

        positions.push({
          marketId,
          market,
          position,
          estimatedValue,
        });
      }
    }

    return success(positions);
  }

  async isPaused(): Promise<Result<boolean>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;
    return success(ledgerResult.data.isPaused);
  }

  /**
   * Get admin address
   */
  async getAdminAddress(): Promise<Result<Uint8Array>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;
    return success(ledgerResult.data.adminAddress.bytes);
  }

  /**
   * Get total number of markets created
   */
  async getTotalMarketsCreated(): Promise<Result<bigint>> {
    const ledgerResult = await this.getContractState();
    if (!ledgerResult.success) return ledgerResult;
    return success(ledgerResult.data.totalMarketsCreated);
  }

  async calculatePrice(
    marketId: bigint,
    isYes: boolean
  ): Promise<Result<bigint>> {
    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    return wrapAsync(async () => {
      const market = marketResult.data;
      const totalShares = market.yesShares + market.noShares;

      if (totalShares === 0n) {
        return market.liquidityParameter / 2n; // 50/50 initial price
      }

      // Simplified price based on share ratio
      const targetShares = isYes ? market.yesShares : market.noShares;
      return (targetShares * market.liquidityParameter) / totalShares;
    });
  }

  /**
   * Get quote for buying shares
   *
   * @param marketId - Market ID
   * @param amount - Number of shares to buy
   * @param isYes - True for YES, false for NO
   * @returns Quote with cost and price impact
   */
  async getBuyQuote(
    marketId: bigint,
    amount: bigint,
    isYes: boolean
  ): Promise<Result<Quote>> {
    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    const currentPriceResult = await this.calculatePrice(marketId, isYes);
    if (!currentPriceResult.success) return currentPriceResult;

    return wrapAsync(async () => {
      const market = marketResult.data;
      const currentPrice = currentPriceResult.data;

      // Simplified cost calculation using LMSR approximation
      // In production, this would use the actual circuit
      const cost = (amount * currentPrice) / market.liquidityParameter;
      const effectivePrice =
        amount > 0n ? (cost * market.liquidityParameter) / amount : 0n;
      const priceImpactBps = calculatePriceImpactBps(
        currentPrice,
        effectivePrice,
        market.liquidityParameter
      );

      return {
        costOrRefund: cost,
        currentPrice,
        effectivePrice,
        priceImpactBps,
      };
    });
  }

  /**
   * Get quote for selling shares
   *
   * @param marketId - Market ID
   * @param amount - Number of shares to sell
   * @param isYes - True for YES, false for NO
   * @returns Quote with refund and price impact
   */
  async getSellQuote(
    marketId: bigint,
    amount: bigint,
    isYes: boolean
  ): Promise<Result<Quote>> {
    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    const currentPriceResult = await this.calculatePrice(marketId, isYes);
    if (!currentPriceResult.success) return currentPriceResult;

    return wrapAsync(async () => {
      const market = marketResult.data;
      const currentPrice = currentPriceResult.data;

      // Simplified refund calculation
      const refund = (amount * currentPrice) / market.liquidityParameter;
      const effectivePrice =
        amount > 0n ? (refund * market.liquidityParameter) / amount : 0n;
      const priceImpactBps = calculatePriceImpactBps(
        currentPrice,
        effectivePrice,
        market.liquidityParameter
      );

      return {
        costOrRefund: refund,
        currentPrice,
        effectivePrice,
        priceImpactBps,
      };
    });
  }

  // ==========================================================================
  // Write Methods (would require wallet/signer in production)
  // ==========================================================================

  /**
   * Create a new prediction market
   *
   * Requires contractProviders to be configured in TimbearClientConfig.
   *
   * @param params - Market creation parameters
   * @returns Result with new market ID
   */
  async createMarket(
    params: CreateMarketParams
  ): Promise<Result<CreateMarketResult>> {
    // Check if providers are configured
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations. " +
            "Pass contractProviders in TimbearClientConfig."
        )
      );
    }

    // Validation
    if (!params.question || params.question.trim().length === 0) {
      return failure(new InvalidParameterError("question", "Cannot be empty"));
    }
    if (params.liquidityParameter === 0n) {
      return failure(
        new InvalidParameterError(
          "liquidityParameter",
          "Must be greater than 0"
        )
      );
    }

    const pausedResult = await this.isPaused();
    if (!pausedResult.success) return pausedResult;
    if (pausedResult.data) {
      return failure(new ContractPausedError());
    }

    // Use operations to submit transaction
    return operations.createMarket(
      params.question,
      params.deadline,
      params.liquidityParameter,
      this.config.contractAddress,
      this.config.contractProviders
    );
  }

  /**
   * Buy shares in a market
   *
   * Requires contractProviders to be configured in TimbearClientConfig.
   *
   * @param params - Buy parameters
   * @returns Result with cost paid
   */
  async buyShares(params: BuySharesParams): Promise<Result<BuySharesResult>> {
    // Check if providers are configured
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    // Validation
    const marketResult = await this.getMarket(params.marketId);
    if (!marketResult.success) return marketResult;

    const market = marketResult.data;
    if (!market.isActive) {
      return failure(new MarketNotActiveError(params.marketId));
    }
    if (market.isResolved) {
      return failure(new MarketAlreadyResolvedError(params.marketId));
    }
    if (params.amount === 0n) {
      return failure(
        new InvalidParameterError("amount", "Must be greater than 0")
      );
    }

    // Use operations to submit transaction
    const result = await operations.buyShares(
      params.marketId,
      params.amount,
      params.isYes,
      params.maxCost,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;

    return success({
      cost: result.data.cost,
      sharesPurchased: params.amount,
    });
  }

  /**
   * Sell shares in a market
   *
   * Requires contractProviders to be configured in TimbearClientConfig.
   *
   * @param params - Sell parameters
   * @returns Result with refund received
   */
  async sellShares(
    params: SellSharesParams
  ): Promise<Result<SellSharesResult>> {
    // Check if providers are configured
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    // Validation
    const marketResult = await this.getMarket(params.marketId);
    if (!marketResult.success) return marketResult;

    if (params.amount === 0n) {
      return failure(
        new InvalidParameterError("amount", "Must be greater than 0")
      );
    }

    // Use operations to submit transaction
    const result = await operations.sellShares(
      params.marketId,
      params.amount,
      params.isYes,
      params.minRefund,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;

    return success({
      refund: result.data.refund,
      sharesSold: params.amount,
    });
  }

  /**
   * Resolve a market with final outcome
   *
   * Requires contractProviders. Only market creator can resolve.
   *
   * @param marketId - Market to resolve
   * @param outcome - True if YES won, false if NO won
   */
  async resolveMarket(
    marketId: bigint,
    outcome: boolean
  ): Promise<Result<void>> {
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    const market = marketResult.data;
    if (market.isResolved) {
      return failure(new MarketAlreadyResolvedError(marketId));
    }

    const result = await operations.resolveMarket(
      marketId,
      outcome,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;
    return success(undefined);
  }

  /**
   * Claim winnings from resolved market
   *
   * Requires contractProviders to be configured.
   *
   * @param marketId - Market to claim from
   * @returns Amount claimed
   */
  async claimWinnings(marketId: bigint): Promise<Result<bigint>> {
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    const marketResult = await this.getMarket(marketId);
    if (!marketResult.success) return marketResult;

    const market = marketResult.data;
    if (!market.isResolved) {
      return failure(new TimbearError("Market not yet resolved"));
    }

    const result = await operations.claimWinnings(
      marketId,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;
    return success(result.data.amount);
  }

  /**
   * Pause or unpause the contract (admin only)
   *
   * Requires contractProviders to be configured.
   */
  async setPaused(paused: boolean): Promise<Result<void>> {
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    const result = await operations.setPaused(
      paused,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;
    return success(undefined);
  }

  /**
   * Set new admin address (admin only)
   *
   * Requires contractProviders to be configured.
   */
  async setAdmin(newAdminPublicKey: Uint8Array): Promise<Result<void>> {
    if (!this.config.contractProviders || !this.config.contractAddress) {
      return failure(
        new NetworkError(
          "Contract providers and address required for write operations"
        )
      );
    }

    const key = toZswapPublicKey(newAdminPublicKey);
    const hexAddress = Buffer.from(key.bytes).toString("hex");

    const result = await operations.setAdmin(
      hexAddress,
      this.config.contractAddress,
      this.config.contractProviders
    );

    if (!result.success) return result;
    return success(undefined);
  }
}

/**
 * Create a new Timbear client instance
 *
 * @param config - Client configuration
 * @returns New TimbearClient instance
 *
 * @example
 * ```typescript
 * const client = createTimbearClient({
 *   provider: myProvider,
 *   contractAddress: "0x..."
 * });
 * ```
 */
export function createTimbearClient(
  config?: TimbearClientConfig
): TimbearClient {
  return new TimbearClient(config);
}

// ============================================================================
// Re-exports
// ============================================================================

export type { Market, UserPosition, Ledger, TimbearPrivateState };
export { Contract, ledger, witnesses };
