/**
 * Timbear Prediction Market - Write Operations
 *
 * This module implements all write/transaction operations for the Timbear
 * prediction market contract using the Midnight SDK pattern.
 */

import type { PublicDataProvider } from "@midnight-ntwrk/midnight-js-types";
import {
  findDeployedContract,
  type ContractProviders,
} from "@midnight-ntwrk/midnight-js-contracts";
import { Contract } from "./dist/contract/index.cjs";
import { witnesses, type TimbearPrivateState } from "./witnesses.js";
import type { Result } from "./types/results.js";
import { success, failure } from "./types/results.js";
import { NetworkError } from "./types/errors.js";

// ============================================================================
// Contract Instance
// ============================================================================

export const timbearContractInstance = new Contract<TimbearPrivateState>(
  witnesses
);

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Join a deployed Timbear contract
 */
async function joinTimbearContract(
  providers: ContractProviders<typeof timbearContractInstance>,
  contractAddress: string
) {
  return await findDeployedContract(providers, {
    contractAddress,
    contract: timbearContractInstance,
    privateStateId: "timbearPrivateState",
    initialPrivateState: {},
  });
}

/**
 * Helper to parse address to bytes format
 */
function parseAddressToBytes(address: string): { bytes: Uint8Array } {
  let hexString = address;
  if (address.startsWith("0x")) {
    hexString = address.slice(2);
  } else if (address.startsWith("0200")) {
    hexString = address.slice(4);
  }

  const bytes = new Uint8Array(Buffer.from(hexString, "hex"));
  return { bytes: bytes.length === 32 ? bytes : bytes.subarray(-32) };
}

// ============================================================================
// Market Creation
// ============================================================================

/**
 * Create a new prediction market
 *
 * @param question - The market question/proposition
 * @param deadline - Unix timestamp in milliseconds when market closes
 * @param liquidityParameter - LMSR liquidity parameter (higher = less slippage)
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers (wallet, public data, etc.)
 * @returns Result with transaction ID and market ID
 */
