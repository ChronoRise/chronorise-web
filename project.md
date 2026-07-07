ChronoRise
Privacy-first gaming rewards infrastructure powered by Stellar and Zero-Knowledge Proofs.

Vision
ChronoRise is an open-source gaming reward protocol built on Stellar. Players prove they completed achievements, reached milestones, or earned rewards — without ever revealing gameplay history, scores, match logs, or personal game data.

Instead of uploading gameplay or trusting centralised servers, games generate cryptographic proofs that verify achievements. Players submit only the proof to claim their reward.

This enables:

🔒 Private achievements
🛡️ Anti-cheat reward verification
🌐 Cross-game reputation
🔗 Cross-chain compatible identities
💸 On-chain reward distribution through Stellar
🏆 Verifiable tournaments

Organisation Structure
ChronoRise/
├── chronorise-contracts/   ← Smart contracts (Rust/Soroban)
├── chronorise-backend/     ← Rust/Axum API + ZK services  (this repo)
└── chronorise-web/         ← Next.js dashboard + developer portal

Repository 1 — chronorise-contracts
Language: Rust · Soroban
Purpose: Every smart contract deployed onto Stellar.

Directory Layout
chronorise-contracts/
├── contracts/
│   ├── reward_pool/
│   ├── achievement_registry/
│   ├── zk_verifier/
│   ├── player_registry/
│   ├── badge_nft/
│   ├── treasury/
│   ├── tournament_rewards/
│   ├── governance/
│   ├── claim_orchestrator/   ← end-to-end claim wiring
│   └── shared/               ← common types, error codes, helpers
├── tests/
├── scripts/
├── deploy/
└── docs/

Contracts
Contract              Responsibility
reward_pool           Deposit, lock, and release rewards.
                      claim_achievement_reward(recipient, achievement_id, amount) is
                      admin-only — only the claim_orchestrator (set as admin) may call it.
                      Per-player per-achievement AchievementClaim flag prevents double-claiming.
achievement_registry  Registers achievement definitions on-chain via
                      register_achievement(name, description) → achievement_id.
                      The name/description pair is all that goes on-chain; reward amount,
                      circuit ID, and badge type are backend concerns stored in Postgres.
                      Awarder roles control who can award achievements.
zk_verifier           Core verification. Receives a Groth16 proof (struct Proof { a, b, c })
                      + public_inputs via verify(user, circuit_id, proof, public_inputs).
                      Nullifier = SHA-256(a ++ b ++ c) stored permanently for replay
                      protection. Never stores gameplay data.
player_registry       Player profiles — wallet, username, reputation, claimed rewards,
                      badges, game IDs. Mutation methods used by the orchestrator:
                      add_claimed_reward, add_badge, add_reputation (all admin-only).
badge_nft             Soulbound (non-transferable) achievement NFT badges.
                      mint(caller, recipient, badge_type_id) → token_id.
                      Caller must be admin or a registered minter; the orchestrator is
                      granted minter rights after deployment.
treasury              Holds XLM, USDC, and custom tokens.
                      disburse(token_addr, recipient, amount) is admin-only.
                      Spender role exists but disbursement currently requires admin auth.
tournament_rewards    Full tournament lifecycle:
                        create_tournament(reward_token, entry_fee, payout_bps) → id
                        enter(player, tournament_id)
                        top_up(from, tournament_id, amount)
                        start(tournament_id)          ← admin, Open → InProgress
                        finalise(tournament_id, ranked_winners) ← admin, InProgress → Finalised
                        cancel(tournament_id)          ← admin
                        claim_reward(winner, tournament_id)
                        refund(player, tournament_id)
                      No `name` field on-chain — store metadata in Postgres.
                      payout_bps is a Vec<u32> that must sum ≤ 10 000.
governance            DAO — propose(proposer, title, description) → proposal_id.
                      vote(voter, proposal_id, support): weight read directly from the
                      governance token contract — caller cannot self-report weight.
                      finalise(proposal_id): callable by anyone once voting period ends.
                      mark_executed(proposal_id): admin-only.
                      cancel(proposal_id): admin-only.
                      Quorum + approval_bps thresholds configured at initialisation.
claim_orchestrator    Wires all contracts into a single atomic claim:
                        claim(player, circuit_id, proof, public_inputs,
                              achievement_id, reward_amount, badge_type_id)
                      Steps (all-or-nothing):
                        [1] zk_verifier.verify(player, circuit_id, proof, public_inputs)
                        [2] reward_pool.claim_achievement_reward(player, achievement_id, reward_amount)
                        [3] badge_nft.mint(orchestrator_address, player, badge_type_id) → token_id
                        [4] player_registry.add_claimed_reward(player, achievement_id)
                            player_registry.add_badge(player, token_id)
                            player_registry.add_reputation(player, reputation_per_claim)
                      Emits claim_ok event: (player, achievement_id, token_id, reward_amount).
