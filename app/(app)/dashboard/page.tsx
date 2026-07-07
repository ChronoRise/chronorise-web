"use client";

import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { Skeleton, StatCardSkeleton, CardRowSkeleton } from "@/components/shared/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Coins, Trophy, Shield, Gamepad2, Star, Zap, ArrowRight,
  TrendingUp, Activity,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { playerApi, achievementsApi } from "@/lib/api";
import { useApi } from "@/hooks/use-api";
import { cn, shortenAddress, formatAmount, timeAgo } from "@/lib/utils";

// ─── Rarity config ────────────────────────────────────────────────────────────
const RARITY_CONFIG = {
  legendary: { label: "Legendary", cls: "bg-amber-950/60 text-amber-300 border border-amber-800/40" },
  epic:      { label: "Epic",      cls: "bg-purple-950/60 text-purple-300 border border-purple-800/40" },
  rare:      { label: "Rare",      cls: "bg-blue-950/60 text-blue-300 border border-blue-800/40" },
  common:    { label: "Common",    cls: "bg-slate-800/60 text-slate-300 border border-slate-700/40" },
};

const PLACEHOLDER_CLAIMS = [
  { name: "Raid Boss Slayer", game: "Eclipse Forge", rarity: "legendary", reward: "200 XLM", status: "claimable" },
  { name: "Speed Runner",     game: "NeonDrift",     rarity: "rare",      reward: "50 XLM",  status: "claimed"   },
  { name: "Arena Champion",   game: "TerraWar",      rarity: "epic",      reward: "100 XLM", status: "claimable" },
  { name: "First Blood",      game: "Eclipse Forge", rarity: "common",    reward: "20 USDC", status: "claimed"   },
];

// ─── Live activity feed (mock — would be WebSocket in prod) ──────────────────
const LIVE_FEED = [
  { id: 1, player: "GABC...9XYZ", action: "claimed", item: "Raid Boss Slayer", amount: "200 XLM", time: "just now" },
  { id: 2, player: "GDEF...5QRS", action: "entered",  item: "Eclipse Forge S3", amount: null,      time: "2m ago" },
  { id: 3, player: "GHIJ...2TUV", action: "claimed", item: "Arena Champion",   amount: "100 XLM", time: "4m ago" },
  { id: 4, player: "GKLM...8WXY", action: "voted",   item: "Proposal #3",      amount: null,      time: "7m ago" },
];

