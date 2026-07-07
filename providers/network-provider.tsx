"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
} from "react";
import { NetworkType } from "stellar-wallet-kit";

interface NetworkContextValue {
  network: NetworkType;
  isMainnet: boolean;
  toggle: () => void;
  setNetwork: (n: NetworkType) => void;
  label: string;
  horizonUrl: string;
  explorerBase: string;
}

const NetworkContext = createContext<NetworkContextValue | null>(null);

const INITIAL: NetworkType =
  (process.env.NEXT_PUBLIC_STELLAR_NETWORK as NetworkType | undefined) ??
  NetworkType.TESTNET;

export function NetworkProvider({ children }: { children: React.ReactNode }) {
  const [network, setNetworkState] = useState<NetworkType>(INITIAL);

  const setNetwork = useCallback((n: NetworkType) => setNetworkState(n), []);

  const toggle = useCallback(() =>
    setNetworkState((prev) =>
      prev === NetworkType.TESTNET ? NetworkType.PUBLIC : NetworkType.TESTNET
    ), []);

  const isMainnet = network === NetworkType.PUBLIC;

  const label        = isMainnet ? "Mainnet" : "Testnet";
  const horizonUrl   = isMainnet
    ? "https://horizon.stellar.org"
    : "https://horizon-testnet.stellar.org";
  const explorerBase = isMainnet
    ? "https://stellar.expert/explorer/public"
    : "https://stellar.expert/explorer/testnet";

  return (
    <NetworkContext.Provider
      value={{ network, isMainnet, toggle, setNetwork, label, horizonUrl, explorerBase }}
    >
      {children}
    </NetworkContext.Provider>
  );
}

export function useNetwork() {
  const ctx = useContext(NetworkContext);
  if (!ctx) throw new Error("useNetwork must be used inside <NetworkProvider>");
  return ctx;
}
