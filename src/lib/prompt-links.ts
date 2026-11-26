import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import type { BrandKind } from "@/components/ui/brand-logos";
import type { ContentCategory } from "@/lib/content-opportunities";
import { firebaseAuth, firestoreDb } from "@/lib/firebase-client";
import { LOCAL_GUEST_UID, normalizeUserId } from "@/lib/firebase-schema";

export type PromptLinkCategory = ContentCategory | "Todas";

export type PromptLogoMode = "preset" | "custom" | "favicon" | "badge";

export type PromptLinkItem = {
  id: string;
  title: string;
  url: string;
  description: string;
  category: PromptLinkCategory;
  logoMode: PromptLogoMode;
  presetBrand: BrandKind;
  customLogoUrl: string;
  badgeText: string;
  bgColor: string;
  createdAt: string;
  updatedAt: string;
};

const VALID_CATEGORIES = new Set<PromptLinkCategory>([
  "Todas",
  "Personal",
  "Ciencia",
  "Videojuegos",
]);

const VALID_LOGO_MODES = new Set<PromptLogoMode>([
  "preset",
  "custom",
  "favicon",
  "badge",
]);

const VALID_PRESETS = new Set<BrandKind>([
  "chatgpt",
  "flow",
  "gemini",
  "claude",
  "perplexity",
  "notebooklm",
  "youtube",
  "instagram",
  "tiktok",
  "notion",
  "drive",
  "firestore",
  "ai",
  "globe",
]);

const SHARED_STORAGE_KEY = "content-maxxer:prompt-links:shared:v1";

function userPromptLinksStorageKey(userId: string): string {
  return `content-maxxer:prompt-links:v1:${normalizeUserId(userId)}`;
}

function canUseFirestoreFor(userId: string): boolean {
  return Boolean(
    firestoreDb &&
      firebaseAuth?.currentUser &&
      firebaseAuth.currentUser.uid === userId &&
      userId !== LOCAL_GUEST_UID,
  );
}

export function normalizePromptLinkUrl(raw: string): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "https://";
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

export function createStarterPromptLinks(): PromptLinkItem[] {
  const now = new Date().toISOString();
  return [
    {
      id: "link-chatgpt-radar",
      title: "ChatGPT · Radar y Prompts",
      url: "https://chatgpt.com/",
      description: "Acceso directo a tu sistema de radar y generación de prompts en ChatGPT.",
      category: "Todas",
      logoMode: "preset",
      presetBrand: "chatgpt",
      customLogoUrl: "",
      badgeText: "GPT",
      bgColor: "",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "link-google-flow",
      title: "Google Flow · Generador 9:16",
      url: "https://labs.google/fx/es/tools/flow",
      description: "Producción directa de clips verticales de 15 segundos con tus prompts.",
      category: "Todas",
      logoMode: "preset",
      presetBrand: "flow",
      customLogoUrl: "",
      badgeText: "FLW",
      bgColor: "",
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function normalizePromptLinkItem(
  raw: Partial<PromptLinkItem>,
  index = 0,
): PromptLinkItem {
  const now = new Date().toISOString();
  const id =
    (raw.id ?? "")
      .trim()
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 80) || `prompt-link-${index + 1}-${Date.now()}`;
  const title = (raw.title ?? "").trim().slice(0, 120) || `Enlace ${index + 1}`;
  const url = normalizePromptLinkUrl(raw.url ?? "https://chatgpt.com/").slice(0, 1000);
  const description = (raw.description ?? "").trim().slice(0, 280);
  const category: PromptLinkCategory =
    raw.category && VALID_CATEGORIES.has(raw.category) ? raw.category : "Todas";
  const logoMode: PromptLogoMode =
    raw.logoMode && VALID_LOGO_MODES.has(raw.logoMode) ? raw.logoMode : "preset";
  const presetBrand: BrandKind =
    raw.presetBrand && VALID_PRESETS.has(raw.presetBrand)
      ? raw.presetBrand
      : "chatgpt";
  const customLogoUrl = (raw.customLogoUrl ?? "").trim().slice(0, 180000);
  const badgeText = (raw.badgeText ?? "").trim().slice(0, 4);
  const bgColor = (raw.bgColor ?? "").trim().slice(0, 40);

  return {
    id,
    title,
    url,
    description,
    category,
    logoMode,
    presetBrand,
    customLogoUrl,
    badgeText,
    bgColor,
    createdAt: raw.createdAt || now,
    updatedAt: raw.updatedAt || now,
  };
}

export function normalizePromptLinksList(
  input?: Partial<PromptLinkItem>[] | null,
): PromptLinkItem[] {
  if (!Array.isArray(input)) return createStarterPromptLinks();
  const seen = new Set<string>();
  const result: PromptLinkItem[] = [];
  input.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const normalized = normalizePromptLinkItem(item, index);
    if (seen.has(normalized.id)) return;
    seen.add(normalized.id);
    result.push(normalized);
  });
  return result;
}

