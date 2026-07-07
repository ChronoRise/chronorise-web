import { Bell } from "lucide-react";
import { WalletConnectButton } from "@/components/wallet/wallet-connect-button";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  title: string;
  description?: string;
}

export function Header({ title, description }: HeaderProps) {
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
        {/* Network indicator */}
        <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-border/60 bg-secondary/50 px-3 py-1 text-[10px] text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Stellar Testnet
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
