/**
 * ChronoRise API client — wired to real backend routes.
 *
 * Routes verified against:
 *   crates/api/src/api/routes/{auth,players,achievements,tournaments,governance,games}.rs
 */
import type {
  Achievement,
  AchievementClaim,
  AuthChallengeResponse,
  AuthRefreshResponse,
  AuthVerifyResponse,
  ClaimRequest,
  ClaimResponse,
  CreateTournamentRequest,
  Game,
  PlayerProfile,
  Proposal,
  Tournament,
  TournamentEntry,
} from "@/types";

// ─── Token store (in-memory, refreshed silently) ──────────────────────────────

let _accessToken: string | null = null;
let _refreshToken: string | null = null;

export function setTokens(access: string, refresh: string) {
  _accessToken = access;
  _refreshToken = refresh;
}

export function clearTokens() {
  _accessToken = null;
  _refreshToken = null;
}

export function getAccessToken() { return _accessToken; }
export function getRefreshToken() { return _refreshToken; }

// ─── Base fetch ───────────────────────────────────────────────────────────────

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (_accessToken) headers["Authorization"] = `Bearer ${_accessToken}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body?.error ?? res.statusText, body?.code);
  }
  return res.json() as Promise<T>;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
// POST /auth/challenge  →  { nonce, message }
// POST /auth/verify     →  { access_token, refresh_token, player_id, expires_in }
// POST /auth/refresh    →  { access_token, expires_in }
// POST /auth/logout     →  { ok: true }

export const authApi = {
  challenge: (wallet_address: string) =>
    request<AuthChallengeResponse>("/auth/challenge", {
      method: "POST",
      body: JSON.stringify({ wallet_address }),
    }),

  verify: (wallet_address: string, signature: string) =>
    request<AuthVerifyResponse>("/auth/verify", {
      method: "POST",
      body: JSON.stringify({ wallet_address, signature }),
    }),

  refresh: (refresh_token: string) =>
    request<AuthRefreshResponse>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token }),
    }),

  logout: (refresh_token: string) =>
    request<{ ok: boolean }>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token }),
    }),
};

// ─── Players ──────────────────────────────────────────────────────────────────
// GET /players/me
// PUT /players/me
// GET /players/:id
// GET /players/leaderboard?limit=&offset=

export const playerApi = {
  me: () => request<PlayerProfile>("/players/me"),

  update: (body: {
    username?: string;
    display_name?: string;
    avatar_url?: string;
    bio?: string;
  }) =>
    request<PlayerProfile>("/players/me", {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  byId: (id: string) => request<PlayerProfile>(`/players/${id}`),

  leaderboard: (limit = 20, offset = 0) =>
    request<PlayerProfile[]>(`/players/leaderboard?limit=${limit}&offset=${offset}`),
};

// ─── Achievements ─────────────────────────────────────────────────────────────
// POST /achievements
// GET  /achievements/game/:game_id
// GET  /achievements/:id
// POST /achievements/claim
// GET  /achievements/claims/me

export const achievementsApi = {
  listByGame: (game_id: string) =>
    request<Achievement[]>(`/achievements/game/${game_id}`),

  get: (id: string) => request<Achievement>(`/achievements/${id}`),

  create: (body: {
    game_id: string;
    name: string;
    description?: string;
    difficulty: string;
    reward_amount: number;
    reward_token: string;
    circuit_id: number;
    badge_type_id: number;
  }) =>
    request<Achievement>("/achievements", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  claim: (body: ClaimRequest) =>
    request<ClaimResponse>("/achievements/claim", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  myClaims: () => request<AchievementClaim[]>("/achievements/claims/me"),
};

// ─── Tournaments ──────────────────────────────────────────────────────────────
// GET  /tournaments                   → Tournament[]
// POST /tournaments                   → Tournament
// GET  /tournaments/:id               → Tournament
// POST /tournaments/:id/enter         → TournamentEntry
// PUT  /tournaments/:id/start         → { status }
// PUT  /tournaments/:id/finalise      → { status }
// PUT  /tournaments/:id/cancel        → { status }

export const tournamentsApi = {
  list: () => request<Tournament[]>("/tournaments"),

  get: (id: string) => request<Tournament>(`/tournaments/${id}`),

  create: (body: CreateTournamentRequest) =>
    request<Tournament>("/tournaments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  enter: (id: string) =>
    request<TournamentEntry>(`/tournaments/${id}/enter`, { method: "POST" }),

  start: (id: string) =>
    request<{ status: string }>(`/tournaments/${id}/start`, { method: "PUT" }),

  finalise: (id: string, ranked_winners: string[]) =>
    request<{ status: string }>(`/tournaments/${id}/finalise`, {
      method: "PUT",
      body: JSON.stringify({ ranked_winners }),
    }),

  cancel: (id: string) =>
    request<{ status: string }>(`/tournaments/${id}/cancel`, { method: "PUT" }),
};

// ─── Governance ───────────────────────────────────────────────────────────────
// GET  /governance/proposals
// GET  /governance/proposals/:id
// POST /governance/proposals
// POST /governance/proposals/:id/vote

export const governanceApi = {
  proposals: (status?: string) =>
    request<Proposal[]>(
      `/governance/proposals${status ? `?status=${status}` : ""}`
    ),

  get: (id: string) => request<Proposal>(`/governance/proposals/${id}`),

  propose: (title: string, description: string) =>
    request<Proposal>("/governance/proposals", {
      method: "POST",
      body: JSON.stringify({ title, description }),
    }),

  vote: (proposal_id: string, support: boolean) =>
    request<unknown>(`/governance/proposals/${proposal_id}/vote`, {
      method: "POST",
      body: JSON.stringify({ support }),
    }),
};

// ─── Games ────────────────────────────────────────────────────────────────────
// POST /games/register             → { game: Game, api_key: string }  (auth required)
// GET  /games                      → Game[]  (auth required — returns owner's games only)
// GET  /games/:id                  → Game    (auth required — owner only)
// PUT  /games/:id                  → Game    (auth required — owner only)
// POST /games/:id/api-key/rotate   → { api_key: string }  (auth required)

export const gamesApi = {
  /** Returns only the authenticated user's own games. Requires a valid JWT. */
  list: () => request<Game[]>("/games"),
  get: (id: string) => request<Game>(`/games/${id}`),

  register: (body: {
    name: string;
    description?: string;
    website_url?: string;
    webhook_url?: string;
  }) =>
    request<{ game: Game; api_key: string }>("/games/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  rotateKey: (game_id: string) =>
    request<{ api_key: string }>(`/games/${game_id}/api-key/rotate`, {
      method: "POST",
    }),
};
