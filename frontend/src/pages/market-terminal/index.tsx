import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { ModeToggle } from "@/components/mode-toggle";
import { useMarket, useTimbear } from "@/modules/midnight/timbear-ui";
import { PhantomChart } from "@/modules/midnight/timbear-ui/components/phantom-chart";
import { LiquidityCurve } from "@/modules/midnight/timbear-ui/components/liquidity-curve";
import { TradeModule } from "@/modules/midnight/timbear-ui/components/trade-module";
import { formatUsd, timeUntil } from "@/modules/midnight/timbear-ui/utils";

export function MarketTerminal() {
  const { marketId } = useParams<{ marketId: string }>();
  const market = useMarket(marketId);
  const { markets } = useTimbear();

  if (!market) {
    return (
      <div className="text-slate-300">Loading Midnight Market terminal…</div>
    );
  }

  const spotlight = useMemo(
    () => ({
      priceLabel: `${Math.round(market.consensusPrice * 100)}¢`,
      subtitle: "Market Consensus",
    }),
    [market]
  );

  const hoverVolume = formatUsd(market.estimatedVolumeUsd);

  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
            Midnight Market
          </p>
          <h1 className="text-3xl font-semibold">{market.title}</h1>
          <p className="text-sm text-slate-400">
            Event settles in {timeUntil(market.deadline)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ModeToggle />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr_1fr]">
        <section className="space-y-5">
          <div className="abyss-panel p-6 space-y-4">
            <div>
              <p className="abyss-label">Spotlight</p>
              <div className="flex items-end gap-4">
                <p className="text-6xl font-black text-[#00E5FF]">
                  {spotlight.priceLabel}
                </p>
                <p className="text-slate-400">{spotlight.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-400">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#7C4DFF]" />
              Hover to uncover shielded volume &mdash; {hoverVolume}
            </div>
          </div>

          <div className="abyss-panel p-4">
            <div className="flex items-center justify-between">
              <p className="abyss-label">Phantom Candle</p>
              <span className="text-xs text-slate-400">
                Est. Vol: {hoverVolume} (Shielded)
              </span>
            </div>
            <PhantomChart prices={market.priceHistory} spread={market.spreadBand} />
          </div>
        </section>

        <section>
          <div className="abyss-panel p-6 space-y-4">
            <div className="flex items-center justify-between">
              <p className="abyss-label">Blind Liquidity View</p>
              <span className="text-xs text-slate-400">
                {formatUsd(
                  market.liquidityDepth[market.liquidityDepth.length - 1]
                    ?.depthUsd ?? 0
                )}{" "}
                shielded
              </span>
            </div>
            <LiquidityCurve points={market.liquidityDepth} />
          </div>
        </section>

        <section className="space-y-4">
          <TradeModule marketId={market.id} defaultPrice={market.consensusPrice} />
          <div className="abyss-panel p-4 text-xs text-slate-400">
            <p>Contract: {market.id === "1" ? "Shielded Pool A" : "Shielded Pool B"}</p>
            <p>Total Markets Live: {markets.length}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
