# Timbear Contract Test Suite Documentation

This document explains all tests in the Timbear betting market contract test suite. Tests are organized from simple to complex across 7 test files.

---

## 📁 basic.test.ts - Levels 1-2: Basic Setup & Market Creation

### Level 1: Basic Setup & Initialization

**Contract initializes with correct default state**
- Verifies the contract starts with 0 markets created
- Checks that the system is not paused
- Confirms markets and user positions maps are empty

**Admin address is set correctly**
- Validates that an admin address is assigned on initialization
- Ensures it's a valid 32-byte ZswapCoinPublicKey

**Markets map is empty on initialization**
- Double-checks the markets map has size 0

**Private state is empty**
- Confirms no private state is stored (empty object)

### Level 2: Market Creation

**Create market - Happy path**
- Creates a market with valid parameters
- Verifies market ID is 0 for the first market
- Checks all market fields are set correctly (question, deadline, liquidity, shares, status, etc.)

**Create multiple markets - IDs increment correctly**
- Creates 3 markets sequentially
- Verifies IDs increment (0, 1, 2)
- Checks totalMarketsCreated counter increases
- Validates each market stores its unique data

**Create market with zero liquidity parameter - Should fail**
- Attempts to create a market with liquidityParameter = 0
- Expects transaction to fail/throw error

**Create market when system is paused - Should fail**
- Pauses the system
- Attempts to create a market
- Expects transaction to fail

**Market creator is set correctly**
- Verifies the creator field is a valid 32-byte public key

**Market deadline is stored correctly**
- Checks the deadline timestamp is stored exactly as provided

---

## 📁 math.test.ts - Level 3: Math Helper Tests

### Division and Modulo

**Division with exact result**
- Tests `div(100, 10)` returns `10`

**Division with remainder**
- Tests `div(100, 7)` returns `14` (quotient only)

**Division with large numbers**
- Tests `div(1000000, 3)` returns `333333`

**Modulo operation**
- Tests `mod(100, 7)` returns `2` (remainder)

**Modulo with exact division**
- Tests `mod(100, 10)` returns `0` (no remainder)

**Division by 1**
- Tests `div(12345, 1)` returns `12345` (identity)

### Exponential Function

**exp(0) equals scale**
- Verifies `exp(0)` returns `1.0` (scaled as 1000000)
- Mathematical property: e^0 = 1

**exp(1) approximately equals e**
- Tests `exp(1)` ≈ 2.718281 (scaled: ~2718281)
- Allows small tolerance for fixed-point arithmetic

**exp(2) approximately equals e^2**
- Tests `exp(2)` ≈ 7.389056 (scaled: ~7389056)

**exp is monotonically increasing**
- Verifies exp(0.5) < exp(1.0) < exp(1.5)
- Ensures function behaves correctly

### Natural Logarithm

**ln(1) equals 0**
- Verifies `ln(1)` returns `0`
- Mathematical property: ln(1) = 0

**ln(e) approximately equals 1**
- Tests `ln(2.718281)` ≈ 1.0 (scaled: ~1000000)

**ln is monotonically increasing**
- Verifies ln(1) < ln(2) < ln(3)

**exp(ln(x)) approximately equals x**
- Tests round-trip: `exp(ln(5))` ≈ 5
- Verifies inverse relationship

**ln(2) approximately equals 0.693**
- Tests `ln(2)` ≈ 0.693147 (known value)

---

## 📁 pricing.test.ts - Level 4: LMSR Pricing Tests

### LMSR Cost Function

**lmsrCost with zero shares**
- Tests cost when no shares exist
- Should equal `b * ln(2)` ≈ 693147

**lmsrCost with equal shares**
- Tests cost when YES shares = NO shares
- Verifies result is positive

**lmsrCost increases with YES shares**
- Adds YES shares incrementally (0 → 100 → 200)
- Verifies cost increases each time

**lmsrCost increases with NO shares**
- Adds NO shares and verifies cost increases

