"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { StatCardSkeleton, CardRowSkeleton } from "@/components/shared/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Vote, Users, CheckCircle2, XCircle, Plus, Coins, Scale,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { governanceApi } from "@/lib/api";
import { useApi, useApiMutation } from "@/hooks/use-api";
import type { Proposal } from "@/types";
import { cn } from "@/lib/utils";
import { NewProposalModal } from "@/components/governance/new-proposal-modal";

const STATUS_STYLES: Record<string, string> = {
  active:    "bg-sky-950/60 text-sky-300 border border-sky-700/40",
  passed:    "bg-emerald-950/60 text-emerald-300 border border-emerald-700/40",
  rejected:  "bg-red-950/60 text-red-300 border border-red-700/40",
  executed:  "bg-purple-950/60 text-purple-300 border border-purple-700/40",
  cancelled: "bg-secondary text-muted-foreground border border-border/60",
};

const PLACEHOLDER: Proposal[] = [
  { id: "p1", proposer_id: "x", title: "Increase reward pool allocation for indie games",  description: "Allocate 15% of the treasury to incentivise indie game integrations.",         status: "active",   votes_for: 8200,  votes_against: 1800,  quorum_bps: 2000, approval_bps: 6000, voting_ends_at: "2026-07-10", created_at: "", executed_at: null },
  { id: "p2", proposer_id: "x", title: "Add USDC as a default reward token for all games", description: "Enable game developers to select USDC as a reward token by default.",          status: "active",   votes_for: 5400,  votes_against: 4600,  quorum_bps: 2000, approval_bps: 6000, voting_ends_at: "2026-07-12", created_at: "", executed_at: null },
  { id: "p3", proposer_id: "x", title: "Reduce tournament minimum entry fee to 0.5 XLM",  description: "Lower the floor so small-wallet players can enter tournaments.",               status: "active",   votes_for: 12000, votes_against: 3000,  quorum_bps: 2000, approval_bps: 6000, voting_ends_at: "2026-07-08", created_at: "", executed_at: null },
  { id: "p4", proposer_id: "x", title: "Integrate Noir ZK circuits",                       description: "Add official support for Noir proofs in the ZK verifier contract.",            status: "passed",   votes_for: 18000, votes_against: 2000,  quorum_bps: 2000, approval_bps: 6000, voting_ends_at: "2026-06-30", created_at: "", executed_at: null },
  { id: "p5", proposer_id: "x", title: "Deploy governance token staking rewards",          description: "Staking rewards for CRO holders who participate in voting.",                   status: "rejected", votes_for: 4000,  votes_against: 12000, quorum_bps: 2000, approval_bps: 6000, voting_ends_at: "2026-06-20", created_at: "", executed_at: null },
];

