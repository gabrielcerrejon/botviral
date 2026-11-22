import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import type { UserSettings } from "@/lib/app-types";
import { createDailyOpportunities, opportunitiesStorageKey, type ContentOpportunity } from "@/lib/content-opportunities";
import { firebaseAuth, firestoreDb } from "@/lib/firebase-client";
import {
  buildFirestoreAccountPayload,
  createInitialUserSettings,
  LOCAL_GUEST_UID,
  normalizeSocialAccounts,
  normalizeUserId,
  type SocialAccountConfig,
} from "@/lib/firebase-schema";
import { normalizeFlowAccounts } from "@/lib/flow-accounts";

function settingsStorageKey(userId: string): string {
  return `content-maxxer:profile:${normalizeUserId(userId)}`;
}

function userOpportunitiesStorageKey(userId: string, dateKey: string): string {
  return `${opportunitiesStorageKey(dateKey)}:${normalizeUserId(userId)}`;
}

function canUseFirestoreFor(userId: string): boolean {
  return Boolean(
    firestoreDb &&
      firebaseAuth?.currentUser &&
      firebaseAuth.currentUser.uid === userId &&
      userId !== LOCAL_GUEST_UID,
  );
}

function describeFirestoreError(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    return String((error as { code?: unknown }).code || "firestore-error");
  }
  if (error instanceof Error) return error.message;
  return "firestore-unavailable";
}

export type SettingsLoadResult = {
  settings: UserSettings;
  syncedWithFirestore: boolean;
  firestoreError?: string;
};

export type SettingsSaveResult = {
  syncedWithFirestore: boolean;
  firestoreError?: string;
};

export interface ContentOpportunityRepository {
  loadDaily(dateKey: string, userId?: string): Promise<ContentOpportunity[] | null>;
  saveDaily(dateKey: string, items: ContentOpportunity[], userId?: string): Promise<void>;
  saveOpportunityItem(userId: string, item: ContentOpportunity): Promise<void>;
}

export class HybridOpportunityRepository implements ContentOpportunityRepository {
  private loadLocal(dateKey: string, userId: string): ContentOpportunity[] | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(userOpportunitiesStorageKey(userId, dateKey));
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

