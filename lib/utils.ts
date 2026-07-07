import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Shorten a Stellar wallet address: GABC...XYZ */
export function shortenAddress(address: string, chars = 4): string {
  if (!address) return "";
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/** Format XLM / token amounts with locale formatting */
export function formatAmount(amount: string | number, decimals = 2): string {
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return "0";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

/** Format a date string to a human-readable relative time */
export function timeAgo(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

/** Format a date to locale string */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Difficulty → colour class */
export const DIFFICULTY_COLOURS = {
  common: "text-slate-400",
  rare: "text-blue-400",
  epic: "text-purple-400",
  legendary: "text-yellow-400",
} as const;

/** Difficulty → badge bg class */
export const DIFFICULTY_BG = {
  common: "bg-slate-800 text-slate-300",
  rare: "bg-blue-950 text-blue-300",
  epic: "bg-purple-950 text-purple-300",
  legendary: "bg-yellow-950 text-yellow-300",
} as const;

/** Proposal status → colour */
export const PROPOSAL_STATUS_COLOURS = {
  active: "text-blue-400",
  passed: "text-green-400",
  rejected: "text-red-400",
  executed: "text-purple-400",
  cancelled: "text-slate-400",
} as const;

/** Tournament status → badge */
export const TOURNAMENT_STATUS_COLOURS = {
  open: "bg-green-950 text-green-300",
  in_progress: "bg-blue-950 text-blue-300",
  finalised: "bg-purple-950 text-purple-300",
  cancelled: "bg-red-950 text-red-300",
} as const;

/** Convert bps array to human-readable percentages */
export function bpsToPercent(bps: number[]): string {
  return bps.map((b) => `${(b / 100).toFixed(1)}%`).join(" / ");
}
