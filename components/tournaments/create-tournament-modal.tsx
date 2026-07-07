"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { tournamentsApi } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { Coins, Plus, X } from "lucide-react";

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

const REWARD_TOKENS = ["XLM", "USDC"] as const;

export function CreateTournamentModal({ open, onClose, onCreated }: CreateTournamentModalProps) {
  const { session } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    reward_token: "XLM" as "XLM" | "USDC",
    entry_fee: "",
    max_participants: "",
    starts_at: "",
    ends_at: "",
    payouts: ["5000", "3000", "2000"],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof form, val: string) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const updatePayout = (i: number, val: string) => {
    const next = [...form.payouts];
    next[i] = val;
    setForm((f) => ({ ...f, payouts: next }));
  };

  const addPayout = () => {
    if (form.payouts.length >= 10) return;
    setForm((f) => ({ ...f, payouts: [...f.payouts, ""] }));
  };

  const removePayout = (i: number) => {
    setForm((f) => ({ ...f, payouts: f.payouts.filter((_, idx) => idx !== i) }));
  };

  const payoutSum = form.payouts.reduce((s, v) => s + (parseInt(v) || 0), 0);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Name is required.";
    if (!form.entry_fee || isNaN(Number(form.entry_fee)) || Number(form.entry_fee) < 0)
      e.entry_fee = "Enter a valid entry fee (0 for free).";
    if (payoutSum !== 10000)
      e.payouts = `Payouts must sum to 100% (10000 bps). Current: ${payoutSum / 100}%`;
    if (form.payouts.some((v) => !v || isNaN(parseInt(v)) || parseInt(v) <= 0))
      e.payouts = "All payout slots must be positive numbers.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { toast.error("Connect your wallet first."); return; }
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await tournamentsApi.create({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        reward_token: form.reward_token,
        entry_fee: Number(form.entry_fee),
        payout_bps: form.payouts.map((v) => parseInt(v)),
        max_participants: form.max_participants ? parseInt(form.max_participants) : undefined,
        starts_at: form.starts_at || undefined,
        ends_at: form.ends_at || undefined,
      });
      toast.success("Tournament created!", {
        description: `${form.name} is now live on-chain.`,
      });
      onCreated();
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create tournament.";
      toast.error("Creation failed", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm({ name: "", description: "", reward_token: "XLM", entry_fee: "", max_participants: "", starts_at: "", ends_at: "", payouts: ["5000", "3000", "2000"] });
    setErrors({});
  };

  const handleClose = () => { resetForm(); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md glass border-border/60">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Coins className="h-4 w-4 text-emerald-400" />
            Create Tournament
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Deploy an on-chain tournament with a prize pool and payout structure.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="t-name" className="text-xs font-medium">Tournament Name *</Label>
            <Input
              id="t-name"
              placeholder="e.g. Eclipse Forge Season 4"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={cn("h-9 text-sm", errors.name && "border-red-700/60")}
            />
            {errors.name && <p className="text-[11px] text-red-400">{errors.name}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="t-desc" className="text-xs font-medium">Description</Label>
            <Input
              id="t-desc"
              placeholder="Optional description"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          {/* Token + entry fee */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Reward Token</Label>
              <div className="flex gap-1">
                {REWARD_TOKENS.map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => set("reward_token", t)}
                    className={cn(
                      "flex-1 rounded-lg border py-2 text-xs font-semibold transition-all",
                      form.reward_token === t
                        ? "border-violet-500/40 bg-violet-500/15 text-violet-300"
                        : "border-border/60 text-muted-foreground hover:border-border"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-fee" className="text-xs font-medium">Entry Fee *</Label>
              <Input
                id="t-fee"
                type="number"
                min="0"
                step="0.1"
                placeholder="0 = free"
                value={form.entry_fee}
                onChange={(e) => set("entry_fee", e.target.value)}
                className={cn("h-9 text-sm", errors.entry_fee && "border-red-700/60")}
              />
              {errors.entry_fee && <p className="text-[11px] text-red-400">{errors.entry_fee}</p>}
            </div>
          </div>

          {/* Payouts */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium">Payout Structure (bps) *</Label>
              <span className={cn("text-[10px] font-semibold", payoutSum === 10000 ? "text-emerald-400" : "text-amber-400")}>
                Total: {(payoutSum / 100).toFixed(0)}%
              </span>
            </div>
            <div className="space-y-1.5">
              {form.payouts.map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted-foreground w-10 shrink-0">#{i + 1}</span>
                  <Input
                    type="number"
                    min="1"
                    max="10000"
                    placeholder="e.g. 5000"
                    value={v}
                    onChange={(e) => updatePayout(i, e.target.value)}
                    className="h-8 text-sm flex-1"
                  />
                  <span className="text-[10px] text-muted-foreground w-10 shrink-0">
                    {v ? `${(parseInt(v) / 100).toFixed(0)}%` : "0%"}
                  </span>
                  {form.payouts.length > 1 && (
                    <button type="button" onClick={() => removePayout(i)} className="text-muted-foreground hover:text-red-400 transition-colors">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {form.payouts.length < 10 && (
                <button type="button" onClick={addPayout}
                  className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors mt-1">
                  <Plus className="h-3 w-3" /> Add place
                </button>
              )}
            </div>
            {errors.payouts && <p className="text-[11px] text-red-400">{errors.payouts}</p>}
          </div>

          {/* Max participants */}
          <div className="space-y-1.5">
            <Label htmlFor="t-max" className="text-xs font-medium">Max Participants</Label>
            <Input
              id="t-max"
              type="number"
              min="2"
              placeholder="Leave blank for unlimited"
              value={form.max_participants}
              onChange={(e) => set("max_participants", e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-start" className="text-xs font-medium">Starts At</Label>
              <Input
                id="t-start"
                type="datetime-local"
                value={form.starts_at}
                onChange={(e) => set("starts_at", e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-end" className="text-xs font-medium">Ends At</Label>
              <Input
                id="t-end"
                type="datetime-local"
                value={form.ends_at}
                onChange={(e) => set("ends_at", e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1 h-9 text-xs border-border/60" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1 h-9 text-xs gradient-brand border-0">
              {isSubmitting ? "Creating…" : "Create Tournament"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
