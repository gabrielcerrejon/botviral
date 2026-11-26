import type { UserSettings } from "@/lib/app-types";
import type { ContentCategory } from "@/lib/content-opportunities";
import { defaultFlowAccounts, normalizeFlowAccounts } from "@/lib/flow-accounts";

export type SocialPlatform = "youtube" | "tiktok" | "instagram";

export type SocialAccountConfig = {
  id: string;
  section: ContentCategory;
  platform: SocialPlatform;
  label: string;
  handle: string;
  channelId: string;
};

export type AnalyticsTimePoint = {
  date: string;
  label: string;
  youtube: number | null;
  tiktok: number | null;
  instagram: number | null;
};

export type AnalyticsSnapshotDoc = {
  id?: string;
  userId?: string;
  date: string;
  platform: SocialPlatform;
  accountId: string;
  accountLabel: string;
  section: ContentCategory;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  followers: number | null;
  source: "api" | "pending";
  updatedAt?: string;
};

export const LOCAL_GUEST_UID = "local-guest";

/** Canonical per-user Cloud Firestore paths scoped strictly under users/{uid}. */
export const firestorePaths = {
  userDoc: (uid: string) => `users/${uid}`,
  socialAccounts: (uid: string) => `users/${uid}/socialAccounts`,
  socialAccountDoc: (uid: string, accountId: string) => `users/${uid}/socialAccounts/${accountId}`,
  flowAccounts: (uid: string) => `users/${uid}/flowAccounts`,
  flowAccountDoc: (uid: string, slotId: string) => `users/${uid}/flowAccounts/${slotId}`,
  dailyOpportunitiesCollection: (uid: string) => `users/${uid}/dailyOpportunities`,
  dailyOpportunities: (uid: string, dateKey: string) => `users/${uid}/dailyOpportunities/${dateKey}`,
  dailyOpportunityItems: (uid: string, dateKey: string) =>
    `users/${uid}/dailyOpportunities/${dateKey}/items`,
  dailyOpportunityItemDoc: (uid: string, dateKey: string, itemId: string) =>
    `users/${uid}/dailyOpportunities/${dateKey}/items/${itemId}`,
  dailyOpportunityObservations: (uid: string, dateKey: string) =>
    `users/${uid}/dailyOpportunities/${dateKey}/observations`,
  dailyOpportunityObservationDoc: (uid: string, dateKey: string, observationId: string) =>
    `users/${uid}/dailyOpportunities/${dateKey}/observations/${observationId}`,
  opportunities: (uid: string) => `users/${uid}/opportunities`,
  opportunityDoc: (uid: string, opportunityId: string) => `users/${uid}/opportunities/${opportunityId}`,
  promptLinks: (uid: string) => `users/${uid}/promptLinks`,
  promptLinkDoc: (uid: string, linkId: string) => `users/${uid}/promptLinks/${linkId}`,
  analyticsSnapshots: (uid: string) => `users/${uid}/analyticsSnapshots`,
};

const platformLabel: Record<SocialPlatform, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
};

const sections: ContentCategory[] = ["Personal", "Ciencia", "Videojuegos"];
const platforms: SocialPlatform[] = ["youtube", "tiktok", "instagram"];

export const defaultSocialAccounts: SocialAccountConfig[] = sections.flatMap((section) =>
  platforms.map((platform) => ({
    id: `${section.toLowerCase()}-${platform}`,
    section,
    platform,
    label: `${section} · ${platformLabel[platform]}`,
    handle: "",
    channelId: "",
  })),
);

