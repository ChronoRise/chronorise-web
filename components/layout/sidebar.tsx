"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Coins,
  Trophy,
  Swords,
  Vote,
  Code2,
  Zap,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNetwork } from "@/providers/network-provider";

const NAV_ITEMS = [
  { label: "Dashboard",    href: "/dashboard",    icon: LayoutDashboard, color: "text-violet-400" },
  { label: "Rewards",      href: "/rewards",      icon: Coins,           color: "text-emerald-400" },
  { label: "Achievements", href: "/achievements", icon: Trophy,          color: "text-amber-400" },
  { label: "Tournaments",  href: "/tournaments",  icon: Swords,          color: "text-sky-400" },
  { label: "Governance",   href: "/governance",   icon: Vote,            color: "text-pink-400" },
  { label: "Dev Portal",   href: "/dev",          icon: Code2,           color: "text-teal-400" },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  const { label: networkLabel, isMainnet } = useNetwork();

  return (
    <aside className="relative flex h-screen w-[220px] shrink-0 flex-col border-r border-border/60 bg-card/80 backdrop-blur-xl">
      {/* Top glow strip */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />

      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-border/60">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl gradient-brand glow-sm shrink-0">
          <Zap className="h-4.5 w-4.5 text-white" strokeWidth={2.5} />
          {/* pulse ring */}
          <span className="absolute inset-0 rounded-xl animate-glow-pulse opacity-60 gradient-brand" />
        </div>
        <div>
          <span className="block text-[15px] font-bold tracking-tight text-gradient leading-none">
            ChronoRise
          </span>
          <span className={cn(
            "block text-[9px] tracking-widest uppercase mt-0.5",
            isMainnet ? "text-amber-400/70" : "text-muted-foreground"
          )}>
            v1 · {networkLabel}
          </span>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        <p className="px-2 pb-2 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/60">
          Navigation
        </p>
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                active
                  ? "bg-gradient-to-r from-violet-500/15 to-indigo-500/5 text-foreground"
                  : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
              )}
            >
              {/* Active left bar */}
              {active && (
                <span className="absolute left-0 inset-y-2 w-0.5 rounded-full bg-gradient-to-b from-violet-400 to-indigo-400" />
              )}

              <item.icon
                className={cn(
                  "h-4 w-4 shrink-0 transition-all duration-200",
                  active ? item.color : "text-muted-foreground group-hover:text-foreground"
                )}
              />
              <span className={cn(active && "font-semibold")}>{item.label}</span>

              {active && (
                <span className="ml-auto h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer / privacy badge */}
      <div className="border-t border-border/60 px-4 py-3 space-y-2">
        <div className="flex items-center gap-2 rounded-lg bg-emerald-950/40 border border-emerald-900/40 px-3 py-2">
          <Shield className="h-3 w-3 text-emerald-400 shrink-0" />
          <span className="text-[10px] text-emerald-400 font-medium">
            ZK privacy active
          </span>
        </div>
        <p className="text-[9px] text-muted-foreground/50 text-center tracking-wide">
          Powered by Stellar · Soroban
        </p>
      </div>

      {/* Bottom glow strip */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />
    </aside>
  );
}
