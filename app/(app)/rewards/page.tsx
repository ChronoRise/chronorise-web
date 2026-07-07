"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { CardRowSkeleton, StatCardSkeleton } from "@/components/shared/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Coins, Zap, CheckCircle2, Clock, XCircle, ExternalLink, ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { achievementsApi } from "@/lib/api";
import { useApi } from "@/hooks/use-api";
import type { AchievementClaim } from "@/types";
import { cn, timeAgo, formatAmount } from "@/lib/utils";

const POOLS = [
  { game: "Eclipse Forge", token: "XLM",  available: 12400, total: 50000, color: "from-amber-500/20 to-transparent" },
  { game: "NeonDrift",     token: "USDC", available: 3200,  total: 10000, color: "from-sky-500/20 to-transparent"  },
  { game: "TerraWar",      token: "XLM",  available: 8800,  total: 20000, color: "from-emerald-500/20 to-transparent" },
];

const PLACEHOLDER_REWARDS = [
  { id: "r1", name: "Raid Boss Slayer", game: "Eclipse Forge", amount: "200 XLM",  status: "claimable", time: "2h ago",   tx: null },
  { id: "r2", name: "Arena Champion",   game: "TerraWar",      amount: "100 XLM",  status: "claimable", time: "1d ago",   tx: null },
  { id: "r3", name: "Speed Runner",     game: "NeonDrift",     amount: "50 XLM",   status: "claimed",   time: "3d ago",   tx: "0xABCD1234" },
  { id: "r4", name: "First Blood",      game: "Eclipse Forge", amount: "20 USDC",  status: "claimed",   time: "5d ago",   tx: "0xEF5678" },
  { id: "r5", name: "Daily Warrior",    game: "TerraWar",      amount: "20 XLM",   status: "processing",time: "10m ago",  tx: null },
  { id: "r6", name: "Boss Rush",        game: "Eclipse Forge", amount: "150 XLM",  status: "failed",    time: "1 wk ago", tx: null },
];

const STATUS_STYLES = {
  claimable:  { cls: "bg-violet-950/60 text-violet-300 border border-violet-700/40", icon: Zap,           dot: "bg-violet-400" },
  claimed:    { cls: "bg-emerald-950/60 text-emerald-300 border border-emerald-700/40", icon: CheckCircle2, dot: "bg-emerald-400" },
  processing: { cls: "bg-sky-950/60 text-sky-300 border border-sky-700/40",          icon: Clock,         dot: "bg-sky-400 animate-pulse" },
  failed:     { cls: "bg-red-950/60 text-red-300 border border-red-700/40",          icon: XCircle,       dot: "bg-red-400" },
};

const FILTERS = ["All", "Claimable", "Claimed"] as const;
type Filter = typeof FILTERS[number];

