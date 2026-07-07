# ChronoRise — Application Flow

> Detailed flow documentation for `chronorise-backend` and `chronorise-web`.  
> For smart contract internals see [`project.md`](./project.md).

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Authentication Flow](#authentication-flow)
3. [Game Registration Flow](#game-registration-flow)
4. [Achievement Claim Flow](#achievement-claim-flow)
5. [Tournament Flow](#tournament-flow)
6. [Governance Flow](#governance-flow)
7. [Reward Distribution Flow](#reward-distribution-flow)
8. [Notification Flow](#notification-flow)
9. [Backend Module Responsibilities](#backend-module-responsibilities)
10. [Web App Page Flows](#web-app-page-flows)
11. [API Overview](#api-overview)
12. [Background Workers](#background-workers)
13. [Data Storage Strategy](#data-storage-strategy)

---

## System Overview

```
┌──────────────────────────────────────────────────────────┐
│                     chronorise-web                        │
│         Next.js  ·  TypeScript  ·  Wallet Kit             │
└───────────────────────┬──────────────────────────────────┘
                        │  REST / GraphQL / WebSocket
┌───────────────────────▼──────────────────────────────────┐
│                   chronorise-backend                       │
│         Rust  ·  Axum  ·  Postgres  ·  Redis  ·  NATS    │
│                                                           │
│  ┌────────┐  ┌──────┐  ┌─────────┐  ┌─────────────────┐ │
│  │  auth  │  │  zk  │  │ stellar │  │ rewards/achieve │ │
│  └────────┘  └──────┘  └─────────┘  └─────────────────┘ │
└───────────────────────┬──────────────────────────────────┘
                        │  Stellar RPC / Soroban
┌───────────────────────▼──────────────────────────────────┐
│               chronorise-contracts                         │
│   claim_orchestrator · zk_verifier · reward_pool          │
│   badge_nft · player_registry · treasury · governance     │
└──────────────────────────────────────────────────────────┘
```

---

## Authentication Flow

Players authenticate with their Stellar wallet. No username or password required.

```
Player opens chronorise-web
        │
        ▼
Connect Wallet  (Freighter / Albedo / WalletConnect via Wallet Kit)
        │
        ▼
Backend: POST /auth/challenge
  └─ Generate a random nonce tied to the wallet address
  └─ Store nonce in Redis with 5-min TTL
        │
        ▼
Frontend: Sign nonce with wallet private key
        │
        ▼
Backend: POST /auth/verify
  └─ Verify signature against wallet public key
  └─ Confirm nonce exists and is unexpired
  └─ Issue JWT (short-lived) + refresh token (long-lived)
  └─ Create player session in Redis
        │
        ▼
Frontend: Store JWT in memory, refresh token in HttpOnly cookie
        │
        ▼
All subsequent API calls include Authorization: Bearer <jwt>
```

**Supported auth methods:**

| Method | Flow |
|---|---|
| Stellar Wallet | Sign challenge nonce (primary) |
| Passkeys | WebAuthn credential linked to wallet address |
| OAuth | Google / Discord → link to wallet address |

**Session lifecycle:**
- JWT expires after 15 minutes
- Refresh token renews the JWT silently via `/auth/refresh`
- Logout invalidates the refresh token in Redis

---

## Game Registration Flow

Developers register their game through the Developer Portal before any achievements can be created.

```
Developer opens Developer Portal
        │
        ▼
POST /games/register
  └─ Submit: game name, description, website, webhook URL
  └─ Backend validates inputs
  └─ Backend creates game record in Postgres
  └─ Backend generates API key (stored as bcrypt hash)
  └─ Returns: game_id, api_key (shown once)
        │
        ▼
Developer configures webhook endpoint in their game server
        │
        ▼
POST /games/{game_id}/achievements
  └─ Submit: achievement name, description, difficulty, reward amount,
             circuit_id (references a circuit registered in zk_verifier),
             badge_type_id (references a type registered in badge_nft)
  └─ Backend stores all fields in Postgres (achievement definition)
  └─ Backend calls achievement_registry.register_achievement(name, description)
       on-chain → returns achievement_id
       NOTE: only name + description go on-chain; reward_amount, circuit_id,
             badge_type_id, and difficulty are Postgres-only fields joined at
             claim time.
  └─ Returns: achievement_id
        │
        ▼
Developer downloads SDK + embeds game_id and achievement definitions
```

---

## Achievement Claim Flow

The core flow. Entirely private — no gameplay data leaves the player's device.

```
 GAME CLIENT                 BACKEND                    SOROBAN
      │                         │                          │
      │  Player triggers         │                          │
      │  achievement condition   │                          │
      │                         │                          │
      ▼                         │                          │
 [1] Compute witness locally     │                          │
     (inside the game)          │                          │
      │                         │                          │
      ▼                         │                          │
 [2] SDK: generate ZK proof      │                          │
     ZkProof { a, b, c }        │                          │
     from witness + circuit      │                          │
      │                         │                          │
      ▼                         │                          │
 [3] POST /achievements/claim ──►│                          │
     { proof: {a,b,c},          │                          │
       public_inputs,           │                          │
       achievement_id,          │                          │
       player_address }         │                          │
                                 │                          │
                                [4] Validate request        │
                                    Check JWT               │
                                    Check achievement exists │
                                    Check not already claimed│
                                    (Postgres fast-path)    │
                                    Look up circuit_id,     │
                                    reward_amount,          │
                                    badge_type_id from      │
                                    Postgres                │
                                         │                  │
                                        [5] Pre-verify proof│
                                            (backend ZK lib)│
                                         │                  │
                                        [6] Build Soroban tx│
                                            claim_orchestrator
                                            .claim(         │
                                              player,       │
                                              circuit_id,   │
                                              proof{a,b,c}, │
                                              public_inputs,│
                                              achievement_id,│
                                              reward_amount,│
                                              badge_type_id │
                                            )            ──►│
                                                            │
                                                     [7] zk_verifier.verify(
                                                           player, circuit_id,
                                                           proof, public_inputs)
                                                         nullifier = SHA-256(a++b++c)
                                                         replay check + store nullifier
                                                            │
                                                     [8] reward_pool
                                                         .claim_achievement_reward(
                                                           player, achievement_id,
                                                           reward_amount)
                                                         AchievementClaim flag set
                                                         token transferred to player
                                                            │
                                                     [9] badge_nft.mint(
                                                           orchestrator_addr,
                                                           player,
                                                           badge_type_id)
                                                         → token_id
                                                         soulbound badge minted
                                                            │
                                                    [10] player_registry
                                                         .add_claimed_reward(player, achievement_id)
                                                         .add_badge(player, token_id)
                                                         .add_reputation(player, rep_delta)
                                                            │
                                         ◄──────────────────│
                                        [11] Index tx events │
                                             Update Postgres  │
                                             Invalidate Redis │
                                         │                  │
              ◄──────────────────────────│                  │
 [12] Return claim result               │                  │
      { reward_amount, badge_id,        │                  │
        tx_hash, reputation_delta }     │                  │
      │                                 │                  │
      ▼                                 │                  │
 Update UI (badges, rewards)            │                  │
 Send notification ◄────────────────────│                  │
```

### Fraud & Anti-Spam Guards (Backend Layer)

Before touching the chain, the backend enforces:

| Guard | Mechanism |
|---|---|
| JWT auth | Request must carry a valid JWT |
| Achievement exists | Postgres lookup |
| Already claimed (fast-path) | Redis / Postgres check before any Soroban call |
| Rate limiting | Per-player per-achievement cooldown window in Redis |
| Proof pre-validation | Backend ZK library validates proof structure before submitting |
| Anti-spam | IP + wallet rate limiting via Redis sliding window |

Even if all backend guards are bypassed, the contracts enforce independent checks:
- `zk_verifier`: nullifier (SHA-256 of proof bytes a++b++c) stored permanently
- `reward_pool`: `AchievementClaim(player, achievement_id)` flag — separate from the nullifier

Both contract-level guards are independent. Bypassing one does not bypass the other.

