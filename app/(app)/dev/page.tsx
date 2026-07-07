"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/layout/header";
import { StatCard } from "@/components/shared/stat-card";
import { StatCardSkeleton, CardRowSkeleton } from "@/components/shared/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Code2, Plus, Key, Webhook, Download, Trophy,
  CheckCircle2, Copy, Gamepad2, RefreshCw, ExternalLink, AlertTriangle,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { gamesApi } from "@/lib/api";
import { useApi, useApiMutation } from "@/hooks/use-api";
import type { Game } from "@/types";
import { cn } from "@/lib/utils";
import { RegisterGameModal } from "@/components/dev/register-game-modal";

const PLACEHOLDER_GAMES: Game[] = [
  { id: "game_abc123", owner_id: "x", name: "Eclipse Forge", description: "Fantasy RPG with raid mechanics", website_url: "https://eclipseforge.io", webhook_url: "https://eclipseforge.io/webhooks/chronorise", api_key_preview: "...ef42", achievement_count: 12, player_count: 980, created_at: "" },
  { id: "game_def456", owner_id: "x", name: "NeonDrift",     description: "Arcade racing with speed achievements",   website_url: "https://neondrift.gg",    webhook_url: "https://api.neondrift.gg/hooks",          api_key_preview: "...9b11", achievement_count: 6,  player_count: 260, created_at: "" },
];

const SDKS = [
  { name: "JavaScript SDK", lang: "TypeScript / JS", version: "v1.2.0", tag: "Recommended", href: "#" },
  { name: "Unity SDK",      lang: "C#",              version: "v1.0.4", tag: null,          href: "#" },
  { name: "Godot SDK",      lang: "GDScript",        version: "v1.0.1", tag: null,          href: "#" },
  { name: "Rust SDK",       lang: "Rust",            version: "v1.1.0", tag: null,          href: "#" },
  { name: "Unreal SDK",     lang: "C++",             version: "v0.9.3", tag: "Beta",        href: "#" },
  { name: "Mobile SDK",     lang: "Swift / Kotlin",  version: "v0.8.0", tag: "Beta",        href: "#" },
];

const SNIPPET = `// 1. Generate ZK proof inside your game client
const proof = await chronorise.generateProof({
  circuitId: "circuit_abc123",
  witness: localWitness,  // computed on-device — never sent
});

// 2. Submit claim to ChronoRise backend
const result = await chronorise.claim({
  achievement_id: "uuid-here",
  proof,                    // { a, b, c } — Groth16 bytes
  public_inputs: [],
});
// result → { tx_hash, reward_amount, badge_token_id, nullifier_hex }`;

