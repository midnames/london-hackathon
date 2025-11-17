import type { WitnessContext } from "@midnight-ntwrk/compact-runtime";
import type { Ledger, Witnesses } from "./dist/contract/index.cjs";

// Define the private state type (empty for this contract)
export type TimbearPrivateState = Record<string, never>;

export const witnesses: Witnesses<TimbearPrivateState> = {
  _divMod(
    context: WitnessContext<Ledger, TimbearPrivateState>,
    x: bigint,
    y: bigint
  ): [TimbearPrivateState, [bigint, bigint]] {
    if (y === 0n) {
      throw new Error("Division by zero");
    }

    const quotient = x / y;
    const remainder = x % y;

    // Return unchanged private state and the result
    return [context.privateState, [quotient, remainder]];
  },

  _exp(
    context: WitnessContext<Ledger, TimbearPrivateState>,
    x: bigint,
    scale: bigint
  ): [TimbearPrivateState, bigint] {
    // Convert to floating point for calculation
    const xFloat = Number(x) / Number(scale);

    // Calculate e^x using JavaScript's Math.exp
    const result = Math.exp(xFloat);

    // Scale back to fixed-point and convert to bigint
    const scaledResult = BigInt(Math.floor(result * Number(scale)));

    return [context.privateState, scaledResult];
  },

  _ln(
    context: WitnessContext<Ledger, TimbearPrivateState>,
    x: bigint,
    scale: bigint
  ): [TimbearPrivateState, bigint] {
    if (x <= 0n) {
      throw new Error("Natural logarithm undefined for non-positive values");
    }

    // Convert to floating point for calculation
    const xFloat = Number(x) / Number(scale);

    // Calculate ln(x) using JavaScript's Math.log
    const result = Math.log(xFloat);

    // Scale back to fixed-point and convert to bigint
    // Note: ln can be negative, so we need to handle sign
    const scaledResult = BigInt(Math.floor(result * Number(scale)));

    return [context.privateState, scaledResult];
  },
};
