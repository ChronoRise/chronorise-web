"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { AchievementCardSkeleton, StatCardSkeleton } from "@/components/shared/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Trophy, Lock, CheckCircle2, Zap, Shield, Sparkles,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { achievementsApi } from "@/lib/api";
import { useApi } from "@/hooks/use-api";
import type { Achievement } from "@/types";
import { cn } from "@/lib/utils";

// ─── Rarity visual config ─────────────────────────────────────────────────────
const RARITY = {
  legendary: {
    border: "border-amber-500/40",
    bg:     "bg-gradient-to-br from-amber-950/40 to-amber-900/10",
    badge:  "bg-amber-950/60 text-amber-300 border border-amber-700/40",
    icon:   "bg-amber-500/15 text-amber-400",
    glow:   "hover:shadow-[0_0_20px_hsl(43_96%_50%_/_0.2)]",
    label:  "LEGENDARY",
  },
  epic: {
    border: "border-purple-500/40",
    bg:     "bg-gradient-to-br from-purple-950/40 to-purple-900/10",
    badge:  "bg-purple-950/60 text-purple-300 border border-purple-700/40",
    icon:   "bg-purple-500/15 text-purple-400",
    glow:   "hover:shadow-[0_0_20px_hsl(262_83%_68%_/_0.2)]",
    label:  "EPIC",
  },
  rare: {
    border: "border-blue-500/30",
    bg:     "bg-gradient-to-br from-blue-950/30 to-blue-900/5",
    badge:  "bg-blue-950/60 text-blue-300 border border-blue-700/40",
    icon:   "bg-blue-500/15 text-blue-400",
    glow:   "hover:shadow-[0_0_20px_hsl(200_90%_55%_/_0.2)]",
    label:  "RARE",
  },
  common: {
    border: "border-border/60",
    bg:     "gradient-card",
    badge:  "bg-secondary text-muted-foreground border border-border/60",
    icon:   "bg-secondary text-muted-foreground",
    glow:   "hover:border-border",
    label:  "COMMON",
  },
};

type AchievementWithStatus = Achievement & { status: string };

const PLACEHOLDER: AchievementWithStatus[] = [
  { id: "1", game_id: "g1", on_chain_id: 1, name: "Raid Boss Slayer",  description: "Defeat the final raid boss without losing a team member.", difficulty: "legendary", reward_amount: 200, reward_token: "XLM", circuit_id: 1, badge_type_id: 1, is_active: true, created_at: "", updated_at: "", status: "claimable" },
  { id: "2", game_id: "g1", on_chain_id: 2, name: "Arena Champion",    description: "Win 10 consecutive arena matches.",                        difficulty: "epic",      reward_amount: 100, reward_token: "XLM", circuit_id: 2, badge_type_id: 2, is_active: true, created_at: "", updated_at: "", status: "claimable" },
  { id: "3", game_id: "g2", on_chain_id: 3, name: "Speed Runner",      description: "Complete the Neon Circuit in under 2 minutes.",            difficulty: "rare",      reward_amount: 50,  reward_token: "XLM", circuit_id: 3, badge_type_id: 3, is_active: true, created_at: "", updated_at: "", status: "claimed"   },
  { id: "4", game_id: "g1", on_chain_id: 4, name: "First Blood",       description: "Get your first kill in PvP mode.",                         difficulty: "common",    reward_amount: 20,  reward_token: "USDC",circuit_id: 4, badge_type_id: 4, is_active: true, created_at: "", updated_at: "", status: "claimed"   },
  { id: "5", game_id: "g1", on_chain_id: 5, name: "Shadow Stalker",    description: null,                                                       difficulty: "epic",      reward_amount: 120, reward_token: "XLM", circuit_id: 5, badge_type_id: 5, is_active: true, created_at: "", updated_at: "", status: "locked"    },
  { id: "6", game_id: "g3", on_chain_id: 6, name: "Dragon Tamer",      description: null,                                                       difficulty: "legendary", reward_amount: 500, reward_token: "XLM", circuit_id: 6, badge_type_id: 6, is_active: true, created_at: "", updated_at: "", status: "locked"    },
  { id: "7", game_id: "g3", on_chain_id: 7, name: "Daily Warrior",     description: "Log in and complete one battle every day for 7 days.",     difficulty: "common",    reward_amount: 20,  reward_token: "XLM", circuit_id: 7, badge_type_id: 7, is_active: true, created_at: "", updated_at: "", status: "pending"   },
  { id: "8", game_id: "g2", on_chain_id: 8, name: "Perfect Run",       description: null,                                                       difficulty: "rare",      reward_amount: 75,  reward_token: "XLM", circuit_id: 8, badge_type_id: 8, is_active: true, created_at: "", updated_at: "", status: "locked"    },
];

const FILTERS = ["All", "Claimable", "Claimed", "Locked", "Pending"] as const;
type Filter = typeof FILTERS[number];

