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
import { gamesApi } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { Gamepad2, Key, Copy, Check } from "lucide-react";

interface RegisterGameModalProps {
  open: boolean;
  onClose: () => void;
  onRegistered: () => void;
}

interface ApiKeyRevealProps {
  apiKey: string;
  gameName: string;
  onDone: () => void;
}

function ApiKeyReveal({ apiKey, gameName, onDone }: ApiKeyRevealProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-emerald-700/40 bg-emerald-950/20 p-4 space-y-2">
        <div className="flex items-center gap-2 text-emerald-300 text-sm font-medium">
          <Key className="h-4 w-4" />
          {gameName} registered!
        </div>
        <p className="text-[11px] text-emerald-400/70">
          Copy your API key now — it will not be shown again.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium">Your API Key</Label>
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-lg border border-border/60 bg-secondary/50 px-3 py-2 font-mono text-xs text-foreground break-all">
            {apiKey}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9 px-3 shrink-0 border-border/60 gap-1.5"
            onClick={handleCopy}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : "Copy"}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-amber-800/40 bg-amber-950/20 px-3 py-2 text-[11px] text-amber-300">
        ⚠ Store this key securely. For security it is stored as a hash — you cannot retrieve it later.
      </div>

      <Button className="w-full h-9 text-xs gradient-brand border-0" onClick={onDone}>
        Done
      </Button>
    </div>
  );
}

export function RegisterGameModal({ open, onClose, onRegistered }: RegisterGameModalProps) {
  const { session } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [revealKey, setRevealKey] = useState<{ key: string; name: string } | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    website_url: "",
    webhook_url: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof form, val: string) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Game name is required.";
    if (form.website_url && !/^https?:\/\/.+/.test(form.website_url))
      e.website_url = "Must be a valid URL starting with http(s)://";
    if (form.webhook_url && !/^https?:\/\/.+/.test(form.webhook_url))
      e.webhook_url = "Must be a valid URL starting with http(s)://";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { toast.error("Connect your wallet to register a game."); return; }
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const res = await gamesApi.register({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        website_url: form.website_url.trim() || undefined,
        webhook_url: form.webhook_url.trim() || undefined,
      });
      setRevealKey({ key: res.api_key, name: form.name.trim() });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to register game.";
      toast.error("Registration failed", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDone = () => {
    setRevealKey(null);
    resetForm();
    onRegistered();
  };

  const resetForm = () => {
    setForm({ name: "", description: "", website_url: "", webhook_url: "" });
    setErrors({});
  };

  const handleClose = () => {
    if (revealKey) return; // prevent closing while key is displayed
    resetForm();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md glass border-border/60">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Gamepad2 className="h-4 w-4 text-teal-400" />
            Register Game
          </DialogTitle>
          {!revealKey && (
            <DialogDescription className="text-xs text-muted-foreground">
              Register your game to create achievements, manage reward pools, and integrate the SDK.
            </DialogDescription>
          )}
        </DialogHeader>

        {revealKey ? (
          <ApiKeyReveal apiKey={revealKey.key} gameName={revealKey.name} onDone={handleDone} />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {/* Name */}
            <div className="space-y-1.5">
              <Label htmlFor="g-name" className="text-xs font-medium">Game Name *</Label>
              <Input
                id="g-name"
                placeholder="e.g. Eclipse Forge"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className={cn("h-9 text-sm", errors.name && "border-red-700/60")}
              />
              {errors.name && <p className="text-[11px] text-red-400">{errors.name}</p>}
            </div>

            {/* Description */}
            <div className="space-y-1.5">
              <Label htmlFor="g-desc" className="text-xs font-medium">Description</Label>
              <Input
                id="g-desc"
                placeholder="Short description of your game"
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            {/* Website */}
            <div className="space-y-1.5">
              <Label htmlFor="g-website" className="text-xs font-medium">Website URL</Label>
              <Input
                id="g-website"
                type="url"
                placeholder="https://yourgame.io"
                value={form.website_url}
                onChange={(e) => set("website_url", e.target.value)}
                className={cn("h-9 text-sm", errors.website_url && "border-red-700/60")}
              />
              {errors.website_url && <p className="text-[11px] text-red-400">{errors.website_url}</p>}
            </div>

            {/* Webhook */}
            <div className="space-y-1.5">
              <Label htmlFor="g-webhook" className="text-xs font-medium">Webhook URL</Label>
              <Input
                id="g-webhook"
                type="url"
                placeholder="https://yourgame.io/webhooks/chronorise"
                value={form.webhook_url}
                onChange={(e) => set("webhook_url", e.target.value)}
                className={cn("h-9 text-sm", errors.webhook_url && "border-red-700/60")}
              />
              {errors.webhook_url && <p className="text-[11px] text-red-400">{errors.webhook_url}</p>}
              <p className="text-[10px] text-muted-foreground">
                ChronoRise will POST claim and achievement events to this endpoint.
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" className="flex-1 h-9 text-xs border-border/60" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="flex-1 h-9 text-xs gradient-brand border-0">
                {isSubmitting ? "Registering…" : "Register Game"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
