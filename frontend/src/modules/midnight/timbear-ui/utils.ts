export function formatUsd(value: number): string {
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(1)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(1)}K`;
  }
  return `$${value.toFixed(0)}`;
}

export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function getTierIcon(tier: "SMALL" | "MEDIUM" | "LARGE"): string {
  switch (tier) {
    case "SMALL":
      return "🐟";
    case "MEDIUM":
      return "🐬";
    default:
      return "🐋";
  }
}

export function timeUntil(deadlineIso: string): string {
  const deadline = new Date(deadlineIso).getTime();
  const diff = Math.max(deadline - Date.now(), 0);
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
