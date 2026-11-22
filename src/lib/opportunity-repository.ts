import { collection, doc, getDoc, getDocs, setDoc, writeBatch } from "firebase/firestore";
import type { UserSettings } from "@/lib/app-types";
import {
  createDailyOpportunities,
  MADRID_TIMEZONE,
  madridDateKey,
  opportunitiesStorageKey,
  SCIENCE_SERIES_TITLE,
  type ContentOpportunity,
} from "@/lib/content-opportunities";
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
import type { SourceRecord } from "@/lib/provider-contracts";
import {
  buildResearchWindow,
  SCIENCE_RADAR_GENERATOR_VERSION,
  SCIENCE_RADAR_PROMPT_VERSION,
  type DailyRadarDocument,
} from "@/lib/science-radar";

function settingsStorageKey(userId: string): string {
  return `content-maxxer:profile:${normalizeUserId(userId)}`;
}

function userOpportunitiesStorageKey(userId: string, dateKey: string): string {
  return `${opportunitiesStorageKey(dateKey)}:${normalizeUserId(userId)}`;
}

function userDailyDocStorageKey(userId: string, dateKey: string): string {
  return `content-maxxer:daily-doc:${dateKey}:${normalizeUserId(userId)}`;
}

function userDatesIndexStorageKey(userId: string): string {
  return `content-maxxer:dates-index:${normalizeUserId(userId)}`;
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

export function createDefaultDailyRadarDocument(
  dateKey: string,
  userId = LOCAL_GUEST_UID,
  existingItems?: ContentOpportunity[],
): DailyRadarDocument {
  const uid = normalizeUserId(userId);
  const nowIso = new Date().toISOString();
  const items = existingItems && existingItems.length > 0 ? existingItems : createDailyOpportunities(dateKey);
  const scienceEs = items.filter((i) => i.category === "Ciencia" && i.language === "es");
  const scienceEn = items.filter((i) => i.category === "Ciencia" && i.language === "en");
  const isApi = [...scienceEs, ...scienceEn].some((i) => i.source === "api");
  const firstStatus = [...scienceEs, ...scienceEn].find((i) => i.radarStatus)?.radarStatus ?? (isApi ? "parcial" : "demo");
  const window = buildResearchWindow(dateKey, 14);

  return {
    userId: uid,
    dateKey,
    timezone: MADRID_TIMEZONE,
    status: firstStatus,
    languageStatus: {
      es: scienceEs[0]?.radarStatus ?? (isApi ? "parcial" : "demo"),
      en: scienceEn[0]?.radarStatus ?? (isApi ? "parcial" : "demo"),
    },
    startedAt: nowIso,
    completedAt: isApi ? nowIso : null,
    researchWindow: window,
    promptVersion: SCIENCE_RADAR_PROMPT_VERSION,
    generatorVersion: SCIENCE_RADAR_GENERATOR_VERSION,
    coverageByPlatform: {
      youtube: {
        platform: "youtube",
        configured: false,
        usableCoverage: false,
        status: "no_configurada",
        recordsAnalyzed: 0,
        signalsMatched: 0,
        detail: "Ejecuta el radar científico para consultar la cobertura del día.",
        observedAt: nowIso,
      },
      tiktok: {
        platform: "tiktok",
        configured: false,
        usableCoverage: false,
        status: "no_configurada",
        recordsAnalyzed: 0,
        signalsMatched: 0,
        detail: "Conector TikTok pendiente de credenciales de servidor.",
        observedAt: nowIso,
      },
      instagram: {
        platform: "instagram",
        configured: false,
        usableCoverage: false,
        status: "no_configurada",
        recordsAnalyzed: 0,
        signalsMatched: 0,
        detail: "Conector Instagram Reels pendiente de credenciales de servidor.",
        observedAt: nowIso,
      },
    },
    expectedIdeasCount: {
      es: 5,
      en: 5,
      total: 10,
    },
    savedIdeasCount: {
      es: scienceEs.length,
      en: scienceEn.length,
      total: scienceEs.length + scienceEn.length,
    },
    errors: [],
    limitations: isApi
      ? []
      : [
          "Mostrando semillas locales de demostración. Pulsa «Ejecutar radar científico» para cargar el informe verificable del día.",
        ],
    trendObservationsSummary: {
      windowDays: window.days,
      startDate: window.startDate,
      endDate: window.endDate,
      hookFormats: [
        "Desmentido de mito escolar en los primeros 3 segundos",
        "Pregunta conversacional de primera cita con demostración física en mesa",
      ],
      durationPatterns: ["15 s (1 clip)", "30 s (2 clips)", "45 s (3 clips)"],
      pacingNotes: ["Continuidad fotograma a fotograma entre clips de 15 s"],
      visualResources: ["Macrofotografía sobre pizarra oscura sin texto generado en imagen"],
      subtitleStyles: ["Bloques de 4–5 palabras en zona segura con [KEYWORD] resaltada"],
      captionPatterns: [
        `ES: "${SCIENCE_SERIES_TITLE.es}"`,
        `EN: "${SCIENCE_SERIES_TITLE.en}"`,
      ],
      hashtags: {
        es: ["#ciencia", "#curiosidades", "#primeracita"],
        en: ["#science", "#smartthings", "#firstdate"],
      },
      saturatedTopics: ["Mitos sin evidencia primaria"],
    },
    items,
    updatedAt: nowIso,
  };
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
  loadDailyDocument(dateKey: string, userId?: string): Promise<DailyRadarDocument>;
  saveDailyDocument(
    document: DailyRadarDocument,
    userId?: string,
    observations?: SourceRecord[],
  ): Promise<{ syncedWithFirestore: boolean; firestoreError?: string }>;
  listAvailableDates(userId?: string): Promise<string[]>;
  saveOpportunityItem(userId: string, item: ContentOpportunity): Promise<void>;
}

export class HybridOpportunityRepository implements ContentOpportunityRepository {
  private registerLocalDate(dateKey: string, userId: string): void {
    if (typeof window === "undefined" || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
    try {
      const key = userDatesIndexStorageKey(userId);
      const raw = window.localStorage.getItem(key);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      const set = new Set<string>(Array.isArray(parsed) ? parsed : []);
      set.add(dateKey);
      const sorted = Array.from(set)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort((a, b) => b.localeCompare(a));
      window.localStorage.setItem(key, JSON.stringify(sorted));
    } catch {
      /* Local index is optional. */
    }
  }

  private getLocalDates(userId: string): string[] {
    if (typeof window === "undefined") return [madridDateKey()];
    try {
      const raw = window.localStorage.getItem(userDatesIndexStorageKey(userId));
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      const today = madridDateKey();
      const set = new Set<string>([today, ...(Array.isArray(parsed) ? parsed : [])]);
      return Array.from(set)
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort((a, b) => b.localeCompare(a));
    } catch {
      return [madridDateKey()];
    }
  }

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
      this.registerLocalDate(dateKey, userId);
    } catch {
      /* Storage is optional. */
    }
  }

  private loadLocalDoc(dateKey: string, userId: string): DailyRadarDocument | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(userDailyDocStorageKey(userId, dateKey));
      if (!raw) return null;
      const parsed = JSON.parse(raw) as DailyRadarDocument;
      if (parsed && parsed.dateKey === dateKey && Array.isArray(parsed.items)) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  private saveLocalDoc(document: DailyRadarDocument, userId: string): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        userDailyDocStorageKey(userId, document.dateKey),
        JSON.stringify(document),
      );
      this.saveLocal(document.dateKey, document.items, userId);
    } catch {
      /* Storage is optional. */
    }
  }

  async loadDailyDocument(dateKey: string, userId = LOCAL_GUEST_UID): Promise<DailyRadarDocument> {
    const uid = normalizeUserId(userId);
    const localDoc = this.loadLocalDoc(dateKey, uid);

    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const ref = doc(firestoreDb, "users", uid, "dailyOpportunities", dateKey);
        const itemsColRef = collection(firestoreDb, "users", uid, "dailyOpportunities", dateKey, "items");
        const [snap, itemsSnap] = await Promise.all([getDoc(ref), getDocs(itemsColRef)]);

        if (snap.exists()) {
          const data = snap.data() as Partial<DailyRadarDocument>;
          const subItems = itemsSnap.docs.map((d) => d.data() as ContentOpportunity);
          const baseItems = Array.isArray(data.items) && data.items.length > 0
            ? data.items
            : localDoc?.items ?? createDailyOpportunities(dateKey);

          // Merge subcollection items (science-es-01..05, science-en-01..05) over baseItems idempotently
          const subById = new Map(subItems.map((item) => [item.id, item]));
          const mergedItems = baseItems.map((item) => subById.get(item.id) ?? item);
          for (const subItem of subItems) {
            if (!mergedItems.some((m) => m.id === subItem.id)) {
              mergedItems.push(subItem);
            }
          }

          const fullDoc: DailyRadarDocument = {
            ...createDefaultDailyRadarDocument(dateKey, uid, mergedItems),
            ...data,
            userId: uid,
            dateKey,
            timezone: data.timezone || MADRID_TIMEZONE,
            items: mergedItems,
          };

          this.saveLocalDoc(fullDoc, uid);
          return fullDoc;
        }
      } catch {
        /* Fallback to local cache when Firestore is not provisioned yet. */
      }
    }

    if (localDoc) {
      return localDoc;
    }

    const localItems = this.loadLocal(dateKey, uid);
    const fallbackDoc = createDefaultDailyRadarDocument(
      dateKey,
      uid,
      localItems ?? createDailyOpportunities(dateKey),
    );
    this.saveLocalDoc(fallbackDoc, uid);
    return fallbackDoc;
  }

  async saveDailyDocument(
    document: DailyRadarDocument,
    userId = LOCAL_GUEST_UID,
    observations: SourceRecord[] = [],
  ): Promise<{ syncedWithFirestore: boolean; firestoreError?: string }> {
    const uid = normalizeUserId(userId);
    const normalizedDoc: DailyRadarDocument = {
      ...document,
      userId: uid,
      timezone: MADRID_TIMEZONE,
      updatedAt: new Date().toISOString(),
    };

    this.saveLocalDoc(normalizedDoc, uid);

    if (!canUseFirestoreFor(uid) || !firestoreDb) {
      return {
        syncedWithFirestore: false,
        firestoreError:
          uid === LOCAL_GUEST_UID
            ? "Modo demo local activo: inicia sesión con Firebase Auth para guardar en Firestore."
            : "Sesión de Firebase Auth no disponible.",
      };
    }

    try {
      const db = firestoreDb;
      const batch = writeBatch(db);
      const dailyRef = doc(db, "users", uid, "dailyOpportunities", normalizedDoc.dateKey);
      batch.set(dailyRef, normalizedDoc);

      const scienceItems = normalizedDoc.items.filter((item) => item.category === "Ciencia");
      for (const item of scienceItems) {
        const itemRef = doc(
          db,
          "users",
          uid,
          "dailyOpportunities",
          normalizedDoc.dateKey,
          "items",
          item.id,
        );
        batch.set(itemRef, {
          ...item,
          userId: uid,
          dateKey: normalizedDoc.dateKey,
          updatedAt: normalizedDoc.updatedAt,
        });
      }

      observations.forEach((obs, idx) => {
        const obsId = `obs-${obs.platform}-${String(idx + 1).padStart(2, "0")}`;
        const obsRef = doc(
          db,
          "users",
          uid,
          "dailyOpportunities",
          normalizedDoc.dateKey,
          "observations",
          obsId,
        );
        batch.set(obsRef, {
          id: obsId,
          userId: uid,
          dateKey: normalizedDoc.dateKey,
          ...obs,
        });
      });

      await batch.commit();
      return { syncedWithFirestore: true };
    } catch (error) {
      return {
        syncedWithFirestore: false,
        firestoreError: describeFirestoreError(error),
      };
    }
  }

  async listAvailableDates(userId = LOCAL_GUEST_UID): Promise<string[]> {
    const uid = normalizeUserId(userId);
    const localDates = this.getLocalDates(uid);
    const set = new Set<string>(localDates);

    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const colRef = collection(firestoreDb, "users", uid, "dailyOpportunities");
        const snap = await getDocs(colRef);
        for (const docSnap of snap.docs) {
          if (/^\d{4}-\d{2}-\d{2}$/.test(docSnap.id)) {
            set.add(docSnap.id);
            this.registerLocalDate(docSnap.id, uid);
          }
        }
      } catch {
        /* Use local dates index if Firestore query fails. */
      }
    }

    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  async loadDaily(dateKey: string, userId = LOCAL_GUEST_UID): Promise<ContentOpportunity[] | null> {
    const docData = await this.loadDailyDocument(dateKey, userId);
    return docData.items;
  }

  async saveDaily(dateKey: string, items: ContentOpportunity[], userId = LOCAL_GUEST_UID): Promise<void> {
    const uid = normalizeUserId(userId);
    this.saveLocal(dateKey, items, uid);
    const existingDoc = this.loadLocalDoc(dateKey, uid);
    const scienceEs = items.filter((i) => i.category === "Ciencia" && i.language === "es");
    const scienceEn = items.filter((i) => i.category === "Ciencia" && i.language === "en");

    const updatedDoc: DailyRadarDocument = {
      ...(existingDoc ?? createDefaultDailyRadarDocument(dateKey, uid, items)),
      userId: uid,
      dateKey,
      savedIdeasCount: {
        es: scienceEs.length,
        en: scienceEn.length,
        total: scienceEs.length + scienceEn.length,
      },
      items,
      updatedAt: new Date().toISOString(),
    };

    this.saveLocalDoc(updatedDoc, uid);

    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        await this.saveDailyDocument(updatedDoc, uid);
      } catch {
        /* Local cache remains intact. */
      }
    }
  }

  async saveOpportunityItem(userId: string, item: ContentOpportunity): Promise<void> {
    const uid = normalizeUserId(userId);
    const existingDoc = this.loadLocalDoc(item.dateKey, uid);
    if (existingDoc) {
      const updatedItems = existingDoc.items.map((curr) => (curr.id === item.id ? item : curr));
      this.saveLocalDoc({ ...existingDoc, items: updatedItems, updatedAt: new Date().toISOString() }, uid);
    }

    if (!canUseFirestoreFor(uid) || !firestoreDb) return;
    try {
      const nowIso = new Date().toISOString();
      const ref = doc(firestoreDb, "users", uid, "opportunities", item.id);
      await setDoc(ref, {
        ...item,
        userId: uid,
        updatedAt: nowIso,
      });

      if (item.category === "Ciencia" && /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey)) {
        const subRef = doc(
          firestoreDb,
          "users",
          uid,
          "dailyOpportunities",
          item.dateKey,
          "items",
          item.id,
        );
        await setDoc(subRef, {
          ...item,
          userId: uid,
          updatedAt: nowIso,
        });
      }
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
  dailyDoc?: DailyRadarDocument,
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
    if (dailyDoc) {
      const docRes = await opportunityRepository.saveDailyDocument(
        { ...dailyDoc, items: opportunities },
        uid,
      );
      if (!docRes.syncedWithFirestore) {
        return { ok: false, error: docRes.firestoreError ?? "No se pudo guardar el documento diario en Firestore." };
      }
    } else {
      await opportunityRepository.saveDaily(dateKey, opportunities, uid);
    }
    return { ok: true };
  } catch (error) {
    return { ok: false, error: describeFirestoreError(error) };
  }
}

export const opportunityRepository: ContentOpportunityRepository = new HybridOpportunityRepository();
export const userSettingsRepository: UserSettingsRepository = new HybridUserSettingsRepository();
