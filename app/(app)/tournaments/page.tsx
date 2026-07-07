"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { StatCardSkeleton, TournamentCardSkeleton } from "@/components/shared/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Swords, Trophy, Users, Coins, Clock, Crown, Plus, Zap,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { tournamentsApi } from "@/lib/api";
import { useApi, useApiMutation } from "@/hooks/use-api";
import type { Tournament } from "@/types";
import { cn } from "@/lib/utils";
import { CreateTournamentModal } from "@/components/tournaments/create-tournament-modal";

const STATUS_STYLES: Record<string, string> = {
  open:        "bg-emerald-950/60 text-emerald-300 border border-emerald-700/40",
  in_progress: "bg-sky-950/60 text-sky-300 border border-sky-700/40",
  finalised:   "bg-purple-950/60 text-purple-300 border border-purple-700/40",
  cancelled:   "bg-red-950/60 text-red-300 border border-red-700/40",
};

const PLACEHOLDER: Tournament[] = [
  { id: "t1", creator_id: "x", on_chain_id: 1, name: "Eclipse Forge Season 3", description: null, reward_token: "XLM",  entry_fee: 10,  payout_bps: [5000,3000,2000],       status: "in_progress", prize_pool: 5000,  participant_count: 128, max_participants: 256, starts_at: null, ends_at: new Date(Date.now() + 2 * 86400000).toISOString(), created_at: "", updated_at: "" },
  { id: "t2", creator_id: "x", on_chain_id: 2, name: "NeonDrift Weekly Cup",   description: null, reward_token: "USDC", entry_fee: 5,   payout_bps: [6000,2500,1500],       status: "in_progress", prize_pool: 1000,  participant_count: 64,  max_participants: 64,  starts_at: null, ends_at: new Date(Date.now() + 6 * 3600000).toISOString(),  created_at: "", updated_at: "" },
  { id: "t3", creator_id: "x", on_chain_id: 3, name: "TerraWar Grand Prix",    description: null, reward_token: "XLM",  entry_fee: 0,   payout_bps: [4000,3000,2000,1000],  status: "open",        prize_pool: 2000,  participant_count: 32,  max_participants: 128, starts_at: new Date(Date.now() + 3 * 86400000).toISOString(), ends_at: null, created_at: "", updated_at: "" },
  { id: "t4", creator_id: "x", on_chain_id: 4, name: "Quick Clash #12",        description: null, reward_token: "XLM",  entry_fee: 2,   payout_bps: [7000,3000],            status: "open",        prize_pool: 500,   participant_count: 18,  max_participants: 32,  starts_at: new Date(Date.now() + 12 * 3600000).toISOString(), ends_at: null, created_at: "", updated_at: "" },
  { id: "t5", creator_id: "x", on_chain_id: 5, name: "NeonDrift Invitational", description: null, reward_token: "USDC", entry_fee: 25,  payout_bps: [5000,2500,1500,1000],  status: "finalised",   prize_pool: 10000, participant_count: 64,  max_participants: 64,  starts_at: null, ends_at: null, created_at: "", updated_at: "" },
];

