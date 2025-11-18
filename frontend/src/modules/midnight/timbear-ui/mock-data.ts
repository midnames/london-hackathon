import type {
  MidnightMarket,
  MidnightPosition,
  MidnightTrade,
  MarketSide,
} from "./types";

const priceSeries = [0.58, 0.6, 0.63, 0.62, 0.65, 0.64, 0.66, 0.65];
const spreadSeries = [0.03, 0.025, 0.02, 0.022, 0.018, 0.02, 0.019, 0.02];

export const mockMarkets: MidnightMarket[] = [
  {
    id: "1",
    title: "Will Bitcoin break $100k in 2024?",
    consensusPrice: 0.65,
    estimatedVolumeUsd: 1250000,
    priceHistory: priceSeries,
    spreadBand: spreadSeries,
    liquidityDepth: [
      { depthUsd: 25000, price: 0.652 },
      { depthUsd: 50000, price: 0.655 },
      { depthUsd: 100000, price: 0.662 },
      { depthUsd: 200000, price: 0.678 },
      { depthUsd: 400000, price: 0.705 },
      { depthUsd: 800000, price: 0.742 },
    ],
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
  {
    id: "2",
    title: "Will ETH outperform BTC this quarter?",
    consensusPrice: 0.42,
    estimatedVolumeUsd: 820000,
    priceHistory: [0.4, 0.41, 0.43, 0.39, 0.42, 0.44],
    spreadBand: [0.03, 0.028, 0.022, 0.024, 0.019, 0.018],
    liquidityDepth: [
      { depthUsd: 20000, price: 0.421 },
      { depthUsd: 40000, price: 0.425 },
      { depthUsd: 80000, price: 0.433 },
      { depthUsd: 160000, price: 0.45 },
      { depthUsd: 320000, price: 0.478 },
    ],
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 6).toISOString(),
  },
];

export const mockPositions: MidnightPosition[] = [
  {
    marketId: "1",
    side: "YES",
    entryPrice: 0.662,
    currentPrice: 0.65,
    amountShares: 1500,
    status: "SHIELDED",
  },
  {
    marketId: "2",
    side: "NO",
    entryPrice: 0.58,
    currentPrice: 0.57,
    amountShares: 500,
    status: "REVEALED",
  },
];

const tiers: Array<{ label: MidnightTrade["sizeTier"]; side: MarketSide }> = [
  { label: "SMALL", side: "YES" },
  { label: "MEDIUM", side: "NO" },
  { label: "LARGE", side: "YES" },
  { label: "SMALL", side: "NO" },
];

export const mockTrades: MidnightTrade[] = Array.from({ length: 12 }).map(
  (_, idx) => ({
    id: `trade-${idx}`,
    timestamp: new Date(Date.now() - idx * 60000).toISOString(),
    side: tiers[idx % tiers.length].side,
    type: "BUY",
    sizeTier: tiers[idx % tiers.length].label,
  })
);