export async function createMarket(
  question: string,
  deadline: bigint,
  liquidityParameter: bigint,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string; marketId: bigint }>> {
  try {
    // Validation
    if (!question || question.trim().length === 0) {
      return failure(new NetworkError("Question cannot be empty"));
    }
    if (liquidityParameter === 0n) {
      return failure(
        new NetworkError("Liquidity parameter must be greater than 0")
      );
    }

    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.createMarket(
      question,
      deadline,
      liquidityParameter
    );

    return success({
      transactionId: result.public.txId,
      marketId: result.private.result, // The circuit returns the new market ID
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to create market: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

// ============================================================================
// Trading Operations
// ============================================================================

/**
 * Buy YES or NO shares in a market
 *
 * @param marketId - Market ID to trade in
 * @param amount - Number of shares to buy
 * @param isYes - True to buy YES shares, false for NO shares
 * @param maxCost - Maximum acceptable cost (slippage protection)
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID and actual cost
 */
export async function buyShares(
  marketId: bigint,
  amount: bigint,
  isYes: boolean,
  maxCost: bigint,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string; cost: bigint }>> {
  try {
    // Validation
    if (amount === 0n) {
      return failure(new NetworkError("Amount must be greater than 0"));
    }
    if (maxCost === 0n) {
      return failure(new NetworkError("Max cost must be greater than 0"));
    }

    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.buyShares(
      marketId,
      amount,
      isYes,
      maxCost
    );

    return success({
      transactionId: result.public.txId,
      cost: result.private.result, // Circuit returns actual cost
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to buy shares: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

/**
 * Sell YES or NO shares in a market
 *
 * @param marketId - Market ID to trade in
 * @param amount - Number of shares to sell
 * @param isYes - True to sell YES shares, false for NO shares
 * @param minRefund - Minimum acceptable refund (slippage protection)
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID and actual refund
 */
export async function sellShares(
  marketId: bigint,
  amount: bigint,
  isYes: boolean,
  minRefund: bigint,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string; refund: bigint }>> {
  try {
    // Validation
    if (amount === 0n) {
      return failure(new NetworkError("Amount must be greater than 0"));
    }

    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.sellShares(
      marketId,
      amount,
      isYes,
      minRefund
    );

    return success({
      transactionId: result.public.txId,
      refund: result.private.result, // Circuit returns actual refund
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to sell shares: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

// ============================================================================
// Market Resolution
// ============================================================================

/**
 * Resolve a market with the final outcome
 *
 * Only the market creator can resolve their market.
 *
 * @param marketId - Market ID to resolve
 * @param outcome - True if YES won, false if NO won
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID
 */
export async function resolveMarket(
  marketId: bigint,
  outcome: boolean,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string }>> {
  try {
    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.resolveMarket(marketId, outcome);

    return success({
      transactionId: result.public.txId,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to resolve market: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

/**
 * Claim winnings from a resolved market
 *
 * Users can claim their winnings if they hold shares of the winning outcome.
 *
 * @param marketId - Market ID to claim from
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID and amount claimed
 */
export async function claimWinnings(
  marketId: bigint,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string; amount: bigint }>> {
  try {
    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.claimWinnings(marketId);

    return success({
      transactionId: result.public.txId,
      amount: result.private.result, // Circuit returns amount claimed
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to claim winnings: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

// ============================================================================
// Admin Operations
// ============================================================================

/**
 * Pause or unpause the contract (admin only)
 *
 * When paused, no new markets can be created and no trades can occur.
 *
 * @param paused - True to pause, false to unpause
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID
 */
export async function setPaused(
  paused: boolean,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string }>> {
  try {
    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.setPaused(paused);

    return success({
      transactionId: result.public.txId,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to set paused state: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

/**
 * Transfer admin rights to a new address (admin only)
 *
 * @param newAdminAddress - The new admin's public key address (hex string or wallet address)
 * @param contractAddress - Address of the deployed Timbear contract
 * @param providers - Contract providers
 * @returns Result with transaction ID
 */
export async function setAdmin(
  newAdminAddress: string,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<Result<{ transactionId: string }>> {
  try {
    const newAdminBytes = parseAddressToBytes(newAdminAddress);

    const contract = await joinTimbearContract(providers, contractAddress);
    const result = await contract.callTx.setAdmin(newAdminBytes);

    return success({
      transactionId: result.public.txId,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to set admin: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}

// ============================================================================
// Batch Operations
// ============================================================================

/**
 * Buy shares with automatic slippage calculation
 *
 * This helper function gets a quote first, then applies slippage protection.
 *
 * @param marketId - Market ID
 * @param amount - Shares to buy
 * @param isYes - True for YES, false for NO
 * @param slippageBps - Max slippage in basis points (e.g., 500 = 5%)
 * @param contractAddress - Contract address
 * @param providers - Contract providers
 * @param publicDataProvider - Provider for querying state
 * @returns Result with transaction details
 
export async function buySharesWithSlippage(
  marketId: bigint,
  amount: bigint,
  isYes: boolean,
  slippageBps: bigint,
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>,
  publicDataProvider: PublicDataProvider
): Promise<Result<{ transactionId: string; cost: bigint; slippage: bigint }>> {
  try {
    // First, get current state to estimate cost
    const state = await publicDataProvider.queryContractState(contractAddress);
    if (!state) {
      return failure(new NetworkError("Contract state not found"));
    }

    // Import ledger and calculate estimated cost
    const { ledger } = await import("./dist/contract/index.cjs");
    const currentLedger = ledger(state.data);

    if (!currentLedger.markets.member(marketId)) {
      return failure(new NetworkError(`Market ${marketId} not found`));
    }

    const market = currentLedger.markets.lookup(marketId);

    // Simple cost estimation (in production, use calculateBuyCost circuit)
    const totalShares = market.yesShares + market.noShares;
    const estimatedPrice =
      totalShares === 0n
        ? market.liquidityParameter / 2n
        : ((isYes ? market.yesShares : market.noShares) *
            market.liquidityParameter) /
          totalShares;

    const estimatedCost = (amount * estimatedPrice) / market.liquidityParameter;

    // Apply slippage
    const maxCost = (estimatedCost * (10000n + slippageBps)) / 10000n;

    // Execute trade
    const buyResult = await buyShares(
      marketId,
      amount,
      isYes,
      maxCost,
      contractAddress,
      providers
    );

    if (!buyResult.success) return buyResult;

    const actualSlippage =
      buyResult.data.cost > estimatedCost
        ? ((buyResult.data.cost - estimatedCost) * 10000n) / estimatedCost
        : 0n;

    return success({
      transactionId: buyResult.data.transactionId,
      cost: buyResult.data.cost,
      slippage: actualSlippage,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to buy shares with slippage: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}
*/
/**
 * Claim winnings from multiple markets in sequence
 *
 * @param marketIds - Array of market IDs to claim from
 * @param contractAddress - Contract address
 * @param providers - Contract providers
 * @returns Result with array of transaction IDs and total amount claimed
 */
export async function claimMultipleMarkets(
  marketIds: bigint[],
  contractAddress: string,
  providers: ContractProviders<typeof timbearContractInstance>
): Promise<
  Result<{
    transactions: Array<{
      marketId: bigint;
      transactionId: string;
      amount: bigint;
    }>;
    totalClaimed: bigint;
  }>
> {
  try {
    const transactions: Array<{
      marketId: bigint;
      transactionId: string;
      amount: bigint;
    }> = [];
    let totalClaimed = 0n;

    for (const marketId of marketIds) {
      const claimResult = await claimWinnings(
        marketId,
        contractAddress,
        providers
      );

      if (claimResult.success) {
        transactions.push({
          marketId,
          transactionId: claimResult.data.transactionId,
          amount: claimResult.data.amount,
        });
        totalClaimed += claimResult.data.amount;
      }
      // Continue even if one fails
    }

    return success({
      transactions,
      totalClaimed,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to claim from multiple markets: ${
          error instanceof Error ? error.message : String(error)
        }`
      )
    );
  }
}