shared                Error codes (ERR_*), bps_of(amount, bps) math,
                      validate_payout_bps helper, event helpers, validation utilities.
                      MAX_BPS = 10_000. MAX_PAYOUT_SLOTS = 20.

Repository 2 — chronorise-backend
Language: Rust · Framework: Axum
Database: Postgres · Cache: Redis · Storage: S3/R2 · Queue: NATS

Directory Layout
chronorise-backend/
├── src/
│   ├── api/            ← REST, GraphQL, WebSocket
│   ├── auth/           ← Wallet login, Passkeys, OAuth, JWT
│   ├── zk/             ← Proof generation, witness generation, circuit execution
│   ├── stellar/        ← SDK, transactions, event subscriptions, contract indexing
│   ├── rewards/        ← Eligibility, cooldowns, anti-spam, fraud detection
│   ├── achievements/   ← Achievement engine (event → witness → proof → claim)
│   ├── tournaments/    ← Leaderboards, prize pools, rank verification
│   ├── games/
│   ├── players/
│   ├── analytics/
│   ├── notifications/  ← Email, Discord, Telegram, Push, Wallet
│   ├── workers/        ← Background jobs: distribution, proof gen, leaderboards
│   ├── config/
│   ├── db/
│   └── utils/
├── migrations/
├── tests/
├── Docker/
└── docs/

Key Modules
ZK Module — generates and verifies proofs using RISC Zero, SP1, Halo2, or Noir.
Pre-validation is done in this module before any Soroban transaction is submitted.
Circuit management: upload circuit WASM / proving key, register in zk_verifier on-chain
via register_circuit(label, vk_bytes) → circuit_id.

Achievement Engine

Game Event → Generate Witness → Generate Proof → Store Proof → Player Claims

When a player claims, the backend builds a Soroban transaction calling:
  claim_orchestrator.claim(
    player,
    circuit_id,      ← registered circuit for this achievement
    proof,           ← ZkProof { a: Bytes, b: Bytes, c: Bytes }
    public_inputs,   ← Vec<Bytes>
    achievement_id,  ← u32 registered in achievement_registry
    reward_amount,   ← i128 — backend reads from Postgres / reward_pool
    badge_type_id,   ← u32 registered in badge_nft
  )

Achievement definitions: on-chain, only name + description are stored
(achievement_registry.register_achievement). All other fields — reward amount,
circuit_id, badge_type_id, difficulty — live in Postgres and are joined at claim time.

Stellar Module — creates, signs, and submits transactions; reads contracts; indexes
events via Stellar RPC.

Rewards Engine — handles eligibility checks, cooldown windows, anti-spam, duplicate
prevention, and fraud detection. Fast-path Postgres/Redis checks happen before any
Soroban call; the contracts enforce independent on-chain guards regardless.

Repository 3 — chronorise-web
Framework: Next.js · Language: TypeScript
UI: Tailwind + Shadcn UI + Wallet Kit

Directory Layout
chronorise-web/
├── app/
├── components/
├── hooks/
├── lib/
├── providers/
├── styles/
├── public/
├── sdk/
└── types/

Pages
Page              What it shows
Dashboard         Total rewards, claimable rewards, badges, games played, privacy score
Rewards           Pending / claimed rewards, history, reward pools, proof status
Achievements      Hidden & unlocked achievements, NFT badges, progress, private stats
Tournaments       Active tournaments, prize pools, prize structure, registration, claims
DAO               Proposals, voting, treasury overview
Developer Portal  Game registration, achievement creation, circuit upload, API keys, webhooks, SDK downloads

Architecture
Full Claim Flow
Player
  │
  ▼
Game Client  (computes witness locally)
  │
  ▼
ChronoRise SDK  (generates ZK proof)
  │
  ▼
Rust Backend  (validates, forwards)
  │
  ▼
claim_orchestrator.claim(
    player, circuit_id,
    proof {a,b,c}, public_inputs,
    achievement_id, reward_amount, badge_type_id
  )
  │
  ├─ [1] zk_verifier.verify(player, circuit_id, proof, public_inputs)
  │        → nullifier = SHA-256(a ++ b ++ c) — checked for replay
  │
  ├─ [2] reward_pool.claim_achievement_reward(player, achievement_id, reward_amount)
  │        → AchievementClaim(player, achievement_id) flag set — second replay guard
  │
  ├─ [3] badge_nft.mint(orchestrator_addr, player, badge_type_id) → token_id
  │        → soulbound badge permanently bound to player
  │
  └─ [4] player_registry.add_claimed_reward(player, achievement_id)
          player_registry.add_badge(player, token_id)
          player_registry.add_reputation(player, reputation_per_claim)
  │
  ▼
