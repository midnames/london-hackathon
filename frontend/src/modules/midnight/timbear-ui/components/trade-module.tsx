import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useTradeQuote } from "../provider";
import type { MarketSide } from "../types";
import { formatPercent } from "../utils";

interface TradeModuleProps {
  marketId: string;
  defaultPrice: number;
}

export function TradeModule({ marketId, defaultPrice }: TradeModuleProps) {
  const [side, setSide] = useState<MarketSide>("YES");
  const [amount, setAmount] = useState("1000");
  const amountValue = Number(amount) || 0;
  const quote = useTradeQuote(marketId, side, amountValue || 1);
  const [limitGuard, setLimitGuard] = useState(true);
  const [limitPrice, setLimitPrice] = useState(
    (defaultPrice + 0.02).toFixed(3)
  );
  const [status, setStatus] = useState<"idle" | "pending" | "success">("idle");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");

  useEffect(() => {
    setLimitPrice((defaultPrice + 0.02).toFixed(3));
  }, [defaultPrice]);

  const limitBreached = useMemo(() => {
    if (!limitGuard) return false;
    return quote.entryPrice > Number(limitPrice);
  }, [limitGuard, quote.entryPrice, limitPrice]);

  const canSubmit =
    amountValue > 0 && !limitBreached && status !== "pending";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;
    setStatus("pending");

    const stages = [
      { label: "Hashing Input", value: 20 },
      { label: "Constructing Proof", value: 80 },
      { label: "Broadcasting", value: 100 },
    ];

    for (const stage of stages) {
      setProgressLabel(stage.label);
      setProgress(stage.value);
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, 650));
    }

    setStatus("success");
    setProgressLabel("Order Shielded");
    setTimeout(() => {
      setProgress(0);
      setProgressLabel("");
      setStatus("idle");
    }, 2200);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="abyss-panel p-6 space-y-6 text-slate-100"
    >
      <div>
        <p className="abyss-label mb-1">Trade Side</p>
        <div className="grid grid-cols-2 gap-2">
          {(["YES", "NO"] as MarketSide[]).map((option) => (
            <button
              type="button"
              key={option}
              onClick={() => setSide(option)}
              className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                side === option
                  ? "border-[#00E5FF] text-[#00E5FF]"
                  : "border-white/10 text-slate-300"
              }`}
            >
              BUY {option}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="abyss-label mb-1">Amount (USDC)</p>
        <input
          type="number"
          step="100"
          min="0"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-lg font-semibold text-slate-100 focus:border-[#00E5FF] focus:outline-none"
        />
      </div>

      <div className="space-y-3 rounded-2xl border border-white/5 bg-black/30 p-4">
        <div className="flex items-center justify-between text-sm text-slate-300">
          <span>Current Market Price</span>
          <span className="text-slate-100">
            ${(quote.marketPrice * 1).toFixed(3)}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Your Slippage</span>
          <span
            className={`font-semibold ${
              quote.slippagePct > 0.02 ? "text-red-400" : "text-emerald-300"
            }`}
          >
            +{formatPercent(quote.slippagePct)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Your Entry Price</span>
          <span className="text-xl font-bold text-white">
            ${(quote.entryPrice * 1).toFixed(3)}
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Price guaranteed for 30 seconds while shielded pool responds.
        </p>
      </div>

      <div className="space-y-2 rounded-2xl border border-white/5 bg-black/20 p-4">
        <label className="flex items-center gap-2 text-sm text-slate-300">
          <input
            type="checkbox"
            className="accent-[#00E5FF]"
            checked={limitGuard}
            onChange={(event) => setLimitGuard(event.target.checked)}
          />
          Set Max Price Limit
        </label>
        {limitGuard && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Do not buy above</span>
            <input
              type="number"
              step="0.001"
              value={limitPrice}
              onChange={(event) => setLimitPrice(event.target.value)}
              className="flex-1 rounded-lg border border-white/10 bg-black/40 px-2 py-1 text-sm text-slate-100 focus:border-[#00E5FF]"
            />
          </div>
        )}
        {limitBreached && (
          <p className="text-xs text-red-400">
            Limit price below current quote. Adjust to proceed.
          </p>
        )}
      </div>

      {quote.highImpact && (
        <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/5 p-3 text-sm text-yellow-200">
          High Impact Warning: Your trade size exceeds the current shallow
          liquidity.
        </div>
      )}

      <div className="space-y-3">
        <Button
          type="submit"
          disabled={!canSubmit}
          className={`w-full py-6 text-base font-semibold ${
            status === "pending"
              ? "bg-[#7C4DFF] hover:bg-[#7C4DFF]"
              : "bg-[#00E5FF] text-black hover:bg-[#00d0e4]"
          }`}
        >
          {status === "pending"
            ? "Generating Zero-Knowledge Proof..."
            : status === "success"
              ? "Order Shielded & Sent"
              : "Encrypt & Commit Trade"}
        </Button>

        {progress > 0 && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{progressLabel}</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#7C4DFF]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </form>
  );
}
