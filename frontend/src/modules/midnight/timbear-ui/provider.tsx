import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { mockMarkets, mockPositions, mockTrades } from "./mock-data";
import type {
  MarketSide,
  TimbearContextValue,
  TradeQuote,
} from "./types";

const TimbearContext = createContext<TimbearContextValue | null>(null);

const DEFAULT_NETWORK =
  typeof import.meta !== "undefined"
    ? (import.meta.env.VITE_MIDNIGHT_NETWORK_ID as string | undefined)
    : undefined;
const DEFAULT_CONTRACT =
  typeof import.meta !== "undefined"
    ? (import.meta.env.VITE_TIMBEAR_CONTRACT_ADDRESS as string | undefined)
    : undefined;

export function TimbearProvider({ children }: PropsWithChildren) {
  const [markets] = useState(mockMarkets);
  const [positions] = useState(mockPositions);
  const [trades] = useState(mockTrades);

  const getMarketById = useCallback(
    (marketId?: string) => {
      if (!marketId) return markets[0];
      return markets.find((market) => market.id === marketId) ?? markets[0];
    },
    [markets]
  );

  const getTradeQuote = useCallback(
    (marketId: string, side: MarketSide, amountUsd: number): TradeQuote => {
      const market = getMarketById(marketId);
      if (!market) {
        return {
          marketPrice: 0,
          slippagePct: 0,
          entryPrice: 0,
          highImpact: false,
        };
      }

      const basePrice = market.consensusPrice;
      const baseDepth =
        market.liquidityDepth[market.liquidityDepth.length - 1]?.depthUsd || 1;
      const ratio = Math.max(amountUsd / baseDepth, 0);
      const slippagePct = Math.min(Math.log10(1 + ratio) * 0.35, 0.25);

      const direction = side === "YES" ? 1 : -1;
      const adjusted =
        side === "YES"
          ? basePrice + basePrice * slippagePct * direction
          : basePrice - basePrice * slippagePct * direction;

      const entryPrice = Math.max(0.01, Math.min(0.99, adjusted));

      return {
        marketPrice: basePrice,
        slippagePct,
        entryPrice,
        highImpact: slippagePct > 0.05,
      };
    },
    [getMarketById]
  );

  const value = useMemo<TimbearContextValue>(
    () => ({
      markets,
      positions,
      trades,
      contractAddress: DEFAULT_CONTRACT ?? null,
      networkId: DEFAULT_NETWORK ?? null,
      getMarketById,
      getTradeQuote,
    }),
    [markets, positions, trades, getMarketById, getTradeQuote]
  );

  return (
    <TimbearContext.Provider value={value}>
      {children}
    </TimbearContext.Provider>
  );
}

export function useTimbear() {
  const ctx = useContext(TimbearContext);
  if (!ctx) {
    throw new Error("useTimbear must be used within a TimbearProvider");
  }
  return ctx;
}

export function useMarket(marketId?: string) {
  const { getMarketById } = useTimbear();
  return getMarketById(marketId);
}

export function useTradeQuote(
  marketId: string,
  side: MarketSide,
  amountUsd: number
) {
  const { getTradeQuote } = useTimbear();
  return getTradeQuote(marketId, side, amountUsd);
}