Player Wallet  (XLM / USDC / token + NFT badge)
Emits: claim_ok(player, achievement_id, token_id, reward_amount)

Stellar Components
Stellar Feature          Usage
Soroban Smart Contracts  Achievement verification, reward claims, treasury, governance
Stellar Wallets          Player identity and authentication
XLM                      Native reward payouts and fees
USDC on Stellar          Stablecoin rewards for tournaments and campaigns
Stellar Assets           In-game tokens, seasonal currencies, sponsor assets
Stellar Events           Contract event indexing for achievements and rewards
Stellar RPC              Contract reads, transaction submission, indexing
Stellar SEP Standards    Wallet interoperability and future ecosystem integrations
Soroban Authorization    Secure auth for reward claims and admin actions

Zero-Knowledge Layer
Supported frameworks: RISC Zero · SP1 · Noir · Halo2

A proof can assert: "I completed level 20"
without revealing: level map, enemy positions, gameplay video, player stats, or
cheat-detection logic.

Proof structure (matches zk_verifier.Proof on-chain):
  struct ZkProof { a: Bytes, b: Bytes, c: Bytes }
  — a: G1 point A (uncompressed, 64 bytes)
  — b: G2 point B (uncompressed, 128 bytes)
  — c: G1 point C (uncompressed, 64 bytes)

Nullifier = SHA-256(a ++ b ++ c). Stored as Bytes (32 bytes) in the
zk_verifier persistent storage under DataKey::Nullifier(nullifier).

NOTE: verify_proof_internal() is currently a structural stub — it accepts any
non-empty proof. A real Groth16 pairing check requires BLS12-381 host functions
pending in the Soroban host. The backend performs pre-verification using a native
ZK library before submitting.

Replay Protection
Two independent layers — both must pass for a claim to succeed:

Layer              Contract            Mechanism
ZK nullifier       zk_verifier         SHA-256(a ++ b ++ c) stored permanently under
                                       DataKey::Nullifier(nullifier)
Achievement flag   reward_pool         DataKey::AchievementClaim(player, achievement_id)
                                       set on first successful claim

Privacy Features
Hidden gameplay data, scores, inventory, and player statistics
Anonymous reward verification
Replay-resistant proofs via one-time nullifiers (two independent layers)
Optional selective disclosure for tournaments and audits

SDKs
SDK              Target
ChronoRise SDK   Core integration library
Unity SDK        Unity game engine
Godot SDK        Godot game engine
Unreal SDK       Unreal Engine
JavaScript SDK   Web games
Rust SDK         Native / server-side
Mobile SDK       iOS / Android

Developers integrate a few SDK calls to generate proofs, submit achievements, and
receive reward status updates — no cryptography knowledge required.

Example Achievement Flow
1. A player defeats a raid boss in a supported game.
2. The game computes the achievement witness locally — nothing leaves the device.
3. The SDK generates a ZK proof (struct ZkProof { a, b, c }) that the achievement
   conditions were met.
4. The proof, public inputs, circuit_id, achievement_id, reward_amount, and
   badge_type_id are sent to the ChronoRise backend.
5. The backend pre-validates the proof structure and runs the ZK library check.
6. The backend builds a Soroban transaction calling
   claim_orchestrator.claim(...) with all parameters.
7. The orchestrator calls zk_verifier.verify() — proof verified, nullifier marked used.
8. reward_pool.claim_achievement_reward() releases XLM, USDC, or a custom Stellar
   asset; the AchievementClaim flag is set.
9. badge_nft.mint() mints a soulbound badge (token_id returned).
10. player_registry records the achievement, badge token, and reputation delta.

Roadmap
Phase 1 — Core Infrastructure (current)
 ChronoRise organisation and repositories
 Soroban smart contracts (8 contracts + orchestrator + shared)
 Rust backend services
 Web dashboard
 Stellar wallet integration
 ZK proof verification with nullifier replay protection
 XLM reward distribution

Phase 2 — Game Ecosystem
 Unity, Unreal, Godot, and JavaScript SDKs
 Tournament engine
 Private leaderboards
 USDC reward campaigns
 Sponsor-funded reward pools (top_up on tournament_rewards)

Phase 3 — Advanced Privacy
 Cross-game reputation with ZK proofs
 Selective disclosure for esports events
 Private seasonal progression
 Cross-title achievement aggregation
 Verifiable anti-cheat attestations

Phase 4 — Decentralised Governance
 Community DAO (live on-chain)
 Community-funded reward pools
 Third-party game onboarding
 Public marketplace for reusable achievement circuits

ChronoRise combines Soroban smart contracts, Rust backend services, zero-knowledge
proofs, and Stellar's fast low-cost payments to deliver private, verifiable, and
scalable reward distribution for modern games.
