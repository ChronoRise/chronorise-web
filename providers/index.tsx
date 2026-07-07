"use client";

import { AuthProvider } from "./auth-provider";
import { NetworkProvider, useNetwork } from "./network-provider";
import { WalletProvider } from "stellar-wallet-kit";
import { Toaster } from "sonner";

/** Inner wrapper so WalletProvider can read the live network from context */
function WalletProviderBridge({ children }: { children: React.ReactNode }) {
  const { network } = useNetwork();
  return (
    <WalletProvider config={{ network }}>
      {children}
    </WalletProvider>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NetworkProvider>
      <WalletProviderBridge>
        <AuthProvider>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "hsl(220 18% 9%)",
                border: "1px solid hsl(220 16% 16% / 0.8)",
                color: "hsl(210 20% 96%)",
                borderRadius: "0.75rem",
                fontSize: "13px",
              },
              classNames: {
                success: "!border-emerald-700/40",
                error: "!border-red-700/40",
                warning: "!border-amber-700/40",
                info: "!border-sky-700/40",
              },
            }}
            richColors
          />
        </AuthProvider>
      </WalletProviderBridge>
    </NetworkProvider>
  );
}
