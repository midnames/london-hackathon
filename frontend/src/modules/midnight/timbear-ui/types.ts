export type MarketSide = "YES" | "NO";

export interface MidnightMarket {
  id: string;
  title: string;
  consensusPrice: number; // 0-1 range
  estimatedVolumeUsd: number;
  spreadBand: number[]; // same length as priceHistory, expresses +/- percentages
  priceHistory: number[];
  liquidityDepth: Array<{ depthUsd: number; price: number }>;
  deadline: string;
}

export interface MidnightPosition {
  marketId: string;
  side: MarketSide;
  entryPrice: number;
  currentPrice: number;
  amountShares: number;
  status: "SHIELDED" | "REVEALED";
}

export interface MidnightTrade {
  id: string;
  timestamp: string;
  side: MarketSide;
  type: "BUY" | "SELL";
  sizeTier: "SMALL" | "MEDIUM" | "LARGE";
}

export interface TradeQuote {
  marketPrice: number;
  slippagePct: number;
  entryPrice: number;
  highImpact: boolean;
}

export interface TimbearContextValue {
  markets: MidnightMarket[];
  positions: MidnightPosition[];
  trades: MidnightTrade[];
  contractAddress: string | null;
  networkId: string | null;
  getMarketById: (marketId?: string) => MidnightMarket | undefined;
  getTradeQuote: (
    marketId: string,
    side: MarketSide,
    amountUsd: number
  ) => TradeQuote;
}