export default function DashboardPage() {
  const { session } = useAuth();

  const { data: profile, isLoading: profileLoading } = useApi(
    () => (session ? playerApi.me() : Promise.resolve(null)),
    [session]
  );

  const { data: claims, isLoading: claimsLoading } = useApi(
    () => (session ? achievementsApi.myClaims() : Promise.resolve([])),
    [session]
  );

  const isLoading = profileLoading || claimsLoading;
  const claimList = claims ?? [];
  const totalRewards = claimList.reduce((s, c) => s + c.reward_amount, 0);
  const claimableCount = 0; // would come from a separate endpoint in prod

  return (
    <div className="flex flex-col h-full">
      <Header title="Dashboard" description="Your gaming rewards at a glance" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Hero greeting */}
        {session && (
          <div className="relative overflow-hidden rounded-2xl border border-violet-500/20 gradient-brand-subtle p-5">
            <div className="absolute inset-0 dot-grid opacity-30" />
            <div className="relative flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Welcome back</p>
                {profileLoading ? (
                  <Skeleton className="h-6 w-40 mb-1" />
                ) : (
                  <p className="text-xl font-bold text-gradient">
                    {profile?.display_name ?? profile?.username ?? shortenAddress(session.wallet_address, 6)}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  {shortenAddress(session.wallet_address, 8)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-center">
                  {profileLoading
                    ? <Skeleton className="h-7 w-8 mx-auto mb-1" />
                    : <p className="text-2xl font-bold text-gradient">{profile?.badge_count ?? 0}</p>}
                  <p className="text-[10px] text-muted-foreground">Badges</p>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-center">
                  {claimsLoading
                    ? <Skeleton className="h-7 w-8 mx-auto mb-1" />
                    : <p className="text-2xl font-bold text-emerald-400">{claimList.length}</p>}
                  <p className="text-[10px] text-muted-foreground">Claims</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Stats grid */}
        {isLoading ? (
          <StatCardSkeleton count={6} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            {[
              {
                label: "Total Rewards",
                value: session && totalRewards ? `${formatAmount(totalRewards)} XLM` : "—",
                sub: "All-time earnings",
                icon: Coins,
                iconColor: "text-emerald-400",
                iconBg: "bg-emerald-500/10",
              },
              {
                label: "Claimable",
                value: session ? `${claimableCount} ready` : "—",
                sub: "Pending rewards",
                icon: Zap,
                iconColor: "text-violet-400",
                iconBg: "bg-violet-500/10",
                glow: claimableCount > 0,
              },
              {
                label: "NFT Badges",
                value: profile ? String(profile.badge_count) : "—",
                sub: "Soulbound tokens",
                icon: Trophy,
                iconColor: "text-amber-400",
                iconBg: "bg-amber-500/10",
              },
              {
                label: "Privacy Score",
                value: "98/100",
                sub: "No data exposed",
                icon: Shield,
                iconColor: "text-emerald-400",
                iconBg: "bg-emerald-500/10",
              },
              {
                label: "Reputation",
                value: profile ? formatAmount(profile.reputation, 0) : "—",
                sub: "On-chain score",
                icon: Star,
                iconColor: "text-sky-400",
                iconBg: "bg-sky-500/10",
              },
              {
                label: "Claims",
                value: session ? String(claimList.length) : "—",
                sub: "Total claims",
                icon: Gamepad2,
                iconColor: "text-pink-400",
                iconBg: "bg-pink-500/10",
              },
            ].map((s) => (
              <div key={s.label} className="xl:col-span-1 col-span-1">
                <StatCard {...s} />
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {/* Recent claims */}
          <Card className="lg:col-span-3 gradient-card border-border/60">
            <CardHeader className="flex-row items-center justify-between pb-3 border-b border-border/40">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Activity className="h-4 w-4 text-violet-400" />
                Recent Claims
              </CardTitle>
              <Button variant="ghost" size="sm" className="gap-1 text-[11px] h-7">
                View all <ArrowRight className="h-3 w-3" />
              </Button>
            </CardHeader>
            <CardContent className="pt-3 space-y-1">
              {claimsLoading ? (
                <CardRowSkeleton rows={4} />
              ) : claimList.length > 0 ? (
                claimList.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-secondary/40 transition-colors group"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 border border-violet-500/20">
                      <Trophy className="h-3.5 w-3.5 text-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">Achievement claim</p>
                      <p className="text-[11px] text-muted-foreground font-mono truncate">{c.tx_hash.slice(0, 16)}…</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-400">+{formatAmount(c.reward_amount)}</p>
                      <p className="text-[10px] text-muted-foreground">{timeAgo(c.claimed_at)}</p>
                    </div>
                  </div>
                ))
              ) : (
                PLACEHOLDER_CLAIMS.map((a) => (
                  <div key={a.name} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-secondary/40 transition-colors">
                    <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      a.rarity === "legendary" ? "bg-amber-500/10 border border-amber-500/20" :
                      a.rarity === "epic"      ? "bg-purple-500/10 border border-purple-500/20" :
                      a.rarity === "rare"      ? "bg-blue-500/10 border border-blue-500/20" :
                      "bg-secondary border border-border/60"
                    )}>
                      <Trophy className={cn("h-3.5 w-3.5",
                        a.rarity === "legendary" ? "text-amber-400" :
                        a.rarity === "epic"      ? "text-purple-400" :
                        a.rarity === "rare"      ? "text-blue-400" : "text-muted-foreground"
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{a.name}</p>
                      <p className="text-[11px] text-muted-foreground">{a.game}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-medium",
                        RARITY_CONFIG[a.rarity as keyof typeof RARITY_CONFIG].cls
                      )}>
                        {RARITY_CONFIG[a.rarity as keyof typeof RARITY_CONFIG].label}
                      </span>
                      <span className="text-xs font-semibold text-emerald-400">{a.reward}</span>
                      {a.status === "claimable" && (
                        <Button size="sm" className="h-6 px-2 text-[10px] gradient-brand border-0">Claim</Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Right column */}
          <div className="lg:col-span-2 space-y-4">
            {/* Privacy score */}
            <Card className="gradient-card border-border/60 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Shield className="h-4 w-4 text-emerald-400" />
                  ZK Privacy Status
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {[
                  { label: "Proof coverage",    value: 100, isCount: false },
                  { label: "Data exposed",       value: 0,   isCount: false, invert: true },
                  { label: "Nullifiers stored",  value: claimList.length, isCount: true },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{row.label}</span>
                      <span className={row.isCount ? "text-violet-400 font-semibold" : "text-emerald-400 font-semibold"}>
                        {row.isCount ? row.value : `${row.value}%`}
                      </span>
                    </div>
                    {!row.isCount && (
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                        <div
                          className={cn("h-full rounded-full transition-all duration-700",
                            row.value === 100 ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                            row.value === 0   ? "bg-emerald-500" : "gradient-brand"
                          )}
                          style={{ width: `${row.value === 0 ? 100 : row.value}%` }}
                        />
                      </div>
                    )}
                  </div>
                ))}
                <div className="mt-3 rounded-lg bg-emerald-950/30 border border-emerald-900/30 px-3 py-2">
                  <p className="text-[10px] text-emerald-400/80 leading-relaxed">
                    ✓ All gameplay data stays on your device. Only ZK proofs are submitted on-chain.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Live activity feed */}
            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-sky-400" />
                  Live Activity
                  <span className="ml-auto flex items-center gap-1 text-[10px] text-emerald-400 font-normal">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-2">
                {LIVE_FEED.map((e) => (
                  <div key={e.id} className="flex items-start gap-2.5 text-[11px]">
                    <div className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-secondary flex items-center justify-center">
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="font-mono text-violet-300">{e.player}</span>
                      <span className="text-muted-foreground"> {e.action} </span>
                      <span className="text-foreground font-medium">{e.item}</span>
                      {e.amount && (
                        <span className="text-emerald-400 font-semibold"> +{e.amount}</span>
                      )}
                    </div>
                    <span className="shrink-0 text-muted-foreground/60">{e.time}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
