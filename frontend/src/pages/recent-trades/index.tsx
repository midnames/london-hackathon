import { ModeToggle } from "@/components/mode-toggle";
import { useTimbear } from "@/modules/midnight/timbear-ui";
import {
  formatTimestamp,
  getTierIcon,
} from "@/modules/midnight/timbear-ui/utils";

export function RecentTrades() {
  const { trades } = useTimbear();
  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
            Midnight Market
          </p>
          <h1 className="text-3xl font-semibold">The Tape</h1>
          <p className="text-sm text-slate-400">
            Stream of shielded executions. Traders remain unknown.
          </p>
        </div>
        <ModeToggle />
      </div>

      <section className="abyss-panel p-6 space-y-3">
        <header className="flex items-center justify-between">
          <p className="abyss-label">Recent Trades</p>
          <p className="text-xs text-slate-400">
            {new Date().toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </p>
        </header>

        <div className="space-y-2">
          {trades.map((trade) => (
            <div
              key={trade.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/5 bg-black/30 p-4"
            >
              <div className="flex items-center gap-3 text-sm">
                <span className="text-xs text-slate-400">
                  {formatTimestamp(trade.timestamp)}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    trade.side === "YES"
                      ? "bg-emerald-500/20 text-emerald-200"
                      : "bg-rose-500/20 text-rose-200"
                  }`}
                >
                  Buy {trade.side}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <span>
                  Size: {getTierIcon(trade.sizeTier)} {trade.sizeTier}
                </span>
                <span>Trader: Unknown (Shielded)</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
