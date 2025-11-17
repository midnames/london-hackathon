import type { WitnessContext } from "@midnight-ntwrk/compact-runtime";
import type { Ledger, Witnesses } from "../../../dist/contract/index.cjs";

function _divMod(x: bigint, y: bigint): [bigint, bigint] {
  if (y == 0n) {
    throw new Error("Division by zero");
  }

  const quotient: bigint = x / y;
  const remainder = x % y;

  return [quotient, remainder];
}

function _exp(x: bigint, scale: bigint): bigint {
  const xFloat = Number(x) / Number(scale);

  const result = Math.exp(xFloat);

  const scaledResult = BigInt(Math.floor(result * Number(scale)));

  return scaledResult;
}
function _ln(x: bigint, scale: bigint): bigint {
  if (x <= 0n) {
    throw new Error("Natural logarithm undefined for non-positive values");
  }

  // Convert to FP
  const xFloat = Number(x) / Number(scale);
  const result = Math.log(xFloat);

  // Note: ln can be negative, so we need to handle sign
  const scaledResult = BigInt(Math.floor(result * Number(scale)));

  return scaledResult;
}

export const witnesses = {
  _divMod,
  _exp,
  _ln,
};
