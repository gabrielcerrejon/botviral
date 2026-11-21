import type { BrandKind } from "@/components/ui/brand-logos";
import type { UserSettings } from "@/lib/app-types";
import type { ContentCategory } from "@/lib/content-opportunities";
import type { AnalyticsTimePoint, SocialAccountConfig, SocialPlatform } from "@/lib/firebase-schema";

export type ApiGuideKey = "youtube" | "tiktok" | "instagram" | "firestore" | "aiBot";

export type ApiConnectionGuide = {
  key: ApiGuideKey;
  title: string;
  brand: BrandKind;
  summary: string;
  envVars: string[];
  steps: string[];
  officialUrl: string;
  officialLabel: string;
};

export const apiConnectionGuides: ApiConnectionGuide[] = [
  {
    key: "youtube",
    title: "YouTube Data API v3",
    brand: "youtube",
    summary: "Obtiene visualizaciones por vídeo/canal, comentarios, suscriptores y tendencias para tus canales.",
    envVars: ["YOUTUBE_DATA_API_KEY"],
    steps: [
      "Crea o selecciona un proyecto en Google Cloud Console y activa «YouTube Data API v3».",
      "En Credenciales, crea una API Key (y OAuth si vas a consultar métricas privadas de YouTube Analytics).",
      "Añade el Channel ID de cada canal en la pestaña Profile → Canales sociales.",
      "Copia la clave en YOUTUBE_DATA_API_KEY dentro de .env.local o las Environment Variables de Vercel.",
    ],
    officialUrl: "https://developers.google.com/youtube/v3/getting-started",
    officialLabel: "Documentación oficial YouTube API",
  },
  {
    key: "tiktok",
    title: "TikTok Display / Research API",
    brand: "tiktok",
    summary: "Sincroniza visualizaciones, likes, compartidos y crecimiento de tus cuentas de TikTok.",
    envVars: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_ACCESS_TOKEN"],
    steps: [
      "Registra una aplicación en TikTok for Developers y habilita los scopes user.info.stats y video.list.",
      "Completa el flujo OAuth 2.0 de tu cuenta creadora o comercial para obtener el Access Token.",
      "Guarda el @handle de cada cuenta (Personal, Ciencia, Videojuegos) en Profile.",
      "Define TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET y TIKTOK_ACCESS_TOKEN en tu servidor o Vercel.",
    ],
    officialUrl: "https://developers.tiktok.com/doc/overview/",
    officialLabel: "Documentación oficial TikTok Developers",
  },
  {
    key: "instagram",
    title: "Instagram Graph API (Meta)",
    brand: "instagram",
    summary: "Mide alcance, reproducciones de Reels, interacciones y crecimiento de cuentas profesionales.",
    envVars: ["META_APP_ID", "META_APP_SECRET", "INSTAGRAM_ACCESS_TOKEN"],
    steps: [
      "Convierte cada perfil en Cuenta Profesional (Creador o Empresa) vinculada a una Página de Meta.",
      "Crea una app en Meta for Developers y añade el producto «Instagram» con permisos instagram_basic e instagram_manage_insights.",
      "Genera un token de larga duración desde Graph API Explorer / OAuth.",
      "Configura META_APP_ID, META_APP_SECRET e INSTAGRAM_ACCESS_TOKEN solo en el servidor.",
    ],
    officialUrl: "https://developers.facebook.com/docs/instagram-platform/",
    officialLabel: "Documentación oficial Instagram Platform",
  },
  {
    key: "firestore",
    title: "Cloud Firestore (Firebase)",
    brand: "firestore",
    summary: "Persiste tus cuentas (users/{uid}), canales sociales, perfiles Flow, ideas diarias y snapshots históricos.",
    envVars: ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"],
    steps: [
      "Crea un proyecto en Firebase Console y activa Cloud Firestore en modo producción.",
      "Genera una clave privada de Service Account en Configuración del proyecto → Cuentas de servicio.",
      "Añade FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY en .env.local / Vercel.",
      "Exporta o sincroniza tu estructura inicial desde Profile → Esquema Firestore (users/{userId}).",
    ],
    officialUrl: "https://firebase.google.com/docs/firestore/quickstart",
    officialLabel: "Guía oficial Cloud Firestore",
  },
  {
    key: "aiBot",
    title: "Bot de IA / Gemini API",
    brand: "ai",
    summary: "Genera oportunidades diarias, hooks, captions y prompts de storyboard a partir de señales reales.",
    envVars: ["GEMINI_API_KEY", "AI_BOT_ENDPOINT", "AI_BOT_API_KEY"],
    steps: [
      "Obtén una clave en Google AI Studio (GEMINI_API_KEY) o despliega tu propio endpoint del bot.",
      "Si usas un bot propio o Ollama local, configura AI_BOT_ENDPOINT / OLLAMA_BASE_URL en el servidor.",
      "Asegúrate de no exponer ninguna clave con prefijo NEXT_PUBLIC_.",
      "Verifica en /api/integrations que el estado pase a Configurada.",
    ],
    officialUrl: "https://ai.google.dev/gemini-api/docs/quickstart",
    officialLabel: "Documentación oficial Gemini API",
  },
];