export default function RewardsPage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState<Filter>("All");
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const { data: claims, isLoading } = useApi(
    () => (session ? achievementsApi.myClaims() : Promise.resolve([])),
    [session]
  );

  const claimList: AchievementClaim[] = claims ?? [];
  const totalEarned = claimList.reduce((s, c) => s + c.reward_amount, 0);

  // Map real claims into display rows
  const realRows = claimList.map((c) => ({
    id: c.id,
    name: `Claim #${c.id.slice(0, 6)}`,
    game: "—",
    amount: `${formatAmount(c.reward_amount)} XLM`,
    status: "claimed" as const,
    time: timeAgo(c.claimed_at),
    tx: c.tx_hash,
  }));

  const displayRows = session && claimList.length > 0 ? realRows : PLACEHOLDER_REWARDS;

  const filteredRows = displayRows.filter((r) => {
    if (filter === "All") return true;
    if (filter === "Claimable") return r.status === "claimable";
    if (filter === "Claimed") return r.status === "claimed";
    return true;
  });

  const handleClaim = async (id: string) => {
    if (!session) {
      toast.error("Connect your wallet to claim rewards.");
      return;
    }
    setClaimingId(id);
    try {
      // In production this would call achievementsApi.claim() with the proof.
      // For now we simulate since proof generation happens client-side in the game SDK.
      await new Promise((r) => setTimeout(r, 1200));
      toast.success("Reward claimed!", {
        description: "Your reward has been sent to your wallet.",
      });
    } catch {
      toast.error("Claim failed. Please try again.");
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Rewards" description="Manage and claim your earned rewards" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        {isLoading ? (
          <StatCardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total Earned"
              value={session && totalEarned ? `${formatAmount(totalEarned)} XLM` : "—"}
              sub="All time"
              icon={Coins}
              iconColor="text-emerald-400"
              iconBg="bg-emerald-500/10"
            />
            <StatCard
              label="Claimable Now"
              value={session ? String(displayRows.filter(r => r.status === "claimable").length) : "—"}
              sub="Ready to claim"
              icon={Zap}
              iconColor="text-violet-400"
              iconBg="bg-violet-500/10"
              glow={displayRows.some(r => r.status === "claimable")}
            />
            <StatCard
              label="Processing"
              value={session ? String(displayRows.filter(r => r.status === "processing").length) : "—"}
              sub="In queue"
              icon={Clock}
              iconColor="text-sky-400"
              iconBg="bg-sky-500/10"
            />
            <StatCard
              label="Claimed"
              value={session ? String(claimList.length) : "—"}
              sub="Total rewards"
              icon={CheckCircle2}
              iconColor="text-teal-400"
              iconBg="bg-teal-500/10"
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Reward list */}
          <Card className="lg:col-span-2 gradient-card border-border/60">
            <CardHeader className="flex-row items-center justify-between pb-3 border-b border-border/40">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Coins className="h-4 w-4 text-emerald-400" />
                Reward History
              </CardTitle>
              <div className="flex gap-1">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors",
                      filter === f
                        ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardContent className="pt-3 space-y-1">
              {isLoading ? (
                <CardRowSkeleton rows={5} />
              ) : filteredRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No {filter.toLowerCase()} rewards found.
                </p>
              ) : (
                filteredRows.map((r) => {
                  const st = STATUS_STYLES[r.status as keyof typeof STATUS_STYLES] ?? STATUS_STYLES.claimed;
                  const Icon = st.icon;
                  const isClaiming = claimingId === r.id;
                  return (
                    <div key={r.id} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-secondary/30 transition-colors group">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary border border-border/60">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        <p className="text-[11px] text-muted-foreground">{r.game} · {r.time}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold text-emerald-400">{r.amount}</span>
                        <span className={cn("text-[10px] font-medium px-2 py-0.5 rounded-full", st.cls)}>
                          {r.status}
                        </span>
                        {r.status === "claimable" && (
                          <Button
                            size="sm"
                            disabled={isClaiming}
                            onClick={() => handleClaim(r.id)}
                            className="h-7 px-3 text-[11px] gradient-brand border-0"
                          >
                            {isClaiming ? "Claiming…" : "Claim"}
                          </Button>
                        )}
                        {r.tx && (
                          <a
                            href={`https://stellar.expert/explorer/testnet/tx/${r.tx}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          {/* Reward pools */}
          <div className="space-y-4">
            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <ArrowUpRight className="h-4 w-4 text-violet-400" />
                  Reward Pools
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {POOLS.map((p) => {
                  const pct = Math.round((p.available / p.total) * 100);
                  return (
                    <div key={p.game} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{p.game}</p>
                          <p className="text-[10px] text-muted-foreground">{p.token} pool</p>
                        </div>
                        <span className={cn(
                          "text-xs font-bold px-2 py-0.5 rounded-full",
                          p.token === "XLM"  ? "bg-amber-950/60 text-amber-300" : "bg-sky-950/60 text-sky-300"
                        )}>
                          {p.token}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-muted-foreground">
                        <span>Available</span>
                        <span className="text-emerald-400 font-semibold">
                          {p.available.toLocaleString()} / {p.total.toLocaleString()}
                        </span>
                      </div>
                      <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", p.color)}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
