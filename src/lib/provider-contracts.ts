import type {
  ContentCategory,
  ContentLanguage,
  ContentOpportunity,
} from "@/lib/content-opportunities";

export type MetricValue = number | null;

export type SourceRecord = {
  provider: string;
  platform: string;
  sourceUrl: string;
  authorHandle?: string | null;
  publishedAt?: string | null;
  capturedAt: string;
  text?: string | null;
  metrics: {
    views: MetricValue;
    comments: MetricValue;
    likes: MetricValue;
    shares: MetricValue;
    followers: MetricValue;
  };
  metricAvailability: Record<
    string,
    "available" | "unavailable" | "not-provided"
  >;
  rights: "reference-only" | "authorized" | "unknown";
};

export type SearchRequest = {
  query: string;
  since?: string;
  limit: number;
  cursor?: string;
};
export type SearchPage = {
  records: SourceRecord[];
  nextCursor?: string;
  warnings: string[];
};

export interface DiscoveryProvider {
  readonly key: string;
  health(): Promise<{ configured: boolean; detail: string }>;
  search(request: SearchRequest): Promise<SearchPage>;
  fetchItem(url: string): Promise<SourceRecord | null>;
}

export type PublishRequest = {
  accountId: string;
  assetId: string;
  caption: string;
  scheduledAt?: string;
  approvalId: string;
  idempotencyKey: string;
};

export interface SocialPublisher {
  readonly key: string;
  health(): Promise<{ configured: boolean; detail: string }>;
  publish(
    request: PublishRequest,
  ): Promise<{ platformPostId: string; publishedAt: string }>;
}

// Treat an absent counter as null. Never convert null to zero when scoring an opportunity.
export function nullableMetric(value: unknown): MetricValue {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export type AnalyticsPlatform =
  | "youtube"
  | "tiktok"
  | "instagram"
  | "twitch"
  | "reddit"
  | "x";

export type ChannelStatsSnapshot = {
  platform: AnalyticsPlatform;
  accountHandle: string;
  capturedAt: string;
  followers: MetricValue;
  recentViews: MetricValue;
  recentComments: MetricValue;
  recentLikes: MetricValue;
  recentShares: MetricValue;
};

export interface AnalyticsProvider {
  readonly key: string;
  readonly platform: AnalyticsPlatform;
  health(): Promise<{ configured: boolean; detail: string }>;
  fetchChannelStats(accountHandle: string): Promise<ChannelStatsSnapshot | null>;
}

export type AIBotGenerationRequest = {
  dateKey: string;
  category: ContentCategory;
  language: ContentLanguage;
  count: number;
  observations: SourceRecord[];
};

export interface AIBotProvider {
  readonly key: string;
  health(): Promise<{ configured: boolean; detail: string }>;
  generateOpportunities(request: AIBotGenerationRequest): Promise<ContentOpportunity[]>;
}
