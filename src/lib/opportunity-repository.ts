import type { UserSettings } from "@/lib/app-types";
import { opportunitiesStorageKey, type ContentOpportunity } from "@/lib/content-opportunities";
import { normalizeFlowAccounts } from "@/lib/flow-accounts";

const SETTINGS_STORAGE_KEY = "content-maxxer:profile";

/** Persistence boundary: replace this local adapter with Firestore without changing the UI. */
export interface ContentOpportunityRepository {
  loadDaily(dateKey: string): Promise<ContentOpportunity[] | null>;
  saveDaily(dateKey: string, items: ContentOpportunity[]): Promise<void>;
}

export class LocalDemoOpportunityRepository implements ContentOpportunityRepository {
  async loadDaily(dateKey: string): Promise<ContentOpportunity[] | null> {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(opportunitiesStorageKey(dateKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as ContentOpportunity[];
      return Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed.every((item) => item && item.dateKey === dateKey && Array.isArray(item.promptStages))
        ? parsed
        : null;
    } catch {
      return null;
    }
  }

  async saveDaily(dateKey: string, items: ContentOpportunity[]): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(opportunitiesStorageKey(dateKey), JSON.stringify(items));
    } catch {
      /* Storage is optional for demo mode. */
    }
  }
}

/** Persistence boundary for profile and Flow account associations; swappable for Firestore. */
export interface UserSettingsRepository {
  loadSettings(): Promise<UserSettings | null>;
  saveSettings(settings: UserSettings): Promise<void>;
}

export class LocalUserSettingsRepository implements UserSettingsRepository {
  async loadSettings(): Promise<UserSettings | null> {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        displayName: parsed.displayName?.trim() || "",
        flowAccounts: normalizeFlowAccounts(parsed.flowAccounts),
      };
    } catch {
      return null;
    }
  }

  async saveSettings(settings: UserSettings): Promise<void> {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({
          displayName: settings.displayName.trim(),
          flowAccounts: normalizeFlowAccounts(settings.flowAccounts),
        }),
      );
    } catch {
      /* Profile remains editable for this session. */
    }
  }
}

export const opportunityRepository: ContentOpportunityRepository = new LocalDemoOpportunityRepository();
export const userSettingsRepository: UserSettingsRepository = new LocalUserSettingsRepository();
