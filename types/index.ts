// ─── Auth ─────────────────────────────────────────────────────────────────────
// POST /auth/challenge → { nonce, message }
export interface AuthChallengeResponse {
  nonce: string;
  message: string;
}

// POST /auth/verify → { access_token, refresh_token, player_id, expires_in }
export interface AuthVerifyResponse {
  access_token: string;
  refresh_token: string;
  player_id: string; // UUID
  expires_in: number; // seconds
}

// POST /auth/refresh → { access_token, expires_in }
export interface AuthRefreshResponse {
  access_token: string;
  expires_in: number;
}

// Frontend session object (constructed from verify response)
export interface AuthSession {
  wallet_address: string;
  player_id: string;
  access_token: string;
  refresh_token: string;
  expires_at: number; // unix ms
}

// ─── Player ───────────────────────────────────────────────────────────────────
// GET /players/me → PlayerProfile
export interface PlayerProfile {
  id: string; // UUID
  wallet: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  reputation: number;
  badge_count: number;
  created_at: string; // ISO
}

// ─── Achievement ──────────────────────────────────────────────────────────────
// GET /achievements/:id, GET /achievements/game/:game_id → Achievement[]
export interface Achievement {
  id: string; // UUID
  game_id: string; // UUID
  on_chain_id: number;
  name: string;
  description: string | null;
  difficulty: "common" | "rare" | "epic" | "legendary";
  reward_amount: number; // stroops / base units
  reward_token: string;
  circuit_id: number;
  badge_type_id: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// POST /achievements/claim body
export interface ClaimRequest {
  achievement_id: string; // UUID
  proof: { a: string; b: string; c: string };
  public_inputs: string[];
}

// POST /achievements/claim → ClaimResponse
export interface ClaimResponse {
  tx_hash: string;
  reward_amount: number;
  badge_token_id: number | null;
  reputation_delta: number;
  nullifier_hex: string;
}

// GET /achievements/claims/me → AchievementClaim[]
export interface AchievementClaim {
  id: string;
  player_id: string;
  achievement_id: string;
  tx_hash: string;
  nullifier_hex: string;
  reward_amount: number;
  badge_token_id: number | null;
  claimed_at: string;
}

// ─── Tournament ───────────────────────────────────────────────────────────────
// GET /tournaments, GET /tournaments/:id → Tournament
export type TournamentStatus = "open" | "in_progress" | "finalised" | "cancelled";

export interface Tournament {
  id: string; // UUID
  creator_id: string;
  on_chain_id: number | null;
  name: string;
  description: string | null;
  reward_token: string;
  entry_fee: number;
  payout_bps: number[]; // JSON array stored as serde_json::Value
  status: TournamentStatus;
  prize_pool: number;
  participant_count: number;
  max_participants: number | null;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

// POST /tournaments/:id/enter → TournamentEntry
export interface TournamentEntry {
  id: string;
  tournament_id: string;
  player_id: string;
  entered_at: string;
  rank: number | null;
  reward_claimed: boolean;
}

// POST /tournaments body
export interface CreateTournamentRequest {
  name: string;
  description?: string;
  reward_token: string;
  entry_fee: number;
  payout_bps: number[];
  max_participants?: number;
  starts_at?: string;
  ends_at?: string;
}

// ─── Governance ───────────────────────────────────────────────────────────────
export type ProposalStatus = "active" | "passed" | "rejected" | "executed" | "cancelled";

export interface Proposal {
  id: string;
  proposer_id: string;
  title: string;
  description: string;
  status: ProposalStatus;
  votes_for: number;
  votes_against: number;
  quorum_bps: number;
  approval_bps: number;
  /** ISO timestamp or null if the voting window has not been set yet. */
  voting_ends_at: string | null;
  created_at: string;
  executed_at: string | null;
}

// ─── Game / Developer ─────────────────────────────────────────────────────────
export interface Game {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  website_url: string | null;
  webhook_url: string | null;
  api_key_preview: string;
  achievement_count?: number;
  player_count?: number;
  created_at: string;
}

// ─── API error ────────────────────────────────────────────────────────────────
export interface ApiErrorBody {
  error: string;
  code?: string;
}

// ─── UI helpers ───────────────────────────────────────────────────────────────
export type Rarity = "common" | "rare" | "epic" | "legendary";
