export type IntegrationKey =
  | "youtube"
  | "tiktok"
  | "twitch"
  | "reddit"
  | "x"
  | "instagram"
  | "meta"
  | "agentReach"
  | "gemini"
  | "aiBot"
  | "firestore"
  | "flow";

// Provider registry is the seam for real adapters. Demo records are never presented as live API results.
export const providers = [
  {
    key: "youtube",
    name: "YouTube Data API",
    kind: "discovery",
    env: ["YOUTUBE_DATA_API_KEY"],
    mode: "official-api",
    note: "Search, channel/video statistics and public counters within quota.",
  },
  {
    key: "tiktok",
    name: "TikTok API",
    kind: "analytics",
    env: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_ACCESS_TOKEN"],
    mode: "official-api",
    note: "Account video metrics, views, likes, comments and shares via official OAuth scopes.",
  },
  {
    key: "twitch",
    name: "Twitch Helix",
    kind: "discovery",
    env: ["TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET"],
    mode: "official-api",
    note: "Clip discovery and metadata where the API grants access.",
  },
  {
    key: "reddit",
    name: "Reddit",
    kind: "discovery",
    env: ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"],
    mode: "official-api",
    note: "Subreddit search and post discussions; respect API policy and rate limits.",
  },
  {
    key: "x",
    name: "X",
    kind: "discovery",
    env: ["X_BEARER_TOKEN"],
    mode: "official-api",
    note: "Availability and search scope depend on current API access tier.",
  },
  {
    key: "agentReach",
    name: "Agent Reach bridge",
    kind: "discovery",
    env: ["AGENT_REACH_BASE_URL", "AGENT_REACH_API_KEY"],
    mode: "read-only-bridge",
    note: "Optional research adapter for supported sources; not a complete trend feed.",
  },
  {
    key: "instagram",
    name: "Instagram Graph API",
    kind: "publishing",
    env: ["INSTAGRAM_ACCESS_TOKEN"],
    mode: "official-api",
    note: "Publishing requires an eligible professional account and Meta permissions.",
  },
  {
    key: "meta",
    name: "Meta app",
    kind: "publishing",
    env: ["META_APP_ID", "META_APP_SECRET"],
    mode: "official-api",
    note: "OAuth and review configuration for connected Instagram accounts.",
  },
  {
    key: "gemini",
    name: "Gemini",
    kind: "creative",
    env: ["GEMINI_API_KEY"],
    mode: "server-model",
    note: "Optional analysis and creative generation; invoke only for shortlisted items.",
  },
  {
    key: "aiBot",
    name: "AI Bot",
    kind: "creative",
    env: ["AI_BOT_ENDPOINT", "AI_BOT_API_KEY"],
    mode: "server-model",
    note: "Server-side bot endpoint for opportunity synthesis, hooks, captions and storyboard prompts.",
  },
  {
    key: "firestore",
    name: "Cloud Firestore",
    kind: "persistence",
    env: ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"],
    mode: "official-api",
    note: "Server-side persistence for daily opportunities, snapshots, user settings and analytics.",
  },
  {
    key: "flow",
    name: "Google Flow",
    kind: "creative",
    env: [],
    mode: "manual-handoff",
    note: "Storyboard and prompt handoff; no unsupported automatic Flow API is assumed.",
  },
] as const;