**lmsrCost is symmetric for YES and NO**
- Tests cost(YES=100, NO=0) = cost(YES=0, NO=100)
- Verifies market maker is unbiased

### Price Calculation

**calculatePrice with new market - Should be ~50/50**
- New market with no trades should have prices ≈ 500000 (50%)
- YES + NO prices should sum to ≈ 1000000 (100%)

**calculatePrice after simulated YES shares increase**
- Buys YES shares
- Verifies YES price > 50%
- Verifies NO price < 50%

**calculatePrice after simulated NO shares increase**
- Buys NO shares
- Verifies NO price > 50%
- Verifies YES price < 50%

**Prices sum to approximately 100%**
- After various trades, YES + NO ≈ 1000000

**Price is always between 0% and 100%**
- Tests multiple trades
- Ensures 0 ≤ price ≤ 1000000 always holds

### Buy/Sell Cost Calculation

**calculateBuyCost returns positive cost**
- Buying shares always costs something

**Buying more shares costs more**
- Tests cost(10) < cost(20) < cost(50)

**Cost increases when buying more of the expensive outcome**
- After buying YES shares (making YES expensive)
- Buying more YES costs more than buying NO

**calculateBuyCost with different liquidity parameters**
- Lower liquidity → higher price impact
- Higher liquidity → lower price impact

**Buy cost is less than amount * 1000000**
- Cost should never exceed buying at 100% probability

**Sequential buy costs increase (slippage)**
- First 10 shares are cheaper than next 10 shares
- Demonstrates price slippage

---

## 📁 trading.test.ts - Levels 5-6: Trading & Market Dynamics

### Level 5: Buy Shares - Happy Path

**Buy YES shares successfully**
- Buys 10 YES shares
- Verifies market state updates (yesShares = 10)
- Checks totalVolume increases

**Buy NO shares successfully**
- Buys 15 NO shares
- Verifies market state updates (noShares = 15)

**User position is created after first purchase**
- Initially no position exists
- After buying, position is created with correct shares and totalInvested

**User position updates on subsequent purchases**
- Buys 10, then 5 more YES shares
- Position shows 15 total YES shares
- totalInvested = sum of both costs

**Total volume increases with each trade**
- Verifies totalVolume = sum of all trade costs

**Cost respects maxCost limit**
- Sets maxCost above actual cost
- Transaction succeeds and cost ≤ maxCost

### Buy Shares - Validation

**Buying with maxCost too low - Should fail**
- Sets maxCost = 1 (too low)
- Expects transaction to fail

**Buying when system is paused - Should fail**
- Pauses system
- Attempt to buy fails

**Buying in non-existent market - Should fail**
- Uses marketId that doesn't exist
- Expects error

### Sell Shares

**Sell shares successfully**
- Buys 20 shares, sells 10
- Verifies position and market decrease to 10

**Sell all shares**
- Buys 15, sells all 15
- Verifies shares return to 0

**Selling more shares than owned - Should fail**
- Owns 10, tries to sell 20
- Expects error

**Selling with no position - Should fail**
- Never bought shares
- Attempt to sell fails

**Sell refund is less than buy cost (spread)**
- Buy → immediately sell same amount
- Refund < cost (market maker spread)

### Level 6: Market Dynamics - Price Movement

**Large YES purchase increases YES price significantly**
- Initial price ≈ 50%
- After large YES purchase, price > 60%

**Balancing trades converge prices back to 50%**
- Buy 50 YES (price moves)
- Buy 50 NO (prices rebalance)
- Prices converge back toward 50/50

**Price impact is larger with lower liquidity**
- Two markets: low liquidity vs high liquidity
- Same trade size has bigger impact on low liquidity market

### Multiple Trades Sequence

**Series of buys and sells maintains consistency**
- Complex sequence: buy, sell, buy different sides
- Verifies final position matches expected calculation

**Total invested accumulates correctly**
- Tracks totalInvested across multiple trades
- Equals sum of all buy costs minus sell refunds