export default function GovernancePage() {
  const { session } = useAuth();
  const [filter, setFilter] = useState("All");
  const [myVotes, setMyVotes] = useState<Record<string, boolean | null>>({});
  const [votingId, setVotingId] = useState<string | null>(null);
  const [proposalOpen, setProposalOpen] = useState(false);

  const { data: apiProposals, isLoading, refetch } = useApi(
    () => (session ? governanceApi.proposals() : Promise.resolve(null)),
    [session]
  );

  const proposals: Proposal[] = apiProposals ?? PLACEHOLDER;

  const { mutate: castVote } = useApiMutation(
    ({ id, support }: { id: string; support: boolean }) =>
      governanceApi.vote(id, support),
    {
      onSuccess: (_, { id, support }) => {
        setMyVotes((v) => ({ ...v, [id]: support }));
        toast.success(support ? "Voted for the proposal!" : "Voted against the proposal.", {
          description: "Your vote has been recorded on-chain.",
        });
      },
      onError: (err) => {
        toast.error("Vote failed", { description: err });
      },
    }
  );

  const handleVote = async (id: string, support: boolean) => {
    if (!session) {
      toast.error("Connect your wallet to vote.");
      return;
    }
    if (myVotes[id] !== undefined) {
      toast.info("You have already voted on this proposal.");
      return;
    }
    setVotingId(id);
    await castVote({ id, support });
    setVotingId(null);
  };

  const filtered = proposals.filter((p) =>
    filter === "All" ? true : p.status === filter.toLowerCase()
  );

  const activeCount = proposals.filter((p) => p.status === "active").length;

  return (
    <div className="flex flex-col h-full">
      <Header title="Governance" description="Vote on proposals and shape the ChronoRise protocol" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {isLoading ? (
          <StatCardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Active Proposals" value={activeCount}         sub="Voting open" icon={Vote}  iconColor="text-sky-400"    iconBg="bg-sky-500/10"    />
            <StatCard label="Total Proposals"  value={proposals.length}    sub="All time"   icon={Scale} iconColor="text-violet-400" iconBg="bg-violet-500/10" />
            <StatCard label="Voting Power"     value="—"                   sub="CRO tokens" icon={Coins} iconColor="text-amber-400"  iconBg="bg-amber-500/10"  />
            <StatCard label="Participation"    value={Object.keys(myVotes).length > 0 ? `${Object.keys(myVotes).length} votes` : "—"} sub="Your votes" icon={Users} iconColor="text-emerald-400" iconBg="bg-emerald-500/10"/>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
          {/* Proposals */}
          <div className="lg:col-span-3 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex gap-1.5">
                {["All","Active","Passed","Rejected"].map((f) => (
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
                onClick={() => setProposalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> New Proposal
              </Button>
            </div>

            {isLoading ? (
              <CardRowSkeleton rows={4} />
            ) : filtered.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No {filter.toLowerCase()} proposals found.</p>
            ) : (
              filtered.map((p) => {
                const total = p.votes_for + p.votes_against;
                const forPct = total > 0 ? (p.votes_for / total) * 100 : 0;
                const myVote = myVotes[p.id];
                const isVoting = votingId === p.id;

                return (
                  <Card key={p.id} className={cn(
                    "gradient-card border-border/60 transition-all duration-200",
                    p.status === "active" && "hover:border-violet-500/20"
                  )}>
                    {p.status === "active" && (
                      <div className="h-px w-full bg-gradient-to-r from-transparent via-violet-500/40 to-transparent" />
                    )}
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <CardTitle className="text-sm leading-snug mb-1">{p.title}</CardTitle>
                          <p className="text-[11px] text-muted-foreground">
                            {p.voting_ends_at
                              ? `Ends ${new Date(p.voting_ends_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
                              : "Voting window pending"}
                          </p>
                        </div>
                        <span className={cn("text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 capitalize", STATUS_STYLES[p.status] ?? STATUS_STYLES.cancelled)}>
                          {p.status}
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-3">
                      <p className="text-xs text-muted-foreground leading-relaxed">{p.description}</p>

                      {/* Vote bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-emerald-400 font-medium flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> For — {p.votes_for.toLocaleString()}
                          </span>
                          <span className="text-red-400 font-medium flex items-center gap-1">
                            {p.votes_against.toLocaleString()} — Against <XCircle className="h-3 w-3" />
                          </span>
                        </div>
                        <div className="relative h-2 w-full overflow-hidden rounded-full bg-secondary">
                          <div className="absolute left-0 h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-700"
                            style={{ width: `${forPct}%` }} />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>{forPct.toFixed(1)}% in favour</span>
                          <span>Threshold: {p.approval_bps / 100}%</span>
                        </div>
                      </div>

                      {p.status === "active" && (
                        myVote !== undefined ? (
                          <div className={cn(
                            "flex items-center gap-2 rounded-lg px-3 py-2 text-[11px]",
                            myVote
                              ? "bg-emerald-950/30 border border-emerald-700/30 text-emerald-300"
                              : "bg-red-950/30 border border-red-700/30 text-red-300"
                          )}>
                            {myVote ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                            You voted {myVote ? "for" : "against"} this proposal
                          </div>
                        ) : (
                          <div className="flex gap-2 pt-1">
                            <Button
                              size="sm"
                              disabled={isVoting}
                              onClick={() => handleVote(p.id, true)}
                              className="flex-1 h-7 text-xs gap-1 bg-transparent border border-emerald-700/40 text-emerald-400 hover:bg-emerald-950/40"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {isVoting ? "Voting…" : "Vote For"}
                            </Button>
                            <Button
                              size="sm"
                              disabled={isVoting}
                              onClick={() => handleVote(p.id, false)}
                              className="flex-1 h-7 text-xs gap-1 bg-transparent border border-red-700/40 text-red-400 hover:bg-red-950/40"
                            >
                              <XCircle className="h-3 w-3" />
                              {isVoting ? "Voting…" : "Vote Against"}
                            </Button>
                          </div>
                        )
                      )}
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Treasury sidebar */}
          <div className="space-y-4">
            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Coins className="h-4 w-4 text-amber-400" /> Treasury
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {[
                  { token: "XLM",  amount: "284,000", usd: "$42,600", cls: "text-amber-400", bgCls: "bg-amber-500/10 border-amber-700/30" },
                  { token: "USDC", amount: "58,400",  usd: "$58,400", cls: "text-sky-400",   bgCls: "bg-sky-500/10 border-sky-700/30"   },
                ].map((t) => (
                  <div key={t.token} className={cn("rounded-xl border p-3", t.bgCls)}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{t.token}</span>
                    </div>
                    <p className={cn("text-xl font-bold", t.cls)}>{t.amount}</p>
                    <p className="text-[11px] text-muted-foreground">≈ {t.usd}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Vote className="h-4 w-4 text-violet-400" /> Your Power
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div>
                  <p className="text-2xl font-bold text-gradient">{session ? "—" : "—"}</p>
                  <p className="text-xs text-muted-foreground">CRO governance tokens</p>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>Network share</span>
                    <span className="text-violet-400">—</span>
                  </div>
                  <Progress value={0} className="h-1.5" />
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Voting weight is read directly from the CRO token contract — self-reporting is not allowed.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <NewProposalModal
        open={proposalOpen}
        onClose={() => setProposalOpen(false)}
        onCreated={() => { refetch(); setProposalOpen(false); }}
      />
    </div>
  );
}