export default function DevPortalPage() {
  const { session } = useAuth();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [confirmRotateId, setConfirmRotateId] = useState<string | null>(null);
  const [newKeys, setNewKeys] = useState<Record<string, string>>({});

  const { data: apiGames, isLoading, refetch } = useApi(
    () => (session ? gamesApi.list() : Promise.resolve(null)),
    [session]
  );

  const games: Game[] = apiGames ?? PLACEHOLDER_GAMES;

  const { mutate: rotateKey, isLoading: isRotating } = useApiMutation(
    (gameId: string) => gamesApi.rotateKey(gameId),
    {
      onSuccess: (data, gameId) => {
        setNewKeys((k) => ({ ...k, [gameId]: data.api_key }));
        setConfirmRotateId(null);
        toast.success("API key rotated!", {
          description: "Copy your new key — it won't be shown again.",
          duration: 8000,
        });
      },
      onError: (err) => {
        toast.error("Key rotation failed", { description: err });
        setConfirmRotateId(null);
      },
    }
  );

  const handleRotateConfirm = async (gameId: string) => {
    await rotateKey(gameId);
  };

  const copyKey = (gameId: string, key?: string) => {
    const val = key ?? `(key preview only — rotate to get full key)`;
    navigator.clipboard.writeText(val);
    setCopiedKey(gameId);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const totalAchievements = games.reduce((s, g) => s + (g.achievement_count ?? 0), 0);
  const totalPlayers = games.reduce((s, g) => s + (g.player_count ?? 0), 0);

  return (
    <div className="flex flex-col h-full">
      <Header title="Developer Portal" description="Register games, manage achievements, and integrate the SDK" />

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {isLoading ? (
          <StatCardSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Registered Games"  value={games.length}                     sub="Active"          icon={Gamepad2}    iconColor="text-teal-400"   iconBg="bg-teal-500/10"   />
            <StatCard label="Achievements"      value={totalAchievements}                sub="Total defined"   icon={Trophy}      iconColor="text-amber-400"  iconBg="bg-amber-500/10"  />
            <StatCard label="Players"           value={totalPlayers.toLocaleString()}    sub="Using your games" icon={Code2}      iconColor="text-violet-400" iconBg="bg-violet-500/10" />
            <StatCard label="Claims Today"      value="—"                                sub="Via API"         icon={CheckCircle2} iconColor="text-emerald-400" iconBg="bg-emerald-500/10" />
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Games */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">My Games</h2>
              <Button
                size="sm"
                className="gap-1.5 h-8 text-xs gradient-brand border-0"
                onClick={() => setRegisterOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" /> Register Game
              </Button>
            </div>

            {isLoading ? (
              <CardRowSkeleton rows={4} />
            ) : (
              games.map((g) => {
                const rotatedKey = newKeys[g.id];
                const isConfirming = confirmRotateId === g.id;
                const rotating = isRotating && isConfirming;

                return (
                  <Card key={g.id} className="gradient-card border-border/60 hover:border-violet-500/20 transition-all">
                    <div className="h-px w-full bg-gradient-to-r from-transparent via-teal-500/40 to-transparent" />
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <CardTitle className="text-sm">{g.name}</CardTitle>
                          <p className="text-xs text-muted-foreground mt-0.5">{g.description}</p>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950/60 text-emerald-300 border border-emerald-700/40">
                          Active
                        </span>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-4">
                      {/* Metrics */}
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        {[
                          { label: "Achievements", val: g.achievement_count ?? 0 },
                          { label: "Players",      val: (g.player_count ?? 0).toLocaleString() },
                          { label: "Game ID",      val: g.id.slice(0, 10) + "…", mono: true },
                        ].map((m) => (
                          <div key={m.label} className="rounded-lg bg-secondary/50 border border-border/40 p-2.5 text-center">
                            <p className="text-muted-foreground text-[10px] mb-0.5">{m.label}</p>
                            <p className={cn("font-semibold", m.mono && "font-mono text-[10px]")}>{m.val}</p>
                          </div>
                        ))}
                      </div>

                      <Separator className="opacity-40" />

                      {/* Revealed new key after rotation */}
                      {rotatedKey && (
                        <div className="rounded-lg border border-emerald-700/40 bg-emerald-950/20 p-3 space-y-2">
                          <p className="text-[11px] text-emerald-300 font-medium flex items-center gap-1.5">
                            <Key className="h-3 w-3" /> New API Key — copy now
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] truncate flex-1 text-foreground">{rotatedKey}</span>
                            <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] shrink-0"
                              onClick={() => copyKey(g.id, rotatedKey)}>
                              {copiedKey === g.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* API Key */}
                      {!rotatedKey && (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Key className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground">API Key</span>
                            <span className="font-mono text-xs truncate">••••••••••••{g.api_key_preview}</span>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] gap-1"
                              onClick={() => copyKey(g.id)}>
                              {copiedKey === g.id
                                ? <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                : <Copy className="h-3 w-3" />}
                              {copiedKey === g.id ? "Copied" : "Copy"}
                            </Button>
                            {isConfirming ? (
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-amber-400 flex items-center gap-1">
                                  <AlertTriangle className="h-3 w-3" /> Rotate?
                                </span>
                                <Button
                                  size="sm"
                                  disabled={rotating}
                                  onClick={() => handleRotateConfirm(g.id)}
                                  className="h-7 px-2 text-[10px] bg-amber-600 hover:bg-amber-500 border-0 text-white"
                                >
                                  {rotating ? "…" : "Yes"}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setConfirmRotateId(null)}
                                  className="h-7 px-2 text-[10px]"
                                >
                                  No
                                </Button>
                              </div>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-[11px] gap-1 border-amber-700/40 text-amber-400 hover:bg-amber-950/20"
                                onClick={() => setConfirmRotateId(g.id)}
                              >
                                <RefreshCw className="h-3 w-3" /> Rotate
                              </Button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Webhook */}
                      <div className="flex items-center gap-2 text-xs">
                        <Webhook className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-muted-foreground">Webhook:</span>
                        <span className="truncate text-foreground/80 flex-1">{g.webhook_url ?? "Not set"}</span>
                      </div>

                      <Separator className="opacity-40" />

                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1 h-7 text-xs gap-1 border-border/60">
                          <Trophy className="h-3 w-3" /> Achievements
                        </Button>
                        <Button variant="ghost" size="sm" className="flex-1 h-7 text-xs gap-1">
                          <Webhook className="h-3 w-3" /> Events log
                        </Button>
                        {g.website_url && (
                          <a href={g.website_url} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="sm" className="h-7 w-7 px-0">
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-4">
            {/* SDKs */}
            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Download className="h-4 w-4 text-teal-400" /> SDKs
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3 space-y-1">
                {SDKS.map((sdk) => (
                  <a key={sdk.name} href={sdk.href}
                    className="flex items-center justify-between rounded-lg px-3 py-2 hover:bg-secondary/50 transition-colors group">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium">{sdk.name}</span>
                        {sdk.tag && (
                          <span className={cn("text-[9px] font-bold px-1.5 py-0.5 rounded-full",
                            sdk.tag === "Recommended" ? "bg-violet-950/60 text-violet-300 border border-violet-700/40" : "bg-amber-950/60 text-amber-300 border border-amber-700/40"
                          )}>{sdk.tag}</span>
                        )}
                      </div>
                      <p className="text-[10px] text-muted-foreground">{sdk.lang} · {sdk.version}</p>
                    </div>
                    <Download className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                  </a>
                ))}
              </CardContent>
            </Card>

            {/* Quick start */}
            <Card className="gradient-card border-border/60">
              <CardHeader className="pb-3 border-b border-border/40">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-violet-400" /> Quick Start
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-3">
                <pre className="overflow-x-auto rounded-lg bg-background border border-border/40 p-3 text-[10px] leading-relaxed text-muted-foreground">
                  <code>{SNIPPET}</code>
                </pre>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <RegisterGameModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onRegistered={() => { refetch(); setRegisterOpen(false); }}
      />
    </div>
  );
}

// Local alias to avoid import conflict
const Check = CheckCircle2;
