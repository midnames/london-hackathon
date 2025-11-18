interface LiquidityCurveProps {
  points: Array<{ depthUsd: number; price: number }>;
}

export function LiquidityCurve({ points }: LiquidityCurveProps) {
  if (!points.length) return null;
  const width = 360;
  const height = 200;
  const maxDepth = Math.max(...points.map((p) => p.depthUsd));
  const minPrice = Math.min(...points.map((p) => p.price));
  const maxPrice = Math.max(...points.map((p) => p.price));
  const priceRange = maxPrice - minPrice || 1;

  const chartPath = points
    .map((point, index) => {
      const x = (point.depthUsd / maxDepth) * width;
      const y = height - ((point.price - minPrice) / priceRange) * height;
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  return (
    <div className="liquidity-gradient p-6 rounded-2xl border border-emerald-500/20">
      <div className="flex justify-between text-sm text-slate-300 mb-2">
        <span>Depth (USDC)</span>
        <span>Price</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-48"
        aria-label="Liquidity curve"
      >
        <path
          d={chartPath}
          fill="none"
          stroke="#00ffb4"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="text-xs text-slate-400">
        Steeper slope = costlier to move price. Large orders reveal less.
      </p>
    </div>
  );
}