function Countdown({ to }: { to: string }) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    const tick = () => {
      const diff = new Date(to).getTime() - Date.now();
      if (diff <= 0) { setLabel("Ended"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setLabel(d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`);
    };
    tick();
    const t = setInterval(tick, 60000);
    return () => clearInterval(t);
  }, [to]);
  return <span>{label}</span>;
}

export default function TournamentsPage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState("All");
  const [enteredIds, setEnteredIds] = useState<Set<string>>(new Set());
  const [createOpen, setCreateOpen] = useState(false);

  const { data: apiTournaments, isLoading, refetch } = useApi(
    () => (session ? tournamentsApi.list() : Promise.resolve(null)),
    [session]
  );

  const tournaments: Tournament[] = apiTournaments ?? PLACEHOLDER;

  const { mutate: enterTournament, isLoading: isEntering } = useApiMutation(
    (id: string) => tournamentsApi.enter(id),
    {
      onSuccess: (_, id) => {
        setEnteredIds((prev) => new Set(Array.from(prev).concat(id)));
        toast.success("You've entered the tournament!", {
          description: "Good luck! Results will be announced after the tournament ends.",
        });
      },
      onError: (err) => {
        toast.error("Failed to enter tournament", { description: err });
      },
    }
  );

  const handleEnter = async (t: Tournament) => {
    if (!session) {
      toast.error("Connect your wallet to enter tournaments.");
      return;
    }
    if (enteredIds.has(t.id)) return;
    await enterTournament(t.id);
  };

  const filtered = tournaments.filter((t) =>
    filter === "All" ? true :
    filter === "Open" ? t.status === "open" :
    filter === "Live" ? t.status === "in_progress" :
    filter === "Ended" ? (t.status === "finalised" || t.status === "cancelled") : true
  );

  const activeCount = tournaments.filter((t) => t.status !== "finalised" && t.status !== "cancelled").length;

  return (
    <div className="flex flex-col h-full">
      <Header title="Tournaments" description="Compete and win on-chain prize pools" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {isLoading ? (
          <StatCardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Active"      value={activeCount}      sub="Open + live"  icon={Swords}  iconColor="text-sky-400"    iconBg="bg-sky-500/10"    />
            <StatCard label="Entered"     value={enteredIds.size}  sub="Your entries" icon={Trophy}  iconColor="text-violet-400" iconBg="bg-violet-500/10" />
            <StatCard label="Prize Won"   value="—"               sub="All time"     icon={Coins}   iconColor="text-emerald-400" iconBg="bg-emerald-500/10" />
            <StatCard label="Win Rate"    value="—"               sub="All time"     icon={Crown}   iconColor="text-amber-400"  iconBg="bg-amber-500/10"  />
          </div>
        )}

        {/* Filters + create */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex gap-1.5">
            {["All","Open","Live","Ended"].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                filter === f
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                  : "text-muted-foreground hover:bg-secondary border border-transparent"
              )}>{f}</button>
            ))}
          </div>
          <Button
            size="sm"
            className="gap-1.5 h-8 text-xs gradient-brand border-0"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-3.5 w-3.5" /> Create Tournament
          </Button>
        </div>

        {/* Tournament cards */}
        {isLoading ? (
          <TournamentCardSkeleton count={3} />
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">No {filter.toLowerCase()} tournaments found.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {filtered.map((t) => {
              const payouts = Array.isArray(t.payout_bps) ? t.payout_bps : [];
              const alreadyEntered = enteredIds.has(t.id);

              return (
                <Card key={t.id} className={cn(
                  "gradient-card border-border/60 flex flex-col transition-all duration-300 hover:translate-y-[-2px]",
                  t.status === "in_progress" && "border-sky-500/20 hover:border-sky-500/40",
                  t.status === "open"        && "border-emerald-500/20 hover:border-emerald-500/40",
                )}>
                  <div className={cn("h-0.5 w-full rounded-t-2xl",
                    t.status === "in_progress" ? "bg-gradient-to-r from-sky-500 to-indigo-500" :
                    t.status === "open"        ? "bg-gradient-to-r from-emerald-500 to-teal-500" :
                    t.status === "finalised"   ? "bg-gradient-to-r from-purple-500 to-pink-500" :
                    "bg-border"
                  )} />

                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-sm leading-snug">{t.name}</CardTitle>
                        {t.description && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">{t.description}</p>
                        )}
                      </div>
                      <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 capitalize",
                        STATUS_STYLES[t.status] ?? STATUS_STYLES.cancelled
                      )}>
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                  </CardHeader>

                  <CardContent className="flex-1 space-y-3 pt-0">
                    <div className="rounded-xl bg-gradient-to-br from-emerald-950/50 to-transparent border border-emerald-900/30 px-4 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Prize Pool</p>
                        <p className="text-xl font-bold text-emerald-400 leading-tight">
                          {t.prize_pool.toLocaleString()} <span className="text-sm">{t.reward_token}</span>
                        </p>
                      </div>
                      <Coins className="h-6 w-6 text-emerald-400/40" />
                    </div>

                    {payouts.length > 0 && (
                      <div>
                        <p className="text-[10px] text-muted-foreground mb-1.5">Payout structure</p>
                        <div className="flex gap-1.5 flex-wrap">
                          {payouts.slice(0, 4).map((bps, i) => (
                            <div key={i} className="flex items-center gap-1 rounded-lg bg-secondary px-2 py-1 text-[10px] font-semibold">
                              <Crown className={cn("h-2.5 w-2.5", i === 0 ? "text-amber-400" : i === 1 ? "text-slate-300" : "text-amber-700")} />
                              {(bps / 100).toFixed(0)}%
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <Separator className="opacity-40" />

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        {t.participant_count}{t.max_participants ? `/${t.max_participants}` : ""} players
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Coins className="h-3.5 w-3.5" />
                        Entry: {t.entry_fee === 0 ? "Free" : `${t.entry_fee} ${t.reward_token}`}
                      </div>
                      {(t.ends_at || t.starts_at) && (
                        <div className="flex items-center gap-1.5 col-span-2 text-sky-400/80">
                          <Clock className="h-3.5 w-3.5" />
                          {t.ends_at ? "Ends in " : "Starts in "}
                          <Countdown to={(t.ends_at ?? t.starts_at)!} />
                        </div>
                      )}
                    </div>

                    {t.status === "open" && (
                      alreadyEntered ? (
                        <div className="flex items-center gap-2 rounded-lg bg-violet-950/30 border border-violet-700/30 px-3 py-2 text-[11px] text-violet-300">
                          <Trophy className="h-3.5 w-3.5 shrink-0" />
                          You&apos;re entered — good luck!
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          disabled={isEntering}
                          onClick={() => handleEnter(t)}
                          className="w-full h-8 text-xs gap-1.5 gradient-brand border-0 glow-sm mt-1"
                        >
                          <Swords className="h-3.5 w-3.5" />
                          {isEntering ? "Entering…" : "Enter Tournament"}
                        </Button>
                      )
                    )}
                    {t.status === "finalised" && (
                      <Button size="sm" variant="outline" className="w-full h-8 text-xs gap-1.5 border-purple-500/30 text-purple-300">
                        <Zap className="h-3.5 w-3.5" /> Claim Prize
                      </Button>
                    )}
                    {t.status === "in_progress" && (
                      <div className="flex items-center gap-2 rounded-lg bg-sky-950/30 border border-sky-700/30 px-3 py-2 text-[11px] text-sky-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse shrink-0" />
                        Tournament in progress
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <CreateTournamentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => { refetch(); setCreateOpen(false); }}
      />
    </div>
  );
}
