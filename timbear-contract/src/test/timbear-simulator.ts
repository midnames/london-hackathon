// This file is part of midnightntwrk/london-hackathon
// Copyright (C) 2025 Midnight Foundation
// SPDX-License-Identifier: Apache-2.0
// Licensed under the Apache License, Version 2.0 (the "License");
// You may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import {
  type CircuitContext,
  QueryContext,
  sampleContractAddress,
  constructorContext,
} from "@midnight-ntwrk/compact-runtime";
import {
  Contract,
  type Ledger,
  ledger,
} from "../../../dist/contract/index.cjs";
import { witnesses, type TimbearPrivateState } from "../witnesses.js";

/**
 * Simulator for testing the Timbear betting market contract.
 * This provides an in-memory testing environment for contract operations.
 */
export class TimbearSimulator {
  readonly contract: Contract<TimbearPrivateState>;
  circuitContext: CircuitContext<TimbearPrivateState>;

  constructor() {
    this.contract = new Contract<TimbearPrivateState>(witnesses);
    const {
      currentPrivateState,
      currentContractState,
      currentZswapLocalState,
    } = this.contract.initialState(constructorContext({}, "0".repeat(64)));
    this.circuitContext = {
      currentPrivateState,
      currentZswapLocalState,
      originalState: currentContractState,
      transactionContext: new QueryContext(
        currentContractState.data,
        sampleContractAddress()
      ),
    };
  }

  /**
   * Get the current ledger state
   */
  public getLedger(): Ledger {
    return ledger(this.circuitContext.transactionContext.state);
  }

  /**
   * Get the current private state (empty for this contract)
   */
  public getPrivateState(): TimbearPrivateState {
    return this.circuitContext.currentPrivateState;
  }

  /**
   * Create a new prediction market
   *
   * @param question - The question or event to bet on
   * @param deadline - Unix timestamp when betting closes
   * @param liquidityParam - LMSR liquidity parameter 'b'
   * @returns The market ID
   */
  public createMarket(
    question: string,
    deadline: bigint,
    liquidityParam: bigint
  ): bigint {
    const result = this.contract.impureCircuits.createMarket(
      this.circuitContext,
      question,
      deadline,
      liquidityParam
    );
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Buy shares in a market (place a bet)
   *
   * @param marketId - ID of the market to bet on
   * @param amount - Number of shares to purchase
   * @param isYes - true to bet YES, false to bet NO
   * @param maxCost - Maximum cost willing to pay (slippage protection)
   * @returns The actual cost paid
   */
  public buyShares(
    marketId: bigint,
    amount: bigint,
    isYes: boolean,
    maxCost: bigint
  ): bigint {
    const result = this.contract.impureCircuits.buyShares(
      this.circuitContext,
      marketId,
      amount,
      isYes,
      maxCost
    );
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Sell shares in a market (cash out position)
   *
   * @param marketId - ID of the market
   * @param amount - Number of shares to sell
   * @param isYes - true to sell YES shares, false to sell NO shares
   * @param minRefund - Minimum refund to accept (slippage protection)
   * @returns The actual refund received
   */
  public sellShares(
    marketId: bigint,
    amount: bigint,
    isYes: boolean,
    minRefund: bigint
  ): bigint {
    const result = this.contract.impureCircuits.sellShares(
      this.circuitContext,
      marketId,
      amount,
      isYes,
      minRefund
    );
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Resolve a market with the final outcome (admin only)
   *
   * @param marketId - ID of the market to resolve
   * @param outcome - true if YES won, false if NO won
   */
  public resolveMarket(marketId: bigint, outcome: boolean): void {
    const result = this.contract.impureCircuits.resolveMarket(
      this.circuitContext,
      marketId,
      outcome
    );
    this.circuitContext = result.context;
  }

  /**
   * Claim winnings from a resolved market
   *
   * @param marketId - ID of the resolved market
   * @returns The payout amount
   */
  public claimWinnings(marketId: bigint): bigint {
    const result = this.contract.impureCircuits.claimWinnings(
      this.circuitContext,
      marketId
    );
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Calculate the current price for a market outcome
   *
   * @param marketId - ID of the market
   * @param isYes - true for YES price, false for NO price
   * @returns Price scaled by 1000000 (0-1000000 represents 0%-100%)
   */
  public calculatePrice(marketId: bigint, isYes: boolean): bigint {
    const currentLedger = this.getLedger();
    const market = currentLedger.markets.lookup(marketId);

    const result = this.contract.impureCircuits.calculatePrice(
      this.circuitContext,
      market,
      isYes
    );
    // Note: calculatePrice doesn't modify state, but we still update context
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Calculate the cost to buy shares
   *
   * @param marketId - ID of the market
   * @param amount - Number of shares to buy
   * @param isYes - true for YES shares, false for NO shares
   * @returns The cost in scaled units
   */
  public calculateBuyCost(
    marketId: bigint,
    amount: bigint,
    isYes: boolean
  ): bigint {
    const currentLedger = this.getLedger();
    const market = currentLedger.markets.lookup(marketId);

    const result = this.contract.impureCircuits.calculateBuyCost(
      this.circuitContext,
      market,
      amount,
      isYes
    );
    this.circuitContext = result.context;
    return result.result;
  }

  /**
   * Pause or unpause the system (admin only)
   *
   * @param paused - true to pause, false to unpause
   */
  public setPaused(paused: boolean): void {
    const result = this.contract.impureCircuits.setPaused(
      this.circuitContext,
      paused
    );
    this.circuitContext = result.context;
  }
}