/** Normalizes a user document ID (preserves exact Firebase Auth UID casing). */
export function normalizeUserId(raw?: string): string {
  const trimmed = (raw ?? "").trim().replace(/[/?#[\]]+/g, "-");
  return trimmed || LOCAL_GUEST_UID;
}

/** Merges saved social account records over the canonical 9-channel Firestore structure. */
export function normalizeSocialAccounts(input?: Partial<SocialAccountConfig>[]): SocialAccountConfig[] {
  const byId = new Map<string, Partial<SocialAccountConfig>>();
  for (const entry of input ?? []) {
    if (entry?.id) byId.set(entry.id, entry);
  }

  const canonical = defaultSocialAccounts.map((base) => {
    const saved = byId.get(base.id);
    return {
      ...base,
      label: saved?.label?.trim() || base.label,
      handle: saved?.handle?.trim() || "",
      channelId: saved?.channelId?.trim() || "",
    };
  });

  const canonicalIds = new Set(canonical.map((item) => item.id));
  const extra = (input ?? [])
    .filter((item): item is SocialAccountConfig => Boolean(item?.id && !canonicalIds.has(item.id) && item.section && item.platform))
    .map((item) => ({
      id: item.id.trim(),
      section: item.section,
      platform: item.platform,
      label: item.label?.trim() || `${item.section} · ${platformLabel[item.platform]}`,
      handle: item.handle?.trim() || "",
      channelId: item.channelId?.trim() || "",
    }));

  return [...canonical, ...extra];
}

/** Creates an isolated, per-user default profile seeded from Firebase Auth or demo fallback. */
export function createInitialUserSettings(seed?: {
  uid?: string;
  displayName?: string | null;
  email?: string | null;
  workspaceName?: string | null;
}): UserSettings {
  const uid = normalizeUserId(seed?.uid);
  const email = (seed?.email ?? "").trim().toLowerCase();
  const fallbackName = email ? email.split("@")[0] : "Creador";
  const displayName = (seed?.displayName ?? "").trim() || fallbackName;
  const now = new Date().toISOString();

  return {
    userId: uid,
    displayName,
    workspaceName: (seed?.workspaceName ?? "").trim() || "BotViral Studio",
    email,
    flowAccounts: normalizeFlowAccounts(defaultFlowAccounts),
    socialAccounts: normalizeSocialAccounts(defaultSocialAccounts),
    createdAt: now,
    updatedAt: now,
  };
}

export const defaultUserSettings: UserSettings = createInitialUserSettings({
  uid: LOCAL_GUEST_UID,
  displayName: "Modo Demo",
  workspaceName: "BotViral Studio",
});

/** Formats user settings into exact Cloud Firestore collection documents ready for sync. */
export function buildFirestoreAccountPayload(settings: UserSettings) {
  const uid = normalizeUserId(settings.userId);
  const flowAccounts = normalizeFlowAccounts(settings.flowAccounts);
  const socialAccounts = normalizeSocialAccounts(settings.socialAccounts);
  const now = new Date().toISOString();
  const createdAt = settings.createdAt || now;
  const updatedAt = settings.updatedAt || now;

  const userDocument = {
    userId: uid,
    displayName: settings.displayName.trim() || "Creador",
    workspaceName: settings.workspaceName.trim() || "BotViral Studio",
    email: settings.email.trim().toLowerCase(),
    createdAt,
    updatedAt,
  };

  const socialAccountDocuments = socialAccounts.map((account) => ({
    id: account.id,
    userId: uid,
    section: account.section,
    platform: account.platform,
    label: account.label,
    handle: account.handle,
    channelId: account.channelId,
    updatedAt,
  }));

  const flowAccountDocuments = flowAccounts.map((flow, index) => ({
    id: flow.id ?? `flow-${index + 1}`,
    userId: uid,
    slot: flow.slot ?? index,
    name: flow.name,
    email: flow.email,
    assignedSection: flow.assignedSection ?? ("Personal" as ContentCategory),
    updatedAt,
  }));

  return {
    paths: {
      user: firestorePaths.userDoc(uid),
      socialAccounts: firestorePaths.socialAccounts(uid),
      flowAccounts: firestorePaths.flowAccounts(uid),
      dailyOpportunities: firestorePaths.dailyOpportunities(uid, "YYYY-MM-DD"),
      dailyOpportunityItems: firestorePaths.dailyOpportunityItems(uid, "YYYY-MM-DD"),
      dailyOpportunityObservations: firestorePaths.dailyOpportunityObservations(uid, "YYYY-MM-DD"),
      opportunities: firestorePaths.opportunities(uid),
      analyticsSnapshots: firestorePaths.analyticsSnapshots(uid),
    },
    userDocument,
    socialAccountDocuments,
    flowAccountDocuments,
    documents: {
      [firestorePaths.userDoc(uid)]: userDocument,
      [firestorePaths.socialAccounts(uid)]: socialAccountDocuments,
      [firestorePaths.flowAccounts(uid)]: flowAccountDocuments,
    },
  };
}
