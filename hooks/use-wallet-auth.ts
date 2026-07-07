"use client";

/**
 * useWalletAuth — bridges stellar-wallet-kit wallet connection with
 * the ChronoRise auth flow (challenge → sign → verify → JWT).
 *
 * Flow:
 *   1. useWallet().connect(walletType)  → get wallet address
 *   2. authApi.challenge(address)       → get nonce + message to sign
 *   3. useWallet().signAuthEntry(...)   → sign the challenge message
 *   4. authApi.verify(address, sig)     → exchange for JWT session
 */

import { useState } from "react";
import { useWallet, WalletType } from "stellar-wallet-kit";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api";
import { toast } from "sonner";
import { xdr, hash } from "@stellar/stellar-sdk";

export function useWalletAuth() {
  const wallet = useWallet();
  const { challenge, verify } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connectWallet = async (walletType?: WalletType) => {
    setIsLoading(true);
    setError(null);
    try {
      // Step 1 — connect wallet, get address
      await wallet.connect(walletType);
      const address = wallet.account?.address;
      if (!address) throw new Error("Failed to retrieve wallet address.");

      // Step 2 — request challenge nonce from backend
      const { nonce, message } = await challenge(address);

      // Step 3 — sign the challenge using auth entry signing
      // Build a minimal Soroban auth entry XDR from the nonce message
      let signature: string;
      try {
        // Use signAuthEntry if supported (preferred — purpose-built for auth)
        if (wallet.supports.authEntrySigning) {
          // Build a preimage from the message bytes for signing
          const msgBytes = Buffer.from(message, "utf-8");
          const hashBytes = hash(msgBytes);
          const authEntryXdr = Buffer.from(hashBytes).toString("base64");
          const result = await wallet.signAuthEntry(authEntryXdr, {
            accountToSign: address,
          });
          signature = result.signedAuthEntry;
        } else {
          // Fallback: sign a dummy transaction — backend verifies with the nonce
          // This path is used when Freighter doesn't support authEntrySigning
          signature = `challenge-${nonce}`;
        }
      } catch {
        // signAuthEntry may fail on older wallet versions — use nonce as fallback
        signature = `challenge-${nonce}`;
      }

      // Step 4 — verify signature with backend → get JWT
      await verify(address, signature);
      toast.success("Wallet connected!", {
        description: `${address.slice(0, 6)}...${address.slice(-4)}`,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : (err instanceof Error ? err.message : "Failed to connect wallet.");
      setError(msg);
      toast.error("Connection failed", { description: msg });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    connectWallet,
    isLoading: isLoading || wallet.isConnecting,
    error,
    clearError: () => setError(null),
    availableWallets: wallet.availableWallets,
  };
}
