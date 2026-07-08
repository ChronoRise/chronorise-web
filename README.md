# ChronoRise Web

> **Next.js player dashboard and developer portal for the ChronoRise protocol.**

[![Next.js](https://img.shields.io/badge/next.js-14-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/typescript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Stellar](https://img.shields.io/badge/stellar-wallet--kit-blueviolet?logo=stellar)](https://github.com/Creit-Tech/Stellar-Wallets-Kit)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

The web application is the primary interface for players to connect wallets, track achievements, claim rewards, enter tournaments, and participate in governance. It also includes the developer portal where game developers register their games, define achievements, and manage API keys.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Running Locally](#running-locally)
- [Configuration](#configuration)
- [Pages](#pages)
- [Architecture](#architecture)
- [Contributing](#contributing)

---

## Overview

```
ChronoRise/
├── chronorise-contracts/   ← Soroban smart contracts
├── chronorise-backend/     ← Rust/Axum API + ZK services
└── chronorise-web/         ← you are here
```

The web app communicates exclusively with `chronorise-backend` — it never calls Stellar RPC directly. Wallet connections use `stellar-wallet-kit` to support Freighter, Albedo, and WalletConnect. Authentication is wallet-signature based; no passwords or email logins.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 3 |
| UI components | Radix UI primitives + `shadcn/ui` patterns |
| Icons | Lucide React |
| Wallet integration | `stellar-wallet-kit` 2 |
| Stellar SDK | `@stellar/stellar-sdk` 16 |
| Toasts | Sonner |
| HTTP client | Fetch (native) via `lib/api.ts` |

---

## Project Structure

```
chronorise-web/
├── app/
│   ├── layout.tsx          ← root layout, providers, fonts
│   ├── page.tsx            ← root redirect
│   ├── globals.css
│   └── (app)/              ← authenticated app routes
│       ├── dashboard/
│       ├── rewards/
│       ├── achievements/
│       ├── tournaments/
│       ├── governance/
│       └── developer/
├── components/
│   ├── ui/                 ← shared primitives (Button, Card, Badge, etc.)
│   ├── layout/             ← Navbar, Sidebar, Shell
│   ├── wallet/             ← WalletConnect, WalletButton
│   ├── shared/             ← LoadingState, ErrorBoundary
│   ├── tournaments/        ← TournamentCard, TournamentEntry
│   ├── governance/         ← ProposalCard, VoteDialog
│   └── dev/                ← GameForm, AchievementForm, ApiKeyPanel
├── hooks/
│   ├── use-wallet-auth.ts  ← wallet connection + JWT auth flow
│   └── use-api.ts          ← typed fetch wrapper with auth headers
├── lib/
│   ├── api.ts              ← all API call functions
│   └── utils.ts            ← cn(), formatting helpers
├── providers/
│   ├── index.tsx           ← composes all providers
│   ├── auth-provider.tsx   ← JWT state, refresh logic
│   └── network-provider.tsx← Stellar network context
├── types/
│   └── index.ts            ← shared TypeScript types
├── .env.local.example
├── next.config.mjs
├── tailwind.config.ts
└── tsconfig.json
```

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 18+ | LTS recommended |
| npm | 9+ | Bundled with Node |

The backend must be running before the web app is useful. See [`chronorise-backend`](https://github.com/ChronoRise/chronorise-backend) for setup.

---

## Running Locally

```sh
git clone https://github.com/ChronoRise/chronorise-web.git
cd chronorise-web

npm install

cp .env.local.example .env.local
# Set NEXT_PUBLIC_API_URL to your backend URL

npm run dev
# http://localhost:3000
```

### Other commands

```sh
npm run build   # production build
npm run start   # serve production build
npm run lint    # ESLint
```

---

## Configuration

`.env.local` supports the following variables:

| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Backend base URL | `http://localhost:8080` |

---

## Pages

All pages under `app/(app)/` require a connected wallet. Unauthenticated visitors are redirected to the connect screen.

### Dashboard

The landing page after wallet connection. Shows a high-level summary:

- Total rewards earned and claimable balance
- Achievement count and soulbound badges
- Games played and active tournament entries
- Privacy score — a measure of how much gameplay data the player has kept off-chain

### Rewards

- Pending and claimable reward entries
- Full claim history with tx hashes
- Reward pool breakdown (XLM, USDC, custom tokens)
- ZK proof status for in-flight claims

### Achievements

- Unlocked achievements with badge previews
- Hidden (locked) achievements showing only that they exist, not their conditions
- On-chain NFT badge gallery
- Per-achievement progress and private stats

### Tournaments

- Active and upcoming tournaments with prize pool details
- Prize structure breakdown (BPS-based splits)
- Registration and entry fee handling
- Claim prize / request refund for completed or cancelled tournaments

### Governance (DAO)

- Active and closed proposals
- On-chain vote casting (weight read from governance token balance)
- Treasury overview — balances across XLM, USDC, and custom tokens
- Proposal creation form

### Developer Portal

For game developers who have registered their game:

- Game registration — name, description, website, webhook URL
- Achievement creation — name, description, circuit ID, badge type, reward amount
- Circuit upload — ZK circuit WASM and proving key
- API key display and rotation
- Webhook management and delivery logs
- SDK download links

---

## Architecture

### Authentication Flow

```
Connect Wallet (Freighter / Albedo / WalletConnect)
        │
        ▼
POST /auth/challenge  ← backend generates nonce, stores in Redis
        │
        ▼
Sign nonce with wallet private key
        │
        ▼
POST /auth/verify  ← backend verifies Ed25519 signature
                   ← issues JWT (15 min) + refresh token (HttpOnly cookie)
        │
        ▼
JWT stored in memory (auth-provider)
Refresh handled silently on 401 via /auth/refresh
```

No passwords. No email. Wallet signature is the only identity.

### API Layer

All backend calls go through `lib/api.ts`, which attaches the `Authorization: Bearer <jwt>` header and handles token refresh on 401. The `use-api.ts` hook exposes typed wrappers for use in components.

### Data Flow

```
Component
  → useApi hook
    → lib/api.ts (attaches JWT)
      → chronorise-backend REST API
        → Postgres / Redis (fast-path)
          → Soroban contracts (on-chain operations)
```

The frontend never constructs Stellar transactions directly. All on-chain operations are triggered by the backend in response to authenticated API calls.

---

## Contributing

1. Fork the repository and create a feature branch.
2. Run `npm run lint` before opening a PR — no linting errors.
3. Follow the commit convention: `type(scope): description`
   Types: `feat`, `fix`, `style`, `docs`, `chore`, `refactor`
4. Open a pull request against `main`.

---

## Licence

MIT — see [LICENSE](LICENSE).

---

> Part of the [ChronoRise](https://github.com/ChronoRise) organisation.
> Contracts: [`chronorise-contracts`](https://github.com/ChronoRise/chronorise-contracts) · Backend: [`chronorise-backend`](https://github.com/ChronoRise/chronorise-backend)