export type TimeWindowDays = 7 | 14 | 30 | 90;

export type AccountMetricRow = {
  account: SocialAccountConfig;
  views: number | null;
  growthPct: number | null;
};

export type SectionMetricRow = {
  section: ContentCategory;
  youtube: number | null;
  tiktok: number | null;
  instagram: number | null;
  total: number | null;
};

export type PreviewAnalyticsDataset = {
  series: AnalyticsTimePoint[];
  byApp: Record<SocialPlatform, number>;
  byAccount: AccountMetricRow[];
  bySection: SectionMetricRow[];
};

/** Formats numeric counters compactly (e.g. 12.4K / 1.3M) or returns "—" when unavailable. */
export function formatCompactNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(value));
}

/**
 * Generates an explicit preview simulation tied to the user's configured accounts
 * so chart interactions can be previewed before real platform APIs are connected.
 */
export function buildPreviewAnalytics(
  settings: UserSettings,
  days: TimeWindowDays,
  filters: {
    platform: SocialPlatform | "all";
    section: ContentCategory | "all";
    accountId: string | "all";
  },
): PreviewAnalyticsDataset {
  const activeAccounts = settings.socialAccounts.filter((acc) => {
    if (filters.platform !== "all" && acc.platform !== filters.platform) return false;
    if (filters.section !== "all" && acc.section !== filters.section) return false;
    if (filters.accountId !== "all" && acc.id !== filters.accountId) return false;
    return true;
  });

  const sectionWeight: Record<ContentCategory, number> = {
    Personal: 0.9,
    Ciencia: 1.25,
    Videojuegos: 1.45,
  };
  const platformBase: Record<SocialPlatform, number> = {
    youtube: 1950,
    tiktok: 3400,
    instagram: 1450,
  };

  const perAccountTotals = new Map<string, number>();
  for (const acc of activeAccounts) {
    const handleBonus = acc.handle ? 1.18 : 1;
    const base = platformBase[acc.platform] * sectionWeight[acc.section] * days * handleBonus;
    perAccountTotals.set(acc.id, Math.round(base));
  }

  const byApp: Record<SocialPlatform, number> = { youtube: 0, tiktok: 0, instagram: 0 };
  for (const acc of activeAccounts) {
    byApp[acc.platform] += perAccountTotals.get(acc.id) ?? 0;
  }

  const pointCount = days === 7 ? 7 : days === 14 ? 14 : days === 30 ? 15 : 18;
  const stepDays = Math.max(1, Math.round(days / pointCount));
  const today = new Date();
  const series: AnalyticsTimePoint[] = [];

  for (let i = 0; i < pointCount; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - (pointCount - 1 - i) * stepDays);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    const trend = 0.68 + (i / Math.max(1, pointCount - 1)) * 0.55;
    const wave = (offset: number) => 1 + 0.16 * Math.sin(i * 0.85 + offset);

    const hasPlatform = (p: SocialPlatform) => activeAccounts.some((acc) => acc.platform === p);
    const dailyScale = 1 / pointCount;

    series.push({
      date: iso,
      label,
      youtube: hasPlatform("youtube") ? Math.round(byApp.youtube * dailyScale * trend * wave(0.4)) : null,
      tiktok: hasPlatform("tiktok") ? Math.round(byApp.tiktok * dailyScale * trend * wave(1.6)) : null,
      instagram: hasPlatform("instagram") ? Math.round(byApp.instagram * dailyScale * trend * wave(2.7)) : null,
    });
  }

  const byAccount: AccountMetricRow[] = activeAccounts.map((account, index) => ({
    account,
    views: perAccountTotals.get(account.id) ?? 0,
    growthPct: Number((8.4 + ((index * 3.7) % 19)).toFixed(1)),
  }));

  const categories: ContentCategory[] = ["Personal", "Ciencia", "Videojuegos"];
  const bySection: SectionMetricRow[] = categories
    .filter((section) => filters.section === "all" || filters.section === section)
    .map((section) => {
      const slice = activeAccounts.filter((acc) => acc.section === section);
      const sumFor = (p: SocialPlatform) => {
        const items = slice.filter((acc) => acc.platform === p);
        return items.length ? items.reduce((sum, acc) => sum + (perAccountTotals.get(acc.id) ?? 0), 0) : null;
      };
      const youtube = sumFor("youtube");
      const tiktok = sumFor("tiktok");
      const instagram = sumFor("instagram");
      const total = (youtube ?? 0) + (tiktok ?? 0) + (instagram ?? 0);
      return { section, youtube, tiktok, instagram, total };
    });

  return { series, byApp, byAccount, bySection };
}
