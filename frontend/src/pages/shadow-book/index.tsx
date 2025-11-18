import { ModeToggle } from "@/components/mode-toggle";
import { useTimbear } from "@/modules/midnight/timbear-ui";
import { formatPercent, timeUntil } from "@/modules/midnight/timbear-ui/utils";

export function ShadowBook() {
  const { positions, getMarketById } = useTimbear();
  return (
    <div className="space-y-6 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
            Midnight Market
          </p>
          <h1 className="text-3xl font-semibold">Shadow Book</h1>
          <p className="text-sm text-slate-400">
            Only you can see these balances until settlement.
          </p>
        </div>
        <ModeToggle />
      </div>

      <section className="abyss-panel p-6 space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <p className="abyss-label">Positions</p>
            <p className="text-sm text-slate-400">
              {positions.length} shielded markets
            </p>
          </div>
        </header>

        <div className="overflow-hidden rounded-2xl border border-white/5">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-slate-300 uppercase text-xs tracking-wide">
              <tr>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Entry Price</th>
                <th className="px-4 py-3">Current Value</th>
                <th className="px-4 py-3">PnL</th>
              </tr>
            </thead>
            <tbody>
              {positions.map((position) => {
                const market = getMarketById(position.marketId);
                if (!market) return null;
                const entryValue = position.entryPrice * position.amountShares;
                const currentValue = position.currentPrice * position.amountShares;
                const pnl = (currentValue - entryValue) / Math.max(entryValue, 1);
                return (
                  <tr
                    key={`${position.marketId}-${position.side}`}
                    className="border-t border-white/5 bg-black/20"
                  >
                    <td className="px-4 py-4">
                      <p className="font-semibold">{market.title}</p>
                      <p className="text-xs text-slate-400">
                        Settles in {timeUntil(market.deadline)}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            position.side === "YES"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-200"
                          }`}
                        >
                          {position.side}
                        </span>
                        <span
                          className={`rounded-full px-2 py-1 text-[10px] font-semibold tracking-wider ${
                            position.status === "SHIELDED"
                              ? "bg-[#7C4DFF]/20 text-[#C1A5FF]"
                              : "bg-emerald-500/20 text-emerald-200"
                          }`}
                        >
                          {position.status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-4">${position.entryPrice.toFixed(3)}</td>
                    <td className="px-4 py-4">${position.currentPrice.toFixed(3)}</td>
                    <td
                      className={`px-4 py-4 font-semibold ${
                        pnl >= 0 ? "text-emerald-300" : "text-red-400"
                      }`}
                    >
                      {formatPercent(pnl)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
