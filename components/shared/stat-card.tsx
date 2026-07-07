import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  iconColor?: string;   // e.g. "text-violet-400"
  iconBg?: string;      // e.g. "bg-violet-500/10"
  trend?: { value: string; positive: boolean };
  glow?: boolean;
  className?: string;
}

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  iconColor = "text-violet-400",
  iconBg = "bg-violet-500/10",
  trend,
  glow,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl border border-border/60 gradient-card p-5 transition-all duration-300",
        "hover:border-violet-500/30 hover:translate-y-[-1px]",
        glow && "glow-sm border-violet-500/30",
        className
      )}
    >
      {/* Corner accent */}
      <div className="absolute top-0 right-0 h-12 w-12 rounded-bl-3xl bg-gradient-to-bl from-violet-500/8 to-transparent" />

      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 flex-1 min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            {label}
          </p>
          <p className="text-2xl font-bold tracking-tight animate-count-up truncate">
            {value}
          </p>
          {sub && <p className="text-[11px] text-muted-foreground truncate">{sub}</p>}
          {trend && (
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
                  trend.positive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-red-500/10 text-red-400"
                )}
              >
                {trend.positive ? "↑" : "↓"} {trend.value}
              </span>
            </div>
          )}
        </div>

        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60",
            iconBg
          )}
        >
          <Icon className={cn("h-5 w-5", iconColor)} />
        </div>
      </div>
    </div>
  );
}
