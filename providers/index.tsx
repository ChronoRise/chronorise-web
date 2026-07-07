"use client";

import { AuthProvider } from "./auth-provider";
import { WalletProvider, NetworkType } from "stellar-wallet-kit";
import { Toaster } from "sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WalletProvider config={{ network: NetworkType.TESTNET }}>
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
    </WalletProvider>
  );
}