export default function AchievementsPage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState<Filter>("All");
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [localClaimed, setLocalClaimed] = useState<Set<string>>(new Set());

  const { data: claims, isLoading } = useApi(
    () => (session ? achievementsApi.myClaims() : Promise.resolve([])),
    [session]
  );

  // Merge real claim status into placeholder/achievement list
  const claimedIds = new Set<string>(
    Array.from(claims ?? []).map((c) => c.achievement_id).concat(Array.from(localClaimed))
  );

  const achievements: AchievementWithStatus[] = PLACEHOLDER.map((a) => ({
    ...a,
    status: claimedIds.has(a.id) ? "claimed" : a.status,
  }));

  const filtered = achievements.filter((a) =>
    filter === "All" ? true : a.status === filter.toLowerCase()
  );

  const claimableCount = achievements.filter((a) => a.status === "claimable").length;
  const claimedCount   = (claims?.length ?? 0) + localClaimed.size;
  const lockedCount    = achievements.filter((a) => a.status === "locked").length;

  const handleClaim = async (achievement: AchievementWithStatus) => {
    if (!session) {
      toast.error("Connect your wallet to claim rewards.");
      return;
    }
    setClaimingId(achievement.id);
    try {
      // Proof generation happens in the game SDK — here we simulate the flow.
      // In production: achievementsApi.claim({ achievement_id, proof, public_inputs })
      await new Promise((r) => setTimeout(r, 1500));
      setLocalClaimed((prev) => new Set(Array.from(prev).concat(achievement.id)));
      toast.success(`${achievement.name} claimed!`, {
        description: `+${achievement.reward_amount} ${achievement.reward_token} sent to your wallet.`,
      });
    } catch {
      toast.error("Claim failed. Please try again.");
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <Header title="Achievements" description="Unlock, verify, and claim achievement rewards" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Stats */}
        {isLoading ? (
          <StatCardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Unlocked"   value={claimedCount + claimableCount} sub="Achievements"     icon={Trophy} iconColor="text-amber-400"  iconBg="bg-amber-500/10" />
            <StatCard label="Claimable"  value={claimableCount}                sub="Ready now"        icon={Zap}    iconColor="text-violet-400" iconBg="bg-violet-500/10" glow={claimableCount > 0} />
            <StatCard label="Locked"     value={lockedCount}                   sub="Keep playing"     icon={Lock}   iconColor="text-slate-400"  iconBg="bg-slate-500/10" />
            <StatCard label="NFT Badges" value={claimedCount}                  sub="Soulbound tokens" icon={Shield} iconColor="text-emerald-400" iconBg="bg-emerald-500/10" />
          </div>
        )}

        {/* Privacy banner */}
        <div className="flex items-center gap-3 rounded-xl border border-emerald-800/40 bg-emerald-950/20 px-4 py-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-700/30">
            <Shield className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-emerald-300">ZK-verified achievements</p>
            <p className="text-[11px] text-emerald-400/60">
              Achievement conditions are proved with zero-knowledge proofs. Gameplay data, scores, and match history never leave your device.
            </p>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1.5 flex-wrap">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-150",
                filter === f
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground border border-transparent"
              )}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Achievement grid */}
        {isLoading ? (
          <AchievementCardSkeleton count={8} />
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No {filter.toLowerCase()} achievements found.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {filtered.map((a) => {
              const r = RARITY[a.difficulty as keyof typeof RARITY] ?? RARITY.common;
              const isLocked = a.status === "locked";
              const isClaiming = claimingId === a.id;

              return (
                <div
                  key={a.id}
                  className={cn(
                    "relative overflow-hidden rounded-2xl border transition-all duration-300",
                    r.border, r.bg, r.glow,
                    isLocked && "opacity-50 saturate-0",
                    "hover:translate-y-[-2px]"
                  )}
                >
                  {(a.difficulty === "legendary" || a.difficulty === "epic") && !isLocked && (
                    <div className="absolute inset-x-0 top-0 h-px animate-shimmer opacity-60"
                      style={{ background: "linear-gradient(90deg, transparent, #a855f7, transparent)", backgroundSize: "200% auto" }}
                    />
                  )}

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className={cn("flex h-11 w-11 items-center justify-center rounded-xl", r.icon)}>
                        {isLocked
                          ? <Lock className="h-5 w-5" />
                          : a.status === "claimed"
                          ? <CheckCircle2 className="h-5 w-5" />
                          : <Trophy className="h-5 w-5" />}
                      </div>
                      <span className={cn("rounded-full px-2 py-0.5 text-[9px] font-bold tracking-widest", r.badge)}>
                        {r.label}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold leading-snug mb-1">{a.name}</h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed min-h-[32px]">
                      {isLocked
                        ? "Complete hidden objectives to unlock this achievement."
                        : a.description ?? "No description available."}
                    </p>

                    <div className="mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-3 w-3 text-emerald-400" />
                        <span className="text-xs font-bold text-emerald-400">
                          {a.reward_amount} {a.reward_token}
                        </span>
                      </div>
                      <span className={cn(
                        "text-[10px] font-medium capitalize px-2 py-0.5 rounded-full border",
                        a.status === "claimable" ? "bg-violet-950/60 text-violet-300 border-violet-700/40" :
                        a.status === "claimed"   ? "bg-emerald-950/60 text-emerald-300 border-emerald-700/40" :
                        a.status === "pending"   ? "bg-sky-950/60 text-sky-300 border-sky-700/40" :
                        "bg-secondary text-muted-foreground border-border/40"
                      )}>
                        {a.status}
                      </span>
                    </div>

                    {a.status === "claimable" && (
                      <Button
                        size="sm"
                        disabled={isClaiming}
                        onClick={() => handleClaim(a)}
                        className="mt-3 w-full h-8 text-xs gap-1.5 gradient-brand border-0 glow-sm"
                      >
                        {isClaiming ? (
                          <>Claiming…</>
                        ) : (
                          <><Zap className="h-3 w-3" /> Claim Reward</>
                        )}
                      </Button>
                    )}
                    {a.status === "pending" && (
                      <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>Generating ZK proof…</span>
                          <span>62%</span>
                        </div>
                        <Progress value={62} className="h-1" />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
