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
};

export const firestorePaths = {
  userDoc: (uid: string) => `users/${uid}`,
  socialAccounts: (uid: string) => `users/${uid}/socialAccounts`,
  socialAccountDoc: (uid: string, accountId: string) => `users/${uid}/socialAccounts/${accountId}`,
  flowAccounts: (uid: string) => `users/${uid}/flowAccounts`,
  dailyOpportunities: (uid: string, dateKey: string) => `users/${uid}/dailyOpportunities/${dateKey}/items`,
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

/** Normalizes a Firestore document id for the active creator profile. */
export function normalizeUserId(raw?: string): string {
  const cleaned = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "owner-primary";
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

export const defaultUserSettings: UserSettings = {
  userId: "owner-primary",
  displayName: "Gabriel Cerrejón",
  workspaceName: "BotViral Studio",
  email: "",
  flowAccounts: defaultFlowAccounts,
  socialAccounts: defaultSocialAccounts,
  updatedAt: "",
};

/** Formats user settings into exact Cloud Firestore collection documents ready for sync. */
export function buildFirestoreAccountPayload(settings: UserSettings) {
  const uid = normalizeUserId(settings.userId);
  const flowAccounts = normalizeFlowAccounts(settings.flowAccounts);
  const socialAccounts = normalizeSocialAccounts(settings.socialAccounts);

  return {
    paths: {
      user: firestorePaths.userDoc(uid),
      socialAccounts: firestorePaths.socialAccounts(uid),
      flowAccounts: firestorePaths.flowAccounts(uid),
      dailyOpportunities: firestorePaths.dailyOpportunities(uid, "YYYY-MM-DD"),
      analyticsSnapshots: firestorePaths.analyticsSnapshots(uid),
    },
    documents: {
      [firestorePaths.userDoc(uid)]: {
        userId: uid,
        displayName: settings.displayName.trim() || defaultUserSettings.displayName,
        workspaceName: settings.workspaceName.trim() || defaultUserSettings.workspaceName,
        email: settings.email.trim().toLowerCase(),
        updatedAt: settings.updatedAt || new Date().toISOString(),
      },
      [firestorePaths.socialAccounts(uid)]: socialAccounts.map((account) => ({
        id: account.id,
        section: account.section,
        platform: account.platform,
        label: account.label,
        handle: account.handle,
        channelId: account.channelId,
      })),
      [firestorePaths.flowAccounts(uid)]: flowAccounts.map((flow, index) => ({
        id: flow.id ?? `flow-${index + 1}`,
        slot: flow.slot ?? index,
        name: flow.name,
        email: flow.email,
        assignedSection: flow.assignedSection ?? "Personal",
      })),
    },
  };
}
