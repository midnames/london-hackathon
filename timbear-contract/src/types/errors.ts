export class TimbearError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimbearError";
  }
}

/**
 * Error when market is not found
 */
export class MarketNotFoundError extends TimbearError {
  constructor(public readonly marketId: bigint) {
    super(`Market ${marketId} not found`);
    this.name = "MarketNotFoundError";
  }
}

/**
 * Error when market is not active
 */
export class MarketNotActiveError extends TimbearError {
  constructor(public readonly marketId: bigint) {
    super(`Market ${marketId} is not active`);
    this.name = "MarketNotActiveError";
  }
}

/**
 * Error when market is already resolved
 */
export class MarketAlreadyResolvedError extends TimbearError {
  constructor(public readonly marketId: bigint) {
    super(`Market ${marketId} is already resolved`);
    this.name = "MarketAlreadyResolvedError";
  }
}

/**
 * Error when market deadline has passed
 */
export class MarketDeadlinePassedError extends TimbearError {
  constructor(
    public readonly marketId: bigint,
    public readonly deadline: bigint
  ) {
    super(`Market ${marketId} deadline has passed (deadline: ${deadline})`);
    this.name = "MarketDeadlinePassedError";
  }
}

/**
 * Error when contract is paused
 */
export class ContractPausedError extends TimbearError {
  constructor() {
    super("Contract is currently paused");
    this.name = "ContractPausedError";
  }
}

/**
 * Error for insufficient shares
 */
export class InsufficientSharesError extends TimbearError {
  constructor(
    public readonly required: bigint,
    public readonly available: bigint
  ) {
    super(`Insufficient shares: required ${required}, have ${available}`);
    this.name = "InsufficientSharesError";
  }
}

/**
 * Error for slippage protection
 */
export class SlippageExceededError extends TimbearError {
  constructor(
    public readonly expected: bigint,
    public readonly actual: bigint
  ) {
    super(`Slippage exceeded: expected ${expected}, got ${actual}`);
    this.name = "SlippageExceededError";
  }
}

/**
 * Error for invalid parameters
 */
export class InvalidParameterError extends TimbearError {
  constructor(parameter: string, reason: string) {
    super(`Invalid parameter '${parameter}': ${reason}`);
    this.name = "InvalidParameterError";
  }
}

/**
 * Error for network/provider issues
 */
export class NetworkError extends TimbearError {
  constructor(message: string) {
    super(message);
    this.name = "NetworkError";
  }
}
