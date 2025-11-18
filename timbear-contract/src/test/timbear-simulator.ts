import {
  type CircuitContext,
  QueryContext,
  sampleContractAddress,
  constructorContext,
} from "@midnight-ntwrk/compact-runtime";
import { Contract, type Ledger, ledger } from "../dist/contract/index.cjs";
import { witnesses, type TimbearPrivateState } from "../witnesses.js";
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

  public getLedger(): Ledger {
    return ledger(this.circuitContext.transactionContext.state);
  }

  public getPrivateState(): TimbearPrivateState {
    return this.circuitContext.currentPrivateState;
  }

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

  public resolveMarket(marketId: bigint, outcome: boolean): void {
    const result = this.contract.impureCircuits.resolveMarket(
      this.circuitContext,
      marketId,
      outcome
    );
    this.circuitContext = result.context;
  }

  public claimWinnings(marketId: bigint): bigint {
    const result = this.contract.impureCircuits.claimWinnings(
      this.circuitContext,
      marketId
    );
    this.circuitContext = result.context;
    return result.result;
  }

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

  public setPaused(paused: boolean): void {
    const result = this.contract.impureCircuits.setPaused(
      this.circuitContext,
      paused
    );
    this.circuitContext = result.context;
  }

  public exp(x: bigint, scale: bigint): bigint {
    const result = this.contract.impureCircuits.exp(
      this.circuitContext,
      x,
      scale
    );
    this.circuitContext = result.context;
    return result.result;
  }

  public ln(x: bigint, scale: bigint): bigint {
    const result = this.contract.impureCircuits.ln(
      this.circuitContext,
      x,
      scale
    );
    this.circuitContext = result.context;
    return result.result;
  }

  public div(x: bigint, y: bigint): bigint {
    const result = this.contract.impureCircuits.div(
      this.circuitContext,
      x,
      y
    );
    this.circuitContext = result.context;
    return result.result;
  }

  public mod(x: bigint, y: bigint): bigint {
    const result = this.contract.impureCircuits.mod(
      this.circuitContext,
      x,
      y
    );
    this.circuitContext = result.context;
    return result.result;
  }
}