**Multiple small trades vs one large trade**
- 10 trades of 1 share each
- vs 1 trade of 10 shares
- Multiple small trades cost less (less slippage)

---

## 📁 resolution.test.ts - Level 7: Resolution & Claims

### Resolve Market

**Resolve market with YES outcome - Happy path**
- Market past deadline
- Admin resolves as YES
- Verifies isResolved=true, isActive=false, winningOutcome=YES

**Resolve market with NO outcome**
- Same as above but resolves as NO

**Resolve already resolved market - Should fail**
- Resolves once
- Attempt second resolution fails

**Resolved market cannot accept new trades**
- After resolution, buying shares fails

### Claim Winnings - Happy Path

**Winner claims correct payout**
- Bought 10 YES shares
- Market resolves YES
- Payout = 10 * 1000000 = 10000000

**Loser claims zero payout**
- Bought 10 YES shares
- Market resolves NO
- Payout = 0

**User position is zeroed after claiming**
- After claiming, all shares and totalInvested = 0
- Prevents double claiming

**Claiming from unresolved market - Should fail**
- Market not resolved yet
- Claim attempt fails

**Claiming with no position - Should fail**
- Never bought shares
- Claim attempt fails

### Complex Claim Scenarios

**User with both YES and NO shares - YES wins**
- Bought 20 YES, 10 NO
- Resolves YES
- Payout = 20 * 1000000 (only YES shares)

**User with both YES and NO shares - NO wins**
- Bought 15 YES, 25 NO
- Resolves NO
- Payout = 25 * 1000000 (only NO shares)

**Profit/Loss calculation - Winning bet**
- Cost to buy shares vs payout
- Winning bet yields profit > 0

**Profit/Loss calculation - Losing bet**
- Lost entire investment (payout = 0)

**Early buyer vs late buyer - Same outcome wins**
- Early buyer gets better price (lower cost)
- Late buyer pays more due to slippage
- Both win same amount, but early buyer has higher profit

**Market with multiple traders - Mixed outcomes**
- Simulates multiple users trading
- Verifies payouts based on final positions

**Zero shares edge case**
- Buy then sell all shares before resolution
- Payout = 0 (no shares held)

**Complete market lifecycle**
- Create → Trade → Resolve → Claim
- Verifies all state transitions

---

## 📁 admin.test.ts - Level 8: Admin Functions

### Pause/Unpause System

**Admin can pause the system**
- Calls setPaused(true)
- Verifies isPaused = true

**Admin can unpause the system**
- Pauses, then unpauses
- Verifies isPaused = false

**Creating market fails when paused**
- System paused → createMarket fails

**Trading fails when paused**
- System paused → buyShares/sellShares fail

**Trading works after unpausing**
- Pause → unpause → trading works

**Multiple pause/unpause cycles**
- Tests pausing and unpausing 3 times
- System responds correctly each time

**Selling fails when paused**
- Has existing position
- System paused → sellShares fails

**Resolution works when paused**
- Admin functions (resolveMarket) work even when paused

**Claiming works when paused**
- Users can claim winnings even when paused

### Emergency Pause Scenario

**Emergency pause mid-trading**
- Trading in progress
- Emergency pause
- Market state preserved, no new trades

**Resume after emergency pause**
- Pause mid-trading
- Unpause
- Trading resumes normally

### Admin State Verification

**System starts unpaused**
- Default isPaused = false

**Admin address is immutable during operations**
- Admin address doesn't change across operations

**Pause state persists across operations**
- Pause state maintained during read operations

### Pause Edge Cases

**Double pause has no effect**
- Pause twice → still just paused
- Can still unpause normally

**Double unpause has no effect**
- Unpause twice → still unpaused

**Pause does not affect resolved markets**
- Can claim from resolved markets even when paused

**Create market works immediately after unpause**
- No delay, works immediately

**Pause affects all markets**
- Multiple markets all reject trades when paused

**Unpause restores all markets**
- All markets resume trading after unpause

---

