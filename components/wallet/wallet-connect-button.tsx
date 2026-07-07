"use client";

import { useState } from "react";
import {
  Wallet, LogOut, Copy, Check, ChevronDown, ExternalLink, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import { useNetwork } from "@/providers/network-provider";
import { useWallet, WalletType, WalletModal } from "stellar-wallet-kit";
import { useWalletAuth } from "@/hooks/use-wallet-auth";
import { cn, shortenAddress } from "@/lib/utils";
import { toast } from "sonner";

export function WalletConnectButton() {
  const { session, isConnected, disconnect } = useAuth();
  const { explorerBase, label: networkLabel, isMainnet } = useNetwork();
  const wallet = useWallet();
  const { connectWallet, isLoading } = useWalletAuth();
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);

  const handleConnect = () => {
    // If only one wallet is available, connect directly; otherwise show modal
    const available = wallet.availableWallets.filter((w) => w.installed);
    if (available.length === 1) {
      connectWallet(available[0].id);
    } else {
      setWalletModalOpen(true);
    }
  };

  const handleSelectWallet = async (walletType: WalletType) => {
    setWalletModalOpen(false);
    await connectWallet(walletType);
  };

  const handleCopy = () => {
    if (!session) return;
    navigator.clipboard.writeText(session.wallet_address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDisconnect = async () => {
    setOpen(false);
    await wallet.disconnect().catch(() => {});
    await disconnect();
    toast.info("Wallet disconnected.");
  };

  if (!isConnected) {
    return (
      <>
        <Button
          onClick={handleConnect}
          disabled={isLoading}
          size="sm"
          className={cn(
            "relative h-8 gap-2 text-xs font-semibold overflow-hidden",
            "gradient-brand border-0 text-white glow-sm",
            "hover:glow-md transition-all duration-300"
          )}
        >
          <span className="absolute inset-0 animate-shimmer opacity-50" />
          <Wallet className="h-3.5 w-3.5 relative z-10" />
          <span className="relative z-10">{isLoading ? "Connecting…" : "Connect Wallet"}</span>
        </Button>

        <WalletModal
          isOpen={walletModalOpen}
          onClose={() => setWalletModalOpen(false)}
          wallets={wallet.availableWallets}
          onSelectWallet={handleSelectWallet}
          appName="ChronoRise"
          theme={{ mode: "dark", backgroundColor: "hsl(220,18%,8%)", textColor: "hsl(210,20%,96%)" }}
        />
      </>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-8 items-center gap-2 rounded-lg border border-border/60 bg-secondary/60 px-3 text-xs font-medium",
          "hover:border-violet-500/40 hover:bg-secondary transition-all duration-200",
          "backdrop-blur-sm"
        )}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="font-mono">{shortenAddress(session!.wallet_address, 5)}</span>
        <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-10 z-20 w-60 rounded-xl glass border border-border/60 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3 border-b border-border/60 bg-secondary/30">
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest mb-1">Connected</p>
              <p className="font-mono text-xs text-foreground">{shortenAddress(session!.wallet_address, 8)}</p>
              {/* Wallet balance if available */}
              {wallet.account?.balances && wallet.account.balances.length > 0 && (
                <p className="text-[10px] text-emerald-400 mt-1">
                  {wallet.account.balances.find(b => b.asset_type === "native")?.balance ?? "0"} XLM
                </p>
              )}
            </div>

            {/* Network indicator */}
            <div className="px-4 py-1.5 border-b border-border/40 flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Zap className="h-2.5 w-2.5 text-violet-400" />
              Stellar {networkLabel}
              <span className={cn(
                "h-1.5 w-1.5 rounded-full animate-pulse ml-auto",
                isMainnet ? "bg-amber-400" : "bg-emerald-400"
              )} />
            </div>

            {/* Actions */}
            <div className="p-1">
              <button
                onClick={handleCopy}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary/70 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-muted-foreground" />}
                {copied ? "Copied!" : "Copy address"}
              </button>

              <a
                href={`${explorerBase}/account/${session!.wallet_address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-secondary/70 transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                View on Explorer
              </a>

              <button
                onClick={handleDisconnect}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-950/30 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                Disconnect
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
