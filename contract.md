## Midnames timbear contract explanation

## Math constants

```
const SCALE: Uint<64> = 1000000;

// EPSILON: tolerance for verification (0.001 = 1000)
const EPSILON: Uint<64> = 1000;
```

Define two scales for verification, epsilon & scale.

```
// Single contract handles all markets
// Global state
export ledger totalMarketsCreated: Uint<64>;
export ledger markets: Map<Uint<64>, Market>;
// User positions: marketId -> (userAddress -> position)
export ledger userPositions: Map<Uint<64>, Map<ZswapCoinPublicKey, UserPosition>>;
```

```
// Admin controls
export ledger adminAddress: ZswapCoinPublicKey;
export ledger isPaused: Boolean;
```

## Admin contract

Each contract is deployed by an admin. The admin can pause or activate the whole gambling site.

```
constructor() {
    // Set deployer as initial admin
    adminAddress = ownPublicKey();

    // Initialize as unpaused
    isPaused = false;

    // Initialize market counter
    totalMarketsCreated = 0;
}
```

## Market data struccture

Each Market is composed by:

- id: unique ID for each question.
- question: string representing the bet.
- creator: owner of
- deadline: string for deadling.

**LMSR AMM state**

- liquidityParameter: used to calculate the value of the bet.
- yesShare: counter for yes bettings
- noShares: counter for no bettings
- isActive: active bet boolean
- isResolved: resolved bet boolean (must switch isActive = false when isResolved = true)
- winningOutcome: P(x|events)
- totalVolume: $volume for bets
- participantCount:

```
struct Market {
    id: Uint<64>;
    question: Opaque<"string">;
    creator: ZswapCoinPublicKey;
    deadline: Uint<64>;

    // LMSR AMM state
    liquidityParameter: Uint<64>; // 'b' parameter
    yesShares: Uint<64>;  // net shares purchased
    noShares: Uint<64>;

    // Market status
    isActive: Boolean;
    isResolved: Boolean;
    winningOutcome: Maybe<Boolean>; // None = unresolved, Some(true) = YES wins

    // Stats
    totalVolume: Uint<64>;
    participantCount: Uint<64>;
}
```

## Per user stored information

- yesShares: total yes's (across all bets)
- noShares: total no's (across all bets)
- totalInvested: sum\_{b in Bets} b
- lastTradeTime: timestamp of last (frontend must push Date.now() when placing a bet)

```
struct UserPosition {
    yesShares: Uint<64>;
    noShares: Uint<64>;
    totalInvested: Uint<64>;
    lastTradeTime: Uint<64>;
}
```

## Market creation function

Pre: liquidityParam > 0 && deadline > now()

Function to create a new poll of events. The function returns a UUID for the current question. The data structure stores a mapping <Id, Market>. The user will be able to join the market by querying the ID of the question.

```
export circuit createMarket(
    question: Opaque<"string">,
    deadline: Uint<64>,
    liquidityParam: Uint<64>
): Uint<64>
```