## 📁 edge-cases.test.ts - Level 9: Edge Cases & Stress Tests

### Edge Cases - Minimum Values

**Buy 1 share (minimum amount)**
- Smallest possible purchase works

**Sell 1 share**
- Smallest possible sale works

**Create market with minimum liquidity parameter**
- liquidityParameter = 1 (minimum non-zero)

**Market with very low liquidity has high slippage**
- Even 1 share has significant cost

### Edge Cases - Large Values

**Buy very large amount of shares**
- Buy 1000 shares at once
- Verifies contract handles large amounts

**Market with very high liquidity parameter**
- liquidityParameter = 100000000
- Tests large parameter storage

**High liquidity market has low slippage**
- Sequential purchases have <5% price increase

**Accumulate large position over time**
- 50 sequential trades
- Verifies accounting stays correct

### Economic Invariants

**LMSR cost is always increasing with shares**
- Tests costs for amounts 1-10
- Each must be ≥ previous

**Buy cost always greater than immediate sell refund**
- Tests various amounts
- Prevents arbitrage (no instant profit)

**Prices always sum to approximately 100%**
- Tests at 20 different market states
- YES + NO ≈ 100% always

**Total volume only increases**
- Volume never decreases
- Monotonically increasing

### Stress Tests

**Create many markets**
- Creates 20 markets
- Verifies all tracked correctly

**Many sequential trades**
- 100 consecutive trades
- Alternating YES/NO
- Final state correct

**Alternating buy/sell stress test**
- 20 rounds of buy 10, sell 5
- Net position = 100 shares

**Multiple markets with cross-trading**
- 5 markets, trade in all of them
- 10 rounds across all markets
- All markets maintain correct state

### Full Lifecycle Stress Test

**Complete market lifecycle with stress**
- Heavy trading (30 operations)
- Mix of buys and sells
- Resolve and claim
- Verify final state

**Multiple markets full lifecycle**
- 5 markets created
- Trade in each
- Resolve all (alternating outcomes)
- Claim from all
- Verify total payout

### Boundary Conditions

**Market at exactly 0/100 probability distribution**
- Push probability very high (>90%)
- Verify prices stay in bounds (not exactly 0 or 100%)

**Sell exactly all shares**
- Buy 42, sell 42
- Position returns to exactly 0

**Market with equal YES/NO positions**
- Buy 100 YES, 100 NO
- Prices should be ≈ 50/50

---

## 🎯 Test Summary

| File | Level | Tests | Focus |
|------|-------|-------|-------|
| basic.test.ts | 1-2 | 11 | Initialization, market creation |
| math.test.ts | 3 | 16 | Division, exponential, logarithm |
| pricing.test.ts | 4 | 14 | LMSR cost, price calculation |
| trading.test.ts | 5-6 | 20 | Trading operations, dynamics |
| resolution.test.ts | 7 | 18 | Market resolution, claims |
| admin.test.ts | 8 | 23 | Pause/unpause, admin controls |
| edge-cases.test.ts | 9 | 22 | Edge cases, stress, invariants |

**Total: 124 tests** covering all contract functionality from basic setup to complex economic scenarios.

---

## 🚀 Running the Tests

```bash
# Run all tests
bun test

# Run specific test file
bun test basic.test.ts
bun test math.test.ts
bun test pricing.test.ts
bun test trading.test.ts
bun test resolution.test.ts
bun test admin.test.ts
bun test edge-cases.test.ts

# Run with coverage
bun test --coverage
```

---

## ✅ What These Tests Verify

1. **Correctness**: All contract operations work as intended
2. **Security**: Invalid operations are rejected
3. **Economics**: LMSR pricing maintains proper invariants
4. **Edge Cases**: Extreme values and boundary conditions handled
5. **Consistency**: State remains consistent across complex operations
6. **Admin Controls**: Pause/unpause works correctly
7. **Lifecycle**: Full market lifecycle from creation to claim works

These tests ensure your Timbear betting market contract is production-ready! 🐻