/**
 * Converts an uploaded image file (PNG, JPG, WEBP, SVG, GIF) into a crisp,
 * compact data URL (<= 128x128) so it can be stored in localStorage and Firestore.
 */
export async function resizeImageFileToDataUrl(
  file: File,
  maxDimension = 128,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo de imagen."));
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        reject(new Error("Archivo de imagen vacío."));
        return;
      }
      // If it's a small SVG data URL, keep it directly
      if (file.type === "image/svg+xml" && result.length <= 65000) {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error("Formato de imagen no válido."));
      img.onload = () => {
        try {
          const ratio = Math.min(
            1,
            maxDimension / Math.max(1, img.width),
            maxDimension / Math.max(1, img.height),
          );
          const targetW = Math.max(1, Math.round(img.width * ratio));
          const targetH = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(result);
            return;
          }
          ctx.clearRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);
          const pngUrl = canvas.toDataURL("image/png");
          resolve(pngUrl);
        } catch {
          resolve(result);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

class PromptLinksRepository {
  loadLocal(userId = LOCAL_GUEST_UID): PromptLinkItem[] | null {
    if (typeof window === "undefined") return null;
    try {
      const rawUser = window.localStorage.getItem(userPromptLinksStorageKey(userId));
      if (rawUser !== null) {
        const parsed = JSON.parse(rawUser) as Partial<PromptLinkItem>[];
        if (Array.isArray(parsed)) {
          return normalizePromptLinksList(parsed);
        }
      }
      const rawShared = window.localStorage.getItem(SHARED_STORAGE_KEY);
      if (rawShared !== null) {
        const parsed = JSON.parse(rawShared) as Partial<PromptLinkItem>[];
        if (Array.isArray(parsed)) {
          return normalizePromptLinksList(parsed);
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  saveLocal(userId: string, items: PromptLinkItem[]): void {
    if (typeof window === "undefined") return;
    try {
      const serialized = JSON.stringify(items);
      window.localStorage.setItem(userPromptLinksStorageKey(userId), serialized);
      window.localStorage.setItem(SHARED_STORAGE_KEY, serialized);
    } catch {
      /* Local storage quota or private mode fallback */
    }
  }

  async loadLinks(userId = LOCAL_GUEST_UID): Promise<PromptLinkItem[]> {
    const uid = normalizeUserId(userId);
    const localItems = this.loadLocal(uid);

    if (canUseFirestoreFor(uid) && firestoreDb) {
      try {
        const colRef = collection(firestoreDb, "users", uid, "promptLinks");
        const snap = await getDocs(colRef);
        if (!snap.empty) {
          const remoteItems = snap.docs
            .map((d) => d.data() as Partial<PromptLinkItem>)
            .sort((a, b) => (a.createdAt ?? "").localeCompare(b.createdAt ?? ""));
          const normalized = normalizePromptLinksList(remoteItems);
          this.saveLocal(uid, normalized);
          return normalized;
        }
        if (localItems) {
          await this.saveLinks(uid, localItems);
          return localItems;
        }
      } catch {
        /* Fallback to local storage when Firestore collection or rules are not active yet */
      }
    }

    if (localItems !== null) {
      return localItems;
    }

    const starters = createStarterPromptLinks();
    this.saveLocal(uid, starters);
    return starters;
  }

  async saveLinks(userId: string, items: PromptLinkItem[]): Promise<void> {
    const uid = normalizeUserId(userId);
    const normalized = normalizePromptLinksList(items);
    this.saveLocal(uid, normalized);

    if (!canUseFirestoreFor(uid) || !firestoreDb) return;
    try {
      const db = firestoreDb;
      const colRef = collection(db, "users", uid, "promptLinks");
      const existingSnap = await getDocs(colRef);
      const nextIds = new Set(normalized.map((item) => item.id));

      const batch = writeBatch(db);
      for (const existingDoc of existingSnap.docs) {
        if (!nextIds.has(existingDoc.id)) {
          batch.delete(existingDoc.ref);
        }
      }
      for (const item of normalized) {
        const ref = doc(db, "users", uid, "promptLinks", item.id);
        batch.set(ref, {
          ...item,
          userId: uid,
          updatedAt: new Date().toISOString(),
        });
      }
      await batch.commit();
    } catch {
      /* Local storage always keeps the user's buttons safe */
    }
  }

  async deleteLinkFromFirestore(userId: string, linkId: string): Promise<void> {
    const uid = normalizeUserId(userId);
    if (!canUseFirestoreFor(uid) || !firestoreDb) return;
    try {
      await deleteDoc(doc(firestoreDb, "users", uid, "promptLinks", linkId));
    } catch {
      /* Handled via local state */
    }
  }
}

export const promptLinksRepository = new PromptLinksRepository();
