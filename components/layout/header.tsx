"use client";

import { useState } from "react";
import { Bell, ChevronDown, Globe } from "lucide-react";
import { WalletConnectButton } from "@/components/wallet/wallet-connect-button";
import { Button } from "@/components/ui/button";
import { useNetwork } from "@/providers/network-provider";
import { NetworkType } from "stellar-wallet-kit";
import { useAuth } from "@/providers/auth-provider";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface HeaderProps {
  title: string;
  description?: string;
}

const NETWORKS = [
  {
    id: NetworkType.TESTNET,
    label: "Testnet",
    dot: "bg-emerald-400",
    badge: "text-emerald-400",
    border: "border-emerald-700/40",
    bg: "bg-emerald-950/40",
  },
  {
    id: NetworkType.PUBLIC,
    label: "Mainnet",
    dot: "bg-amber-400",
    badge: "text-amber-400",
    border: "border-amber-700/40",
    bg: "bg-amber-950/40",
  },
] as const;

export function Header({ title, description }: HeaderProps) {
  const { network, setNetwork, label, isMainnet } = useNetwork();
  const { isConnected, disconnect } = useAuth();
  const [dropOpen, setDropOpen] = useState(false);

  const current = NETWORKS.find((n) => n.id === network) ?? NETWORKS[0];

  const handleSwitch = async (next: NetworkType) => {
    if (next === network) { setDropOpen(false); return; }

    // If user is connected, warn them the session will be cleared
    if (isConnected) {
      await disconnect();
      toast.info("Wallet disconnected — reconnect on the new network.");
    }

    setNetwork(next);
    setDropOpen(false);
    const nextLabel = next === NetworkType.PUBLIC ? "Mainnet" : "Testnet";
    toast.success(`Switched to ${nextLabel}`, {
      description: next === NetworkType.PUBLIC
        ? "⚠ You are now on Mainnet. Real funds are at risk."
        : "You are on Testnet — safe to experiment.",
      duration: next === NetworkType.PUBLIC ? 6000 : 3000,
    });
  };

  return (
    <header className="relative flex h-14 items-center justify-between px-6 glass border-b border-border/40 z-10">
      {/* Left glow accent */}
      <div className="absolute left-0 inset-y-3 w-px bg-gradient-to-b from-transparent via-violet-500/40 to-transparent" />

      <div className="flex flex-col justify-center">
        <h1 className="text-sm font-semibold tracking-tight">{title}</h1>
        {description && (
          <p className="text-[11px] text-muted-foreground">{description}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Network toggle */}
        <div className="relative hidden sm:block">
          <button
            onClick={() => setDropOpen((o) => !o)}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium transition-all duration-200",
              "hover:brightness-110 active:scale-95",
              current.border,
              current.bg,
              current.badge
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full animate-pulse", current.dot)} />
            Stellar {label}
            <ChevronDown className={cn("h-2.5 w-2.5 transition-transform", dropOpen && "rotate-180")} />
          </button>

          {dropOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setDropOpen(false)} />
              <div className="absolute right-0 top-8 z-20 w-52 rounded-xl glass border border-border/60 shadow-2xl overflow-hidden">
                <div className="px-3 py-2 border-b border-border/40">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest flex items-center gap-1.5">
                    <Globe className="h-2.5 w-2.5" /> Select Network
                  </p>
                </div>
                <div className="p-1">
                  {NETWORKS.map((n) => {
                    const active = n.id === network;
                    return (
                      <button
                        key={n.id}
                        onClick={() => handleSwitch(n.id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors",
                          active
                            ? cn("font-semibold", n.bg, n.badge)
                            : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                        )}
                      >
                        <span className={cn("h-2 w-2 rounded-full shrink-0", n.dot, active && "animate-pulse")} />
                        <span>Stellar {n.label}</span>
                        {active && (
                          <span className="ml-auto text-[9px] font-bold uppercase tracking-wider opacity-60">
                            active
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {isMainnet && (
                  <div className="border-t border-amber-800/30 bg-amber-950/20 px-3 py-2">
                    <p className="text-[10px] text-amber-400/80 leading-relaxed">
                      ⚠ Mainnet uses real funds. Double-check every transaction.
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <Button variant="ghost" size="icon" className="relative h-8 w-8">
          <Bell className="h-3.5 w-3.5" />
          <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-violet-400 animate-pulse" />
        </Button>

        <WalletConnectButton />
      </div>
    </header>
  );
}