  private saveLocal(dateKey: string, items: ContentOpportunity[], userId: string): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(userOpportunitiesStorageKey(userId, dateKey), JSON.stringify(items));
    } catch {
      /* Storage is optional. */
    }
  }

  async loadDaily(dateKey: string, userId = LOCAL_GUEST_UID): Promise<ContentOpportunity[] | null> {
    const uid = normalizeUserId(userId);
    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const ref = doc(firestoreDb, "users", uid, "dailyOpportunities", dateKey);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as { items?: ContentOpportunity[] };
          if (Array.isArray(data.items) && data.items.length > 0) {
            this.saveLocal(dateKey, data.items, uid);
            return data.items;
          }
        }
        const initial = this.loadLocal(dateKey, uid) ?? createDailyOpportunities(dateKey);
        await setDoc(ref, {
          userId: uid,
          dateKey,
          items: initial,
          updatedAt: new Date().toISOString(),
        });
        this.saveLocal(dateKey, initial, uid);
        return initial;
      } catch {
        /* Fallback to UID-scoped local cache if Firestore DB/rules are not ready yet. */
      }
    }
    return this.loadLocal(dateKey, uid);
  }

  async saveDaily(dateKey: string, items: ContentOpportunity[], userId = LOCAL_GUEST_UID): Promise<void> {
    const uid = normalizeUserId(userId);
    this.saveLocal(dateKey, items, uid);
    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const ref = doc(firestoreDb, "users", uid, "dailyOpportunities", dateKey);
        await setDoc(ref, {
          userId: uid,
          dateKey,
          items,
          updatedAt: new Date().toISOString(),
        });
      } catch {
        /* Local cache remains intact. */
      }
    }
  }

  async saveOpportunityItem(userId: string, item: ContentOpportunity): Promise<void> {
    const uid = normalizeUserId(userId);
    if (!canUseFirestoreFor(uid) || !firestoreDb) return;
    try {
      const ref = doc(firestoreDb, "users", uid, "opportunities", item.id);
      await setDoc(ref, {
        ...item,
        userId: uid,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      /* Parent dailyOpportunities write still preserves state locally. */
    }
  }
}

export interface UserSettingsRepository {
  loadSettings(
    userId?: string,
    authSeed?: { displayName?: string | null; email?: string | null },
  ): Promise<SettingsLoadResult>;
  saveSettings(userId: string, settings: UserSettings): Promise<SettingsSaveResult>;
}

export class HybridUserSettingsRepository implements UserSettingsRepository {
  private loadLocal(
    userId: string,
    authSeed?: { displayName?: string | null; email?: string | null },
  ): UserSettings | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(settingsStorageKey(userId));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<UserSettings>;
      return {
        userId,
        displayName: parsed.displayName?.trim() || authSeed?.displayName?.trim() || "Creador",
        workspaceName: parsed.workspaceName?.trim() || "BotViral Studio",
        email: parsed.email?.trim().toLowerCase() || authSeed?.email?.trim().toLowerCase() || "",
        flowAccounts: normalizeFlowAccounts(parsed.flowAccounts),
        socialAccounts: normalizeSocialAccounts(parsed.socialAccounts),
        createdAt: parsed.createdAt || new Date().toISOString(),
        updatedAt: parsed.updatedAt || "",
      };
    } catch {
      return null;
    }
  }

  private saveLocal(userId: string, settings: UserSettings): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        settingsStorageKey(userId),
        JSON.stringify({
          userId,
          displayName: settings.displayName.trim(),
          workspaceName: settings.workspaceName.trim(),
          email: settings.email.trim().toLowerCase(),
          flowAccounts: normalizeFlowAccounts(settings.flowAccounts),
          socialAccounts: normalizeSocialAccounts(settings.socialAccounts),
          createdAt: settings.createdAt || new Date().toISOString(),
          updatedAt: settings.updatedAt || new Date().toISOString(),
        }),
      );
    } catch {
      /* Profile remains editable in session memory. */
    }
  }

  private async commitUserTree(userId: string, settings: UserSettings): Promise<void> {
    if (!firestoreDb) return;
    const db = firestoreDb;
    const now = new Date().toISOString();
    const createdAt = settings.createdAt || now;
    const normalizedSettings: UserSettings = {
      ...settings,
      userId,
      flowAccounts: normalizeFlowAccounts(settings.flowAccounts),
      socialAccounts: normalizeSocialAccounts(settings.socialAccounts),
      createdAt,
      updatedAt: now,
    };

    const payload = buildFirestoreAccountPayload(normalizedSettings);
    const batch = writeBatch(db);
    batch.set(doc(db, "users", userId), payload.userDocument);

    for (const social of payload.socialAccountDocuments) {
      batch.set(doc(db, "users", userId, "socialAccounts", social.id), social);
    }
    for (const flow of payload.flowAccountDocuments) {
      batch.set(doc(db, "users", userId, "flowAccounts", flow.id), flow);
    }
    await batch.commit();
  }

  async loadSettings(
    userId = LOCAL_GUEST_UID,
    authSeed?: { displayName?: string | null; email?: string | null },
  ): Promise<SettingsLoadResult> {
    const uid = normalizeUserId(userId);
    const localExisting = this.loadLocal(uid, authSeed);

    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const userRef = doc(firestoreDb, "users", uid);
        const [userSnap, socialSnap, flowSnap] = await Promise.all([
          getDoc(userRef),
          getDocs(collection(firestoreDb, "users", uid, "socialAccounts")),
          getDocs(collection(firestoreDb, "users", uid, "flowAccounts")),
        ]);

        if (!userSnap.exists()) {
          const initial = localExisting ?? createInitialUserSettings({
            uid,
            displayName: authSeed?.displayName,
            email: authSeed?.email,
          });
          await this.commitUserTree(uid, initial);
          this.saveLocal(uid, initial);
          return { settings: initial, syncedWithFirestore: true };
        }

        const userData = userSnap.data() as Partial<UserSettings>;
        const socialDocs = socialSnap.docs.map((d) => d.data() as Partial<SocialAccountConfig>);
        const flowDocs = flowSnap.docs
          .map((d) => d.data() as { slot?: number; name?: string; email?: string; assignedSection?: UserSettings["flowAccounts"][number]["assignedSection"] })
          .sort((a, b) => (a.slot ?? 0) - (b.slot ?? 0));

        const merged: UserSettings = {
          userId: uid,
          displayName: userData.displayName?.trim() || authSeed?.displayName?.trim() || "Creador",
          workspaceName: userData.workspaceName?.trim() || "BotViral Studio",
          email: userData.email?.trim().toLowerCase() || authSeed?.email?.trim().toLowerCase() || "",
          flowAccounts: normalizeFlowAccounts(flowDocs.length ? flowDocs : localExisting?.flowAccounts),
          socialAccounts: normalizeSocialAccounts(socialDocs.length ? socialDocs : localExisting?.socialAccounts),
          createdAt: userData.createdAt || new Date().toISOString(),
          updatedAt: userData.updatedAt || "",
        };

        this.saveLocal(uid, merged);
        return { settings: merged, syncedWithFirestore: true };
      } catch (error) {
        const fallback = localExisting ?? createInitialUserSettings({
          uid,
          displayName: authSeed?.displayName,
          email: authSeed?.email,
        });
        return {
          settings: fallback,
          syncedWithFirestore: false,
          firestoreError: describeFirestoreError(error),
        };
      }
    }

    const fallback = localExisting ?? createInitialUserSettings({
      uid,
      displayName: authSeed?.displayName ?? (uid === LOCAL_GUEST_UID ? "Modo Demo" : undefined),
      email: authSeed?.email,
    });
    return { settings: fallback, syncedWithFirestore: false };
  }

  async saveSettings(userId: string, settings: UserSettings): Promise<SettingsSaveResult> {
    const uid = normalizeUserId(userId);
    const normalized: UserSettings = {
      ...settings,
      userId: uid,
      flowAccounts: normalizeFlowAccounts(settings.flowAccounts),
      socialAccounts: normalizeSocialAccounts(settings.socialAccounts),
      createdAt: settings.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.saveLocal(uid, normalized);

    if (canUseFirestoreFor(uid)) {
      try {
        await this.commitUserTree(uid, normalized);
        return { syncedWithFirestore: true };
      } catch (error) {
        return {
          syncedWithFirestore: false,
          firestoreError: describeFirestoreError(error),
        };
      }
    }
    return { syncedWithFirestore: false };
  }
}

/** Forces a full synchronization of the authenticated user's profile, Flow/social accounts and daily opportunities to Firestore. */
export async function syncUserWorkspaceToFirestore(
  userId: string,
  settings: UserSettings,
  dateKey: string,
  opportunities: ContentOpportunity[],
): Promise<{ ok: boolean; error?: string }> {
  const uid = normalizeUserId(userId);
  if (!canUseFirestoreFor(uid) || !firestoreDb) {
    return { ok: false, error: "Inicia sesión con Firebase Auth para sincronizar con Firestore." };
  }
  try {
    const settingsRes = await userSettingsRepository.saveSettings(uid, settings);
    if (!settingsRes.syncedWithFirestore) {
      return { ok: false, error: settingsRes.firestoreError ?? "No se pudo guardar el perfil en Firestore." };
    }
    await opportunityRepository.saveDaily(dateKey, opportunities, uid);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: describeFirestoreError(error) };
  }
}

export const opportunityRepository: ContentOpportunityRepository = new HybridOpportunityRepository();
export const userSettingsRepository: UserSettingsRepository = new HybridUserSettingsRepository();
