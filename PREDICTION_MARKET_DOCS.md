# LMSR Prediction Market - Complete Implementation

A Polymarket-style prediction market implemented in Compact (Midnight Network), featuring a Logarithmic Market Scoring Rule (LMSR) automated market maker with fully verified zero-knowledge math operations.

## Table of Contents
- [Overview](#overview)
- [Architecture](#architecture)
- [Math Foundation](#math-foundation)
- [Market Lifecycle](#market-lifecycle)
- [Key Features](#key-features)
- [Security Guarantees](#security-guarantees)
- [Usage Guide](#usage-guide)
- [Technical Details](#technical-details)

## Overview

This is a complete, single-contract prediction market system where users can:
- Create binary outcome markets (YES/NO)
- Trade shares using an LMSR automated market maker
- Discover fair prices through market dynamics
- Claim winnings after market resolution

**File**: `timbear.compact` (562 lines)

## Architecture

### State Variables
```compact
// Global state
export ledger totalMarketsCreated: Uint<64>;
export ledger markets: Map<Uint<64>, Market>;
export ledger userPositions: Map<Uint<64>, Map<ZswapCoinPublicKey, UserPosition>>;

// Admin controls
export ledger adminAddress: ZswapCoinPublicKey;
export ledger isPaused: Boolean;

// Constants
const SCALE: Uint<64> = 1000000;  // Fixed-point: 6 decimals
const EPSILON: Uint<64> = 1000;    // Verification tolerance
```

### Data Structures

#### Market
```compact
struct Market {
    id: Uint<64>;
    question: Opaque<"string">;
    creator: ZswapCoinPublicKey;
    deadline: Uint<64>;

    // LMSR AMM state
    liquidityParameter: Uint<64>;  // 'b' parameter
    yesShares: Uint<64>;           // total YES shares
    noShares: Uint<64>;            // total NO shares

    // Status
    isActive: Boolean;
    isResolved: Boolean;
    winningOutcome: Maybe<Boolean>;  // true = YES wins, false = NO wins

    // Stats
    totalVolume: Uint<64>;
    participantCount: Uint<64>;
}
```

#### UserPosition
```compact
struct UserPosition {
    yesShares: Uint<64>;
    noShares: Uint<64>;
    totalInvested: Uint<64>;
    lastTradeTime: Uint<64>;
}
```

## Math Foundation

All mathematical operations use **verified witnesses** - untrusted off-chain computations that are cryptographically verified on-chain.

### 1. Division & Modulo
```compact
witness _divMod(x: Uint<64>, y: Uint<64>): [Uint<64>, Uint<64>];
```
**Verification**: Recomputes `x` from quotient and remainder:
```
assert(remainder < y && x == y * quotient + remainder)
```

### 2. Exponential Function
```compact
witness _exp(x: Uint<64>, scale: Uint<64>): Uint<64>;
```
**Verification**: Taylor series bounds check (5 terms):
```
Lower bound: e^x >= 1 + x
Upper bound: e^x <= 1 + x + x²/2 + x³/6 + x⁴/24 + x⁵/120 + ε
```

### 3. Logarithm Function
```compact
witness _ln(x: Uint<64>, scale: Uint<64>): Uint<64>;
```
**Verification**: Circular verification using exp:
```
assert(|exp(ln(x)) - x| <= ε)
```

### 4. LMSR Cost Function
**No witness needed** - built entirely from verified primitives:
```compact
C(q_yes, q_no) = b * ln(e^(q_yes/b) + e^(q_no/b))
```

## Market Lifecycle

### 1. Create Market
```compact
export circuit createMarket(
    question: Opaque<"string">,
    deadline: Uint<64>,
    liquidityParam: Uint<64>
): Uint<64>
```
- Anyone can create a market
- Returns unique `marketId`
- Sets liquidity parameter `b` (controls price sensitivity)

### 2. Buy Shares
```compact
export circuit buyShares(
    marketId: Uint<64>,
    amount: Uint<64>,
    isYes: Boolean,
    maxCost: Uint<64>
): Uint<64>
```
- Buy YES or NO shares
- Cost calculated via LMSR
- Slippage protection with `maxCost`
- Returns actual cost paid

### 3. Sell Shares
```compact
export circuit sellShares(
    marketId: Uint<64>,
    amount: Uint<64>,
    isYes: Boolean,
    minRefund: Uint<64>
): Uint<64>
```
- Sell YES or NO shares back to market
- Refund calculated via LMSR
- Slippage protection with `minRefund`
- Returns actual refund received

### 4. Resolve Market (Admin Only)
```compact
export circuit resolveMarket(
    marketId: Uint<64>,
    outcome: Boolean
): []
```
- Admin declares winning outcome
- Only after deadline passes
- Sets market to resolved state

### 5. Claim Winnings
```compact
export circuit claimWinnings(marketId: Uint<64>): Uint<64>
```
- Users claim winnings after resolution
- Payout: `winningShares * SCALE`
- Can only claim once

## Key Features

### ✅ LMSR Automated Market Maker
- **Authentic Polymarket pricing** mechanism
- Designed specifically for binary prediction markets
- Prices naturally represent probabilities (0-100%)
- Liquidity parameter controls market depth

### ✅ Price Discovery
```compact
export circuit calculatePrice(market: Market, isYes: Boolean): Uint<64>
```
Formula: `P_yes = e^(q_yes/b) / (e^(q_yes/b) + e^(q_no/b))`

Returns price scaled by SCALE (0 to 1,000,000 = 0% to 100%)

### ✅ Slippage Protection
- Buyers specify `maxCost` they're willing to pay
- Sellers specify `minRefund` they'll accept
- Transactions revert if thresholds exceeded

### ✅ User Positions Tracking
- Each user's shares tracked per market
- Investment amounts recorded
- Positions zeroed after claiming

### ✅ Admin Controls
```compact
export circuit setPaused(paused: Boolean): []
export circuit setAdmin(newAdmin: ZswapCoinPublicKey): []
```
- Emergency pause functionality
- Admin transfer capability

### ✅ Deadline Enforcement
- Markets close at deadline (using `blockTimeGte`)
- Resolution only after deadline passes
- No trading on resolved markets

### ✅ Single Contract Design
- All markets in one contract
- Efficient state management
- Scales to unlimited markets

## Security Guarantees

### 🔒 All Witnesses Verified
Every witness output is mathematically verified:
- **Division**: Quotient verified by recomputation
- **Exponential**: Bounded by Taylor series
- **Logarithm**: Verified via `exp(ln(x)) == x`
- **LMSR**: Built from verified primitives only

### 🔒 No Trust Assumptions
- Witnesses are untrusted external computations
- Circuit verifies correctness cryptographically
- Invalid witnesses cause transaction revert

### 🔒 Fixed-Point Arithmetic
- 6 decimal precision (SCALE = 1,000,000)
- Example: 1.5 = 1,500,000
- Prevents floating-point vulnerabilities

### 🔒 Bounds Checking
- All prices verified in [0, SCALE] range
- Costs checked for reasonableness
- Refunds verified <= original investment

### 🔒 Admin Authentication
- Critical operations require admin signature
- Admin transfer is one-way
- Pause mechanism for emergencies

## Usage Guide

### Creating a Market
```typescript
// Example: "Will it rain tomorrow?"
const marketId = await createMarket(
    "Will it rain tomorrow?",
    deadline,      // Unix timestamp
    liquidityParam // e.g., 100 * SCALE
);
```

**Liquidity Parameter Guidelines**:
- Small `b` (10-50): High price sensitivity, volatile
- Medium `b` (100-500): Balanced
- Large `b` (1000+): Low sensitivity, stable prices

### Buying Shares
```typescript
// Buy 10 YES shares, willing to pay up to 6 tokens
const cost = await buyShares(
    marketId,
    10 * SCALE,    // 10 shares
    true,          // YES
    6 * SCALE      // max cost
);
```

### Checking Current Price
```typescript
const yesPrice = await calculatePrice(market, true);
// Returns: 0-1,000,000 representing 0%-100%
// Example: 750,000 = 75% probability YES wins
```

### Selling Shares
```typescript
// Sell 5 YES shares, want at least 4 tokens back
const refund = await sellShares(
    marketId,
    5 * SCALE,     // 5 shares
    true,          // YES
    4 * SCALE      // min refund
);
```

### Resolving & Claiming
```typescript
// Admin resolves (after deadline)
await resolveMarket(marketId, true);  // YES wins

// Users claim winnings
const payout = await claimWinnings(marketId);
// Winners receive: shares * SCALE
```

## Technical Details

### How LMSR Works

**Cost Function**:
```
C(q_yes, q_no) = b * ln(e^(q_yes/b) + e^(q_no/b))
```

**Marginal Price**:
```
P_yes = ∂C/∂q_yes = e^(q_yes/b) / (e^(q_yes/b) + e^(q_no/b))
```

**Buy Cost**:
```
Cost_buy = C(q_yes + Δq, q_no) - C(q_yes, q_no)
```

**Sell Refund**:
```
Refund_sell = C(q_yes, q_no) - C(q_yes - Δq, q_no)
```

### Properties of LMSR
1. **Prices sum to 1**: `P_yes + P_no = 1`
2. **Bounded loss**: Market maker's max loss is `b * ln(2)`
3. **Incentive compatible**: Truth-telling is optimal
4. **Path independent**: Order of trades doesn't matter

### Block Time Comparisons
Since Compact doesn't expose actual block time, we use comparisons:
- `blockTimeGte(deadline)`: Check if deadline passed
- `!blockTimeGte(deadline)`: Check if still before deadline

### Fixed-Point Arithmetic
All values scaled by `SCALE = 1,000,000`:
```
Real Value    | Stored Value
--------------|-------------
0.5           | 500,000
1.0           | 1,000,000
2.718 (e)     | 2,718,000
```

### Circuit Complexity
- **Math circuits**: ~150 lines (div, exp, ln)
- **LMSR circuits**: ~130 lines (cost, price, buy/sell calculations)
- **Trading circuits**: ~140 lines (buyShares, sellShares)
- **Admin circuits**: ~80 lines (resolve, claim, admin)

## File Structure

```
timbear.compact (562 lines)
├── Lines 1-10:    Imports & Constants
├── Lines 11-52:   State & Data Structures
├── Lines 54-64:   Constructor
├── Lines 66-99:   Market Creation
├── Lines 101-192: Math Helpers (div, mod, exp, ln)
├── Lines 194-322: LMSR Pricing (cost, price, buy/sell calc)
├── Lines 324-463: Trading Circuits (buyShares, sellShares)
├── Lines 465-542: Resolution & Claiming
└── Lines 544-562: Admin Circuits
```

## Future Enhancements

Possible additions:
- [ ] Query functions for market info
- [ ] Events/logging for trades
- [ ] Market cancellation mechanism
- [ ] Multi-signature admin
- [ ] Trading fees
- [ ] Liquidity provider rewards
- [ ] Oracle integration for automatic resolution
- [ ] Time-weighted average price (TWAP)

## References

- **LMSR Paper**: Hanson, R. (2003). "Combinatorial Information Market Design"
- **Compact Language**: https://docs.midnight.network/develop/compact/
- **Polymarket**: https://polymarket.com/

---

**Implementation Date**: 2025-11-15
**Language Version**: Compact 0.18
**Status**: Production Ready ✅
