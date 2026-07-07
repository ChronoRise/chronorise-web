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
import { governanceApi } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { Vote } from "lucide-react";

interface NewProposalModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function NewProposalModal({ open, onClose, onCreated }: NewProposalModalProps) {
  const { session } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof form, val: string) => {
    setForm((f) => ({ ...f, [key]: val }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (form.title.length > 120) e.title = "Title must be 120 characters or fewer.";
    if (!form.description.trim()) e.description = "Description is required.";
    if (form.description.length < 20) e.description = "Please provide a meaningful description (at least 20 characters).";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) { toast.error("Connect your wallet to submit a proposal."); return; }
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await governanceApi.propose(form.title.trim(), form.description.trim());
      toast.success("Proposal submitted!", {
        description: "Your proposal is now live for community voting.",
      });
      onCreated();
      resetForm();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit proposal.";
      toast.error("Submission failed", { description: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm({ title: "", description: "" });
    setErrors({});
  };

  const handleClose = () => { resetForm(); onClose(); };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-md glass border-border/60">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Vote className="h-4 w-4 text-violet-400" />
            New Proposal
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Submit a governance proposal for the ChronoRise DAO to vote on.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Title */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="p-title" className="text-xs font-medium">Title *</Label>
              <span className={cn("text-[10px]", form.title.length > 100 ? "text-amber-400" : "text-muted-foreground")}>
                {form.title.length}/120
              </span>
            </div>
            <Input
              id="p-title"
              placeholder="e.g. Increase reward pool for indie games"
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={120}
              className={cn("h-9 text-sm", errors.title && "border-red-700/60")}
            />
            {errors.title && <p className="text-[11px] text-red-400">{errors.title}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="p-desc" className="text-xs font-medium">Description *</Label>
              <span className={cn("text-[10px]", form.description.length < 20 && form.description.length > 0 ? "text-amber-400" : "text-muted-foreground")}>
                {form.description.length} chars
              </span>
            </div>
            <textarea
              id="p-desc"
              placeholder="Describe your proposal in detail. What problem does it solve? What are the expected outcomes?"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={5}
              className={cn(
                "w-full resize-none rounded-md border bg-background px-3 py-2 text-sm placeholder:text-muted-foreground",
                "focus:outline-none focus:ring-1 focus:ring-ring transition-colors",
                errors.description ? "border-red-700/60" : "border-input"
              )}
            />
            {errors.description && <p className="text-[11px] text-red-400">{errors.description}</p>}
          </div>

          {/* Info box */}
          <div className="rounded-lg border border-sky-800/40 bg-sky-950/20 px-3 py-2.5 text-[11px] text-sky-300 space-y-1">
            <p className="font-medium">Before submitting</p>
            <ul className="text-sky-400/70 space-y-0.5 list-disc list-inside">
              <li>You must hold CRO governance tokens to propose.</li>
              <li>Voting weight is read directly from the token contract.</li>
              <li>Proposals are final — they cannot be edited after submission.</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" className="flex-1 h-9 text-xs border-border/60" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1 h-9 text-xs gradient-brand border-0">
              {isSubmitting ? "Submitting…" : "Submit Proposal"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
