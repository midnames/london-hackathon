interface PhantomChartProps {
  prices: number[];
  spread: number[];
}

export function PhantomChart({ prices, spread }: PhantomChartProps) {
  if (prices.length === 0) return null;
  const width = 420;
  const height = 200;
  const max = Math.max(...prices);
  const min = Math.min(...prices);
  const range = max - min || 1;
  const step = width / (prices.length - 1 || 1);

  const linePath = prices
    .map((price, index) => {
      const x = index * step;
      const y = height - ((price - min) / range) * height;
      return `${index === 0 ? "M" : "L"} ${x} ${y}`;
    })
    .join(" ");

  const areaPath = prices
    .map((price, index) => {
      const x = index * step;
      const offset = spread[index] ?? 0.01;
      const yTop = height - ((price + offset - min) / range) * height;
      if (index === 0) {
        return `M ${x} ${yTop}`;
      }
      return `L ${x} ${yTop}`;
    })
    .join(" ");

  const reversed = [...prices]
    .map((price, index) => {
      const x = (prices.length - 1 - index) * step;
      const offset = spread[prices.length - 1 - index] ?? 0.01;
      const yBottom =
        height - ((price - offset - min) / range) * height;
      return `L ${x} ${yBottom}`;
    })
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-56"
      role="img"
      aria-label="Price consensus with spread"
    >
      <defs>
        <linearGradient id="spreadGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7C4DFF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#7C4DFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d={`${areaPath} ${reversed} Z`}
        fill="url(#spreadGradient)"
        stroke="none"
      />
      <path
        d={linePath}
        fill="none"
        stroke="#00E5FF"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
