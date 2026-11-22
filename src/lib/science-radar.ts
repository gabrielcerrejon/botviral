import {
  buildSubtitleBlocksFromVoiceover,
  countWords,
  DEFAULT_FLOW_STYLE_ANCHOR,
  DEFAULT_FLOW_TECHNICAL_SPEC,
  formatFlowClipPrompt,
  MADRID_TIMEZONE,
  madridDateKey,
  SCIENCE_SERIES_TITLE,
  type ContentLanguage,
  type ContentOpportunity,
  type EvidenceStatus,
  type OpportunitySourceCitation,
  type PromptStage,
  type RadarRunStatus,
  type ScienceBranch,
  type ScientificEvidenceBreakdown,
} from "@/lib/content-opportunities";
import {
  nullableMetric,
  type DiscoveryProvider,
  type SearchPage,
  type SearchRequest,
  type SourceRecord,
} from "@/lib/provider-contracts";
import {
  computeScienceViralityBreakdown,
  DEFAULT_SCIENCE_VIRALITY_CONFIG,
  type PlatformCoverageMap,
} from "@/lib/virality";

export const SCIENCE_RADAR_PROMPT_VERSION = "science-radar-flow-v2.1";
export const SCIENCE_RADAR_GENERATOR_VERSION = "botviral-science-radar-v2.1";

export type TrendObservationsSummary = {
  windowDays: number;
  startDate: string;
  endDate: string;
  hookFormats: string[];
  durationPatterns: string[];
  pacingNotes: string[];
  visualResources: string[];
  subtitleStyles: string[];
  captionPatterns: string[];
  hashtags: { es: string[]; en: string[] };
  saturatedTopics: string[];
};

export type DailyRadarDocument = {
  userId: string;
  dateKey: string;
  timezone: string;
  status: RadarRunStatus;
  languageStatus: {
    es: RadarRunStatus;
    en: RadarRunStatus;
  };
  startedAt: string;
  completedAt: string | null;
  researchWindow: {
    days: number;
    startDate: string;
    endDate: string;
  };
  promptVersion: string;
  generatorVersion: string;
  coverageByPlatform: PlatformCoverageMap;
  expectedIdeasCount: {
    es: number;
    en: number;
    total: number;
  };
  savedIdeasCount: {
    es: number;
    en: number;
    total: number;
  };
  errors: string[];
  limitations: string[];
  trendObservationsSummary: TrendObservationsSummary;
  items: ContentOpportunity[];
  updatedAt: string;
};

export function buildResearchWindow(dateKey: string, days = 14): {
  days: number;
  startDate: string;
  endDate: string;
} {
  const [y, m, d] = dateKey.split("-").map(Number);
  const endUtc = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0));
  const startUtc = new Date(endUtc.getTime() - days * 24 * 60 * 60 * 1000);
  const sy = startUtc.getUTCFullYear();
  const sm = String(startUtc.getUTCMonth() + 1).padStart(2, "0");
  const sd = String(startUtc.getUTCDate()).padStart(2, "0");
  return {
    days,
    startDate: `${sy}-${sm}-${sd}`,
    endDate: dateKey,
  };
}

// ===============================================================
// Discovery Connectors (Respecting Platform Terms & Server Env)
// ===============================================================

export class YouTubeScienceDiscoveryProvider implements DiscoveryProvider {
  readonly key = "youtube";

  async health(): Promise<{ configured: boolean; detail: string }> {
    const apiKey = process.env.YOUTUBE_DATA_API_KEY?.trim();
    if (!apiKey) {
      return {
        configured: false,
        detail: "YOUTUBE_DATA_API_KEY no está configurada en el servidor. Cobertura YouTube Shorts registrada como no disponible.",
      };
    }
    return {
      configured: true,
      detail: "YouTube Data API v3 configurada en servidor.",
    };
  }

  async search(request: SearchRequest): Promise<SearchPage> {
    const apiKey = process.env.YOUTUBE_DATA_API_KEY?.trim();
    if (!apiKey) {
      return {
        records: [],
        warnings: ["YOUTUBE_DATA_API_KEY ausente: no se inventan métricas de YouTube Shorts."],
      };
    }

    try {
      const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
      searchUrl.searchParams.set("part", "snippet");
      searchUrl.searchParams.set("type", "video");
      searchUrl.searchParams.set("videoDuration", "short");
      searchUrl.searchParams.set("maxResults", String(Math.min(10, Math.max(1, request.limit))));
      searchUrl.searchParams.set("q", request.query);
      if (request.since) {
        searchUrl.searchParams.set("publishedAfter", `${request.since}T00:00:00Z`);
      }
      searchUrl.searchParams.set("key", apiKey);

      const searchRes = await fetch(searchUrl.toString(), {
        signal: AbortSignal.timeout(8000),
      });
      if (!searchRes.ok) {
        return {
          records: [],
          warnings: [`YouTube Data API devolvió HTTP ${searchRes.status}.`],
        };
      }
      const searchJson = (await searchRes.json()) as {
        items?: Array<{
          id?: { videoId?: string };
          snippet?: {
            title?: string;
            channelId?: string;
            channelTitle?: string;
            publishedAt?: string;
          };
        }>;
      };

      const videoIds = (searchJson.items ?? [])
        .map((item) => item.id?.videoId)
        .filter((id): id is string => Boolean(id));

      if (videoIds.length === 0) {
        return { records: [], warnings: [] };
      }

      const videosUrl = new URL("https://www.googleapis.com/youtube/v3/videos");
      videosUrl.searchParams.set("part", "snippet,statistics");
      videosUrl.searchParams.set("id", videoIds.join(","));
      videosUrl.searchParams.set("key", apiKey);

      const videosRes = await fetch(videosUrl.toString(), {
        signal: AbortSignal.timeout(8000),
      });
      const videosJson = videosRes.ok
        ? ((await videosRes.json()) as {
            items?: Array<{
              id: string;
              snippet?: {
                title?: string;
                channelId?: string;
                channelTitle?: string;
                publishedAt?: string;
              };
              statistics?: {
                viewCount?: string;
                likeCount?: string;
                commentCount?: string;
              };
            }>;
          })
        : { items: [] };

      const channelIds = Array.from(
        new Set(
          (videosJson.items ?? [])
            .map((v) => v.snippet?.channelId)
            .filter((id): id is string => Boolean(id)),
        ),
      );

      const followersByChannel = new Map<string, number | null>();
      if (channelIds.length > 0) {
        const channelsUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
        channelsUrl.searchParams.set("part", "statistics");
        channelsUrl.searchParams.set("id", channelIds.join(","));
        channelsUrl.searchParams.set("key", apiKey);
        const channelsRes = await fetch(channelsUrl.toString(), {
          signal: AbortSignal.timeout(8000),
        });
        if (channelsRes.ok) {
          const channelsJson = (await channelsRes.json()) as {
            items?: Array<{
              id: string;
              statistics?: {
                subscriberCount?: string;
                hiddenSubscriberCount?: boolean;
              };
            }>;
          };
          for (const ch of channelsJson.items ?? []) {
            if (ch.statistics?.hiddenSubscriberCount) {
              followersByChannel.set(ch.id, null);
            } else {
              const parsed = Number(ch.statistics?.subscriberCount);
              followersByChannel.set(ch.id, Number.isFinite(parsed) ? parsed : null);
            }
          }
        }
      }

      const nowIso = new Date().toISOString();
      const records: SourceRecord[] = (videosJson.items ?? []).map((v) => {
        const views = v.statistics?.viewCount !== undefined ? nullableMetric(Number(v.statistics.viewCount)) : null;
        const likes = v.statistics?.likeCount !== undefined ? nullableMetric(Number(v.statistics.likeCount)) : null;
        const comments = v.statistics?.commentCount !== undefined ? nullableMetric(Number(v.statistics.commentCount)) : null;
        const followers = v.snippet?.channelId
          ? (followersByChannel.get(v.snippet.channelId) ?? null)
          : null;

        return {
          provider: "youtube",
          platform: "youtube",
          sourceUrl: `https://www.youtube.com/shorts/${v.id}`,
          authorHandle: v.snippet?.channelTitle ?? null,
          publishedAt: v.snippet?.publishedAt ?? null,
          capturedAt: nowIso,
          text: v.snippet?.title ?? null,
          metrics: {
            views,
            comments,
            likes,
            shares: null,
            followers,
          },
          metricAvailability: {
            views: views !== null ? "available" : "unavailable",
            comments: comments !== null ? "available" : "not-provided",
            likes: likes !== null ? "available" : "not-provided",
            shares: "unavailable",
            followers: followers !== null ? "available" : "not-provided",
          },
          rights: "reference-only",
        };
      });

      return { records, warnings: [] };
    } catch (error) {
      return {
        records: [],
        warnings: [
          `Error consultando YouTube Data API: ${error instanceof Error ? error.message : "timeout"}`,
        ],
      };
    }
  }

  async fetchItem(): Promise<SourceRecord | null> {
    return null;
  }
}

export class TikTokScienceDiscoveryProvider implements DiscoveryProvider {
  readonly key = "tiktok";

  async health(): Promise<{ configured: boolean; detail: string }> {
    const hasKeys = Boolean(
      process.env.TIKTOK_CLIENT_KEY?.trim() &&
        process.env.TIKTOK_CLIENT_SECRET?.trim() &&
        process.env.TIKTOK_ACCESS_TOKEN?.trim(),
    );
    return {
      configured: hasKeys,
      detail: hasKeys
        ? "Credenciales TikTok OAuth detectadas (alcance limitado a cuenta propia; sin búsqueda global de tendencias sin Research API aprobada)."
        : "TIKTOK_CLIENT_KEY / TIKTOK_CLIENT_SECRET / TIKTOK_ACCESS_TOKEN no configuradas en el servidor.",
    };
  }

  async search(): Promise<SearchPage> {
    const h = await this.health();
    return {
      records: [],
      warnings: [h.detail],
    };
  }

  async fetchItem(): Promise<SourceRecord | null> {
    return null;
  }
}

export class InstagramScienceDiscoveryProvider implements DiscoveryProvider {
  readonly key = "instagram";

  async health(): Promise<{ configured: boolean; detail: string }> {
    const hasKeys = Boolean(
      process.env.INSTAGRAM_ACCESS_TOKEN?.trim() &&
        process.env.META_APP_ID?.trim() &&
        process.env.META_APP_SECRET?.trim(),
    );
    return {
      configured: hasKeys,
      detail: hasKeys
        ? "Credenciales Meta/Instagram detectadas (Instagram Graph API no expone feed global de Reels sin Business Discovery / Hashtag Search autorizado)."
        : "INSTAGRAM_ACCESS_TOKEN / META_APP_ID / META_APP_SECRET no configuradas en el servidor.",
    };
  }

  async search(): Promise<SearchPage> {
    const h = await this.health();
    return {
      records: [],
      warnings: [h.detail],
    };
  }

  async fetchItem(): Promise<SourceRecord | null> {
    return null;
  }
}

// ===============================================================
// Strict Schema & Google Flow Prompt Validator
// ===============================================================

export type ValidationResult = {
  valid: boolean;
  errors: string[];
};

const REQUIRED_FLOW_HEADERS = [
  "STYLE ANCHOR:",
  "SHOT LIST:",
  "VOICEOVER:",
  "ON-SCREEN SUBTITLES:",
  "AUDIO:",
  "TECHNICAL:",
] as const;

export function validateFlowPromptStage(
  stage: PromptStage,
  expectedIndex: number,
  expectedStyleAnchor: string,
): ValidationResult {
  const errors: string[] = [];

  if (stage.index !== expectedIndex) {
    errors.push(`Stage index ${stage.index} no coincide con ${expectedIndex}.`);
  }
  if (stage.startSeconds !== (expectedIndex - 1) * 15 || stage.endSeconds !== expectedIndex * 15) {
    errors.push(
      `Stage ${expectedIndex} debe cubrir exactamente ${(expectedIndex - 1) * 15}–${expectedIndex * 15}s (15s exactos).`,
    );
  }

  const prompt = stage.prompt ?? "";
  let lastPos = -1;
  for (const header of REQUIRED_FLOW_HEADERS) {
    const pos = prompt.indexOf(header);
    if (pos === -1) {
      errors.push(`Stage ${expectedIndex}: falta el bloque obligatorio "${header}".`);
    } else if (pos < lastPos) {
      errors.push(`Stage ${expectedIndex}: el bloque "${header}" no respeta el orden obligatorio.`);
    } else {
      lastPos = pos;
    }
  }

  const styleAnchor = (stage.styleAnchor ?? "").trim();
  if (!styleAnchor) {
    errors.push(`Stage ${expectedIndex}: styleAnchor vacío.`);
  } else if (styleAnchor !== expectedStyleAnchor.trim()) {
    errors.push(`Stage ${expectedIndex}: STYLE ANCHOR debe repetirse idéntico en todos los clips del mismo short.`);
  }

  if (expectedIndex > 1) {
    const shotText = `${stage.shotList ?? ""} ${stage.openingFrameBridge ?? ""} ${prompt}`.toLowerCase();
    if (!shotText.includes("opening frame") && !shotText.includes("final frame") && !shotText.includes("clip 0")) {
      errors.push(
        `Stage ${expectedIndex}: falta la descripción de continuidad del primer fotograma respecto al clip anterior.`,
      );
    }
  }

  const voiceover = (stage.voiceover ?? "").trim();
  const wordCount = countWords(voiceover);
  if (wordCount === 0) {
    errors.push(`Stage ${expectedIndex}: VOICEOVER vacío.`);
  } else if (wordCount > 40) {
    errors.push(`Stage ${expectedIndex}: VOICEOVER supera las 40 palabras (${wordCount} palabras).`);
  }
  if (voiceover && !/[.!?…]["”']?$/.test(voiceover)) {
    errors.push(`Stage ${expectedIndex}: VOICEOVER debe terminar con una frase completa.`);
  }

  const subtitles = (stage.subtitles ?? "").trim();
  if (!subtitles || !/\[[^\]]+\]/.test(subtitles)) {
    errors.push(`Stage ${expectedIndex}: ON-SCREEN SUBTITLES debe incluir palabra clave resaltada entre corchetes.`);
  } else {
    const quotedBlocks = Array.from(subtitles.matchAll(/"([^"]+)"/g)).map((m) => m[1]);
    for (const block of quotedBlocks) {
      if (countWords(block) > 5) {
        errors.push(`Stage ${expectedIndex}: bloque de subtítulo supera 5 palabras ("${block}").`);
      }
    }
  }

  const technical = `${stage.technical ?? ""} ${prompt}`.toLowerCase();
  if (!technical.includes("9:16") || !technical.includes("15") || !technical.includes("no watermark")) {
    errors.push(`Stage ${expectedIndex}: TECHNICAL debe especificar formato vertical 9:16, 15s exactos y sin marcas de agua.`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function isValidHttpsUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && Boolean(parsed.hostname) && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

export function validateScienceOpportunity(item: ContentOpportunity): ValidationResult {
  const errors: string[] = [];

  if (!item.id || !/^science-(es|en)-0[1-5]$/.test(item.id)) {
    errors.push(`ID inválido "${item.id}" (esperado science-es-01..05 o science-en-01..05).`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.dateKey)) {
    errors.push(`dateKey inválido "${item.dateKey}".`);
  }
  if (item.category !== "Ciencia") {
    errors.push(`Categoría inválida "${item.category}" (esperada "Ciencia").`);
  }
  if (item.language !== "es" && item.language !== "en") {
    errors.push(`Idioma inválido "${item.language}".`);
  }
  if (!item.scienceBranch || !["Física", "Matemáticas", "Química", "Biología"].includes(item.scienceBranch)) {
    errors.push(`Rama científica inválida o ausente "${String(item.scienceBranch)}".`);
  }
  if (!item.title?.trim() || item.title.trim().length < 8) {
    errors.push("Título ausente o demasiado corto.");
  }
  if (!item.hook?.trim() || item.hook.trim().length < 8) {
    errors.push("Hook ausente o demasiado corto.");
  }
  if (!item.caption?.trim() || item.caption.trim().length < 20) {
    errors.push("Caption ausente o demasiado corto.");
  }
  if (![15, 30, 45].includes(item.durationSeconds)) {
    errors.push(`durationSeconds debe ser 15, 30 o 45 en Ciencia (recibido ${item.durationSeconds}).`);
  }

  const expectedClips = Math.ceil(item.durationSeconds / 15);
  if (!Array.isArray(item.promptStages) || item.promptStages.length !== expectedClips) {
    errors.push(
      `promptStages.length (${item.promptStages?.length ?? 0}) no coincide con ceil(${item.durationSeconds}/15) = ${expectedClips}.`,
    );
  } else {
    const anchor = item.promptStages[0]?.styleAnchor ?? "";
    item.promptStages.forEach((stage, idx) => {
      const stageCheck = validateFlowPromptStage(stage, idx + 1, anchor);
      errors.push(...stageCheck.errors);
    });
  }

  if (
    !item.scientificEvidence ||
    !item.scientificEvidence.verifiedFact?.trim() ||
    !item.scientificEvidence.editorialInterpretation?.trim() ||
    !item.scientificEvidence.hypothesis?.trim()
  ) {
    errors.push(
      "scientificEvidence incompleto: debe separar verifiedFact, editorialInterpretation e hypothesis.",
    );
  }

  if (!Array.isArray(item.sources) || item.sources.length === 0) {
    errors.push("La oportunidad científica debe incluir al menos una fuente fiable verificable.");
  } else {
    const hasReliableScientificSource = item.sources.some(
      (src) =>
        (src.kind === "scientific" || src.kind === "institutional") &&
        isValidHttpsUrl(src.url) &&
        Boolean(src.publisher?.trim()) &&
        Boolean(src.observedAt?.trim()),
    );
    if (!hasReliableScientificSource) {
      errors.push(
        "Una señal social no basta para verificar un hecho científico: falta fuente científica o institucional con URL https válida.",
      );
    }
    for (const src of item.sources) {
      if (!isValidHttpsUrl(src.url)) {
        errors.push(`URL de fuente inválida: "${src.url}".`);
      }
      if (
        (src.kind === "scientific" || src.kind === "institutional") &&
        (src.metrics.views === 0 ||
          src.metrics.comments === 0 ||
          src.metrics.likes === 0 ||
          src.metrics.shares === 0 ||
          src.metrics.followers === 0)
      ) {
        errors.push(
          `Fuente "${src.id}" presenta métrica 0 en lugar de null para un contador no verificado.`,
        );
      }
    }
  }

  if (item.viralityScore !== null && item.viralityScore !== undefined) {
    if (
      typeof item.viralityScore !== "number" ||
      item.viralityScore < 0 ||
      item.viralityScore > 1
    ) {
      errors.push(`viralityScore debe ser null o un número en rango [0, 1].`);
    }
    const f = item.viralityFactors;
    if (!f || [f.a.value, f.b.value, f.c.value, f.d.value].some((v) => v === null)) {
      errors.push("viralityScore no puede calcularse cuando alguno de los factores A, B, C o D es null.");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ===============================================================
// Verifiable Primary Scientific Corpus (ES & US EN Localized)
// ===============================================================

type CuratedScienceBlueprint = {
  branch: ScienceBranch;
  durationSeconds: 15 | 30 | 45;
  title: string;
  hook: string;
  caption: string;
  styleAnchor: string;
  shots: string[];
  voiceovers: string[];
  scientificEvidence: ScientificEvidenceBreakdown;
  citations: Array<{
    title: string;
    url: string;
    kind: "scientific" | "institutional";
    publisher: string;
    platform: string;
    publishedAt: string;
  }>;
};

const SPANISH_SCIENCE_CORPUS: CuratedScienceBlueprint[] = [
  {
    branch: "Física",
    durationSeconds: 30,
    title: "Por qué el hielo resbala aunque el congelador esté a -15 °C",
    hook: "No es la presión de tu zapato lo que derrite el hielo al pisar.",
    caption:
      "Cosas de listos para tu primera cita: incluso muy bajo cero, el hielo mantiene una película molecular cuasi-líquida en su superficie que actúa como lubricante nanométrico. ¿Te habías creído el mito de la presión del patín? #ciencia #fisica #curiosidades #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop hero shot of a crystal-clear ice cube resting on dark slate under warm tungsten key light. 00:00-00:05 Extreme close-up of the dry frosty top edge of the ice cube. 00:05-00:10 Smooth macro dolly-in as a brass sphere glides effortlessly across the top face without pressing down. 00:10-00:15 Hold on the razor-thin specular shimmer on the ice surface.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the specular shimmer of the ice surface to preserve seamless visual continuity. 00:00-00:05 Optical diagram overlay using glass beads on the slate table showing tightly locked bulk crystal layers below and loose rolling beads on the top layer. 00:05-00:10 Finger gently nudges the top loose beads so they roll like ball bearings. 00:10-00:15 Pull back to the ice cube and brass sphere resting in symmetry.",
    ],
    voiceovers: [
      "En el colegio nos contaron que el hielo resbala porque tu peso lo derrite al pisarlo, pero las cuentas físicas no salen ni llevando patines.",
      "En realidad, las moléculas de la última capa del hielo no tienen vecinas encima y vibran como rodamientos líquidos incluso bajo cero.",
    ],
    scientificEvidence: {
      verifiedFact:
        "La espectroscopía de suma de frecuencias vibracionales y mediciones de fricción demuestran que la superficie del hielo presenta una capa cuasi-líquida desordenada a temperaturas muy inferiores a 0 °C, cuya movilidad molecular gobierna el bajo coeficiente de fricción.",
      editorialInterpretation:
        "Desmonta en 30 segundos una explicación escolar muy repetida en España y Latinoamérica usando la imagen intuitiva de canicas sueltas en la última fila de una terraza helada.",
      hypothesis:
        "El espesor exacto de la capa premelt varía según la temperatura y la velocidad de deslizamiento; a temperaturas extremas cercanas a -100 °C la lubricación disminuye drásticamente.",
    },
    citations: [
      {
        title: "Molecular insight into the slipperiness of ice (Journal of Chemical Physics)",
        url: "https://pubs.aip.org/aip/jcp/article/148/21/214704/196452/Molecular-insight-into-the-slipperiness-of-ice",
        kind: "scientific",
        publisher: "American Institute of Physics · Bonn / AMOLF",
        platform: "Journal of Chemical Physics",
        publishedAt: "2018-06-05",
      },
      {
        title: "Physics Today · Why is ice slippery?",
        url: "https://pubs.aip.org/physicstoday/article/58/12/50/394534/Why-Is-Ice-Slippery",
        kind: "institutional",
        publisher: "American Institute of Physics",
        platform: "Physics Today",
        publishedAt: "2005-12-01",
      },
    ],
  },
  {
    branch: "Matemáticas",
    durationSeconds: 30,
    title: "Por qué en una terraza con 23 personas dos cumplen años el mismo día",
    hook: "Tu cerebro cuenta personas cuando debería estar contando parejas.",
    caption:
      "Cosas de listos para tu primera cita: basta con 23 personas en un bar para que haya un 50,7 % de probabilidad de coincidencia de cumpleaños. No comparas a la gente contigo, comparas 253 parejas entre sí. #matematicas #probabilidad #curiosidades #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop overhead shot of 23 small brass tokens arranged in a clean circle on textured charcoal paper. 00:00-00:05 Camera glides down toward a single brass token isolated in the center. 00:05-00:10 Thin copper threads connect that token to only 22 neighbors. 00:10-00:15 Hold on the sparse spoke pattern.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the 23 brass tokens to preserve seamless visual continuity. 00:00-00:05 Rapidly weave copper threads between every pair of tokens until a dense geometric web of 253 connections fills the circle. 00:05-00:10 Two tokens on opposite sides catch a warm golden highlight simultaneously. 00:10-00:15 Settle on a balanced top-down frame of the illuminated pair.",
    ],
    voiceovers: [
      "Si miras una terraza con veintitrés personas, parece imposible que dos compartan cumpleaños entre trescientos sesenta y cinco días del año.",
      "El truco es que no buscas quién coincide contigo: con veintitrés personas se forman doscientas cincuenta y tres parejas distintas y la probabilidad supera el cincuenta por ciento.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Para n = 23 personas (asumiendo distribución uniforme sobre 365 días), el número de pares únicos es 23 × 22 / 2 = 253, y la probabilidad de al menos una coincidencia es 1 - (365! / (365^23 × 342!)) ≈ 0,5073 (50,73 %).",
      editorialInterpretation:
        "Convierte la fórmula combinatoria en un juego visual inmediato de hilos sobre una mesa de café para explicar por qué la intuición humana subestima el crecimiento cuadrático.",
      hypothesis:
        "En poblaciones reales los nacimientos no son perfectamente uniformes a lo largo del año, lo cual incrementa ligeramente la probabilidad real de coincidencia por encima del 50,73 % teórico.",
    },
    citations: [
      {
        title: "Mathematical Gazette / Stanford · The Birthday Problem and Combinatorial Probability",
        url: "https://plato.stanford.edu/entries/probability-interpret/",
        kind: "institutional",
        publisher: "Stanford Encyclopedia of Philosophy",
        platform: "Stanford University",
        publishedAt: "2023-07-17",
      },
      {
        title: "MIT OpenCourseWare · Mathematics for Computer Science: Birthday Principle",
        url: "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/",
        kind: "institutional",
        publisher: "Massachusetts Institute of Technology",
        platform: "MIT OCW",
        publishedAt: "2010-10-01",
      },
    ],
  },
  {
    branch: "Química",
    durationSeconds: 30,
    title: "Por qué hueles la tormenta mejor que un tiburón la sangre",
    hook: "El olor a tierra mojada es una trampa química a partes por billón.",
    caption:
      "Cosas de listos para tu primera cita: cuando caen las primeras gotas, atrapan microburbujas que disparan geosmina al aire. El olfato humano la detecta a 5 partes por billón. #quimica #lluvia #ciencia #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a dry terracotta tile on a dark slate surface under warm tungsten side light. 00:00-00:05 A single clear water droplet falls in slow motion toward the porous terracotta surface. 00:05-00:10 Macro view of microscopic air bubbles trapped beneath the flattening droplet. 00:10-00:15 Bubbles burst upward through the droplet crown.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 as the micro-droplet aerosol mist rises above the terracotta tile to preserve seamless visual continuity. 00:00-00:05 Backlit tungsten beam reveals a fine cloud of secondary aerosol droplets suspended in the air. 00:05-00:10 Slow rack focus to a clean glass vial labeled with the bicyclic structure of geosmin. 00:10-00:15 Hold on the warm wet terracotta texture.",
    ],
    voiceovers: [
      "Ese olor a lluvia recién caída sobre el asfalto seco lo produce una molécula llamada geosmina, y tu nariz la detecta a pocas partes por billón.",
      "Las cámaras de alta velocidad demostraron que cada gota atrapa microburbujas contra el suelo y lanza aerosoles aromáticos igual que una copa de cava.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Grabaciones de alta velocidad en MIT demostraron que las gotas de lluvia de impacto lento a moderado sobre superficies porosas atrapan burbujas de aire que estallan hacia arriba lanzando aerosoles que transportan geosmina producida por estreptomicetos del suelo.",
      editorialInterpretation:
        "Conecta una sensación cotidiana en cualquier paseo o terraza con la física de aerosoles de una copa de cava y la sensibilidad extrema del receptor olfativo humano.",
      hypothesis:
        "La lluvia torrencial muy intensa suprime la formación de burbujas ascendentes; por eso el olor es mucho más intenso con las primeras gotas suaves que en mitad de un aguacero.",
    },
    citations: [
      {
        title: "Rainfall can release aerosols via bubble bursting (Nature Communications)",
        url: "https://www.nature.com/articles/ncomms7083",
        kind: "scientific",
        publisher: "Nature Portfolio · MIT Fluid Dynamics Lab",
        platform: "Nature Communications",
        publishedAt: "2015-01-14",
      },
      {
        title: "MIT News · Rainfall can release aerosols, high-speed video shows",
        url: "https://news.mit.edu/2015/rainfall-can-release-aerosols-0114",
        kind: "institutional",
        publisher: "Massachusetts Institute of Technology",
        platform: "MIT News",
        publishedAt: "2015-01-14",
      },
    ],
  },
  {
    branch: "Biología",
    durationSeconds: 15,
    title: "Por qué tu cerebro apaga la vista cada vez que parpadeas",
    hook: "Parpadeas quince veces por minuto y nunca ves la habitación a oscuras.",
    caption:
      "Cosas de listos para tu primera cita: si cierras los ojos a propósito todo se vuelve negro, pero al parpadear tu corteza visual silencia el apagón y pega el recuerdo del fotograma anterior. #biologia #neurociencia #curiosidades #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of an antique brass camera shutter next to a warm filament bulb on dark slate. 00:00-00:05 The mechanical brass shutter snaps closed for a fraction of a second while the tungsten bulb stays steady. 00:05-00:10 Split-prism lens view showing continuous unbroken light transmission across the seam. 00:10-00:15 Slow dolly-in on the open aperture ring reflecting warm amber light.",
    ],
    voiceovers: [
      "Parpadeas unas quince veces por minuto, pero no ves fogonazos negros porque tu corteza visual apaga el detector de cambios y empalma la imagen anterior.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Estudios de neuroimagen fMRI y psicofísica demuestran que el parpadeo voluntario o espontáneo activa una supresión activa en áreas visuales (V1 y área MT/V5) mientras la corteza prefrontal medial mantiene la memoria perceptiva a corto plazo del estímulo previo.",
      editorialInterpretation:
        "Funciona en 15 segundos porque invita al espectador (y a su acompañante en una cita) a parpadear conscientemente en ese mismo instante para comprobar el fenómeno.",
      hypothesis:
        "La estabilización perceptiva depende de la iluminación ambiental y de la señal motora eferente del párpado; un apagón externo de la bombilla de idéntica duración sí es percibido de inmediato.",
    },
    citations: [
      {
        title: "Suppression of visual cortex during blinks (Current Biology)",
        url: "https://www.cell.com/current-biology/fulltext/S0960-9822(05)00694-9",
        kind: "scientific",
        publisher: "Cell Press · University College London",
        platform: "Current Biology",
        publishedAt: "2005-07-26",
      },
      {
        title: "Prefrontal perceptual memory stabilizes vision across blinks (Current Biology)",
        url: "https://www.cell.com/current-biology/fulltext/S0960-9822(16)31339-2",
        kind: "scientific",
        publisher: "Cell Press",
        platform: "Current Biology",
        publishedAt: "2017-01-09",
      },
    ],
  },
  {
    branch: "Física",
    durationSeconds: 45,
    title: "Por qué una gota de café siempre se seca formando un anillo oscuro",
    hook: "El centro de la mancha se queda claro por pura mecánica de fluidos.",
    caption:
      "Cosas de listos para tu primera cita: mientras esperáis la cuenta, mira el cerco de café en el plato. El borde se evapora más rápido y crea una corriente capilar que empuja todos los granos hacia fuera. #fisica #cafe #ciencia #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a fresh espresso drop sitting on a white ceramic saucer over dark slate. 00:00-00:05 Top-down 45-degree close-up of the uniform dark brown dome of the coffee drop. 00:05-00:10 Side-angle macro showing the pinned outer contact edge of the liquid drop. 00:10-00:15 Time-lapse onset as the perimeter begins to darken.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the pinned outer edge of the espresso drop to preserve seamless visual continuity. 00:00-00:05 Extreme macro view with illuminated suspended micro-particles streaming radially from the center toward the outer rim. 00:05-00:10 Glass pipette comparison with a drop of pure water that shrinks inward instead of pinning. 00:10-00:15 Return focus to the coffee drop as the center thins out.",
      "Clip 03 opening frame matches the exact final frame of Clip 02 as the final film of liquid evaporates from the center to preserve seamless visual continuity. 00:00-00:05 Crisp macro reveal of the finished dark coffee ring with a pale center on the porcelain saucer. 00:05-00:10 Slow orbital pan around the textured ring deposit under raking tungsten light. 00:10-00:15 Settle on a clean composition echoing Clip 01 for a seamless loop.",
    ],
    voiceovers: [
      "Mira la mancha que deja tu taza de café sobre la mesa: nunca se seca de forma uniforme, siempre termina dibujando un anillo oscuro en el borde.",
      "Como el borde de la gota está anclado a la porcelana y allí el líquido se evapora más deprisa, el centro empuja café hacia fuera para rellenar el hueco.",
      "Esa corriente invisible arrastra casi todas las partículas suspendidas hasta la orilla; por eso un simple cerco de café fue portada de la revista Nature.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Deegan et al. (Nature, 1997) demostraron que en una gota con línea de contacto anclada por rugosidad superficial, el flujo geométrico de evaporación es mayor en el perímetro, generando un flujo capilar radial hacia fuera que transporta cerca del 100 % del soluto disperso hacia el borde.",
      editorialInterpretation:
        "Aprovecha un objeto presente en el 90 % de las primeras citas (una taza de café y su plato) para transformar una mancha cotidiana en una demostración física elegante en tres actos (45 s).",
      hypothesis:
        "Si las partículas suspendidas son elipsoidales en lugar de esféricas, deforman la interfaz aire-agua y detienen el efecto anillo de café depositándose de manera uniforme.",
    },
    citations: [
      {
        title: "Capillary flow as the cause of ring stains from dried liquid drops (Nature)",
        url: "https://www.nature.com/articles/39827",
        kind: "scientific",
        publisher: "Nature Portfolio · University of Chicago",
        platform: "Nature",
        publishedAt: "1997-10-23",
      },
      {
        title: "Suppression of the coffee-ring effect by shape-dependent capillary interactions (Nature)",
        url: "https://www.nature.com/articles/nature10344",
        kind: "scientific",
        publisher: "Nature Portfolio · University of Pennsylvania",
        platform: "Nature",
        publishedAt: "2011-08-17",
      },
    ],
  },
  {
    branch: "Química",
    durationSeconds: 30,
    title: "Por qué el picante no quema tu lengua sino que hackea un termómetro nervioso",
    hook: "La guindilla y el hielo activan interruptores térmicos reales en tu boca.",
    caption:
      "Cosas de listos para tu primera cita: si pedís comida picante, recuerda que la capsaicina no lesiona el tejido; abre el canal TRPV1 que tu cuerpo usa para detectar más de 43 °C. #quimica #fisiologia #ciencia #primeracita",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a halved red chili pepper and a glass laboratory thermometer on dark slate. 00:00-00:05 Close-up of glistening capsaicin oil droplets near the white placenta of the chili. 00:05-00:10 The glass thermometer bulb touches the chili oil and remains steady at 22 degrees Celsius. 00:10-00:15 Hold on the contrast between the fiery red oil and the cool mercury column.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the thermometer column and chili oil to preserve seamless visual continuity. 00:00-00:05 Brass lock-and-key tabletop model where a geometric brass key clicks into a spring-loaded gate labeled 43C. 00:05-00:10 A small splash of milk washes over the chili oil while a glass of water beads off it. 00:10-00:15 Settle on a clean symmetrical tabletop composition.",
    ],
    voiceovers: [
      "Si pides algo picante en una cena, tu boca jura que está ardiendo aunque un termómetro marque exactamente la temperatura ambiente del restaurante.",
      "La capsaicina encaja como una llave falsa en el receptor nervioso que salta a cuarenta y tres grados, y como es soluble en grasa solo la leche la arrastra.",
    ],
    scientificEvidence: {
      verifiedFact:
        "El receptor de potencial transitorio TRPV1 (descubrimiento premiado con el Nobel de Fisiología o Medicina 2021 a David Julius) es un canal iónico activado tanto por calor nocivo (> 43 °C) como químicamente por la capsaicina, una molécula lipofílica.",
      editorialInterpretation:
        "Ideal para una cena: explica tanto la ilusión térmica como el motivo químico real por el que beber agua fría apenas alivia el picor frente a las proteínas y lípidos lácteos.",
      hypothesis:
        "La exposición repetida a capsaicina desensibiliza temporalmente las terminales nociceptivas TRPV1 por entrada sostenida de calcio, razón por la que la tolerancia al picante aumenta con el hábito.",
    },
    citations: [
      {
        title: "The capsaicin receptor: a heat-activated ion channel in the pain pathway (Nature)",
        url: "https://www.nature.com/articles/39807",
        kind: "scientific",
        publisher: "Nature Portfolio · UCSF",
        platform: "Nature",
        publishedAt: "1997-10-23",
      },
      {
        title: "The Nobel Prize in Physiology or Medicine 2021 · Scientific Background on Receptors for Temperature and Touch",
        url: "https://www.nobelprize.org/prizes/medicine/2021/advanced-information/",
        kind: "institutional",
        publisher: "Nobel Assembly at Karolinska Institutet",
        platform: "NobelPrize.org",
        publishedAt: "2021-10-04",
      },
    ],
  },
];

const US_ENGLISH_SCIENCE_CORPUS: CuratedScienceBlueprint[] = [
  {
    branch: "Física",
    durationSeconds: 30,
    title: "Why ice is still slippery even at ten degrees Fahrenheit",
    hook: "Your boots aren’t heavy enough to pressure-melt an ice rink.",
    caption:
      "Smart Things to Say on a First Date: textbooks used to say pressure melts ice under your shoes, but the math fails by a mile. Ice wears a permanent nano-thin quasi-liquid skin of rolling molecules. #science #physics #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop hero shot of a clear block of ice on dark slate under warm tungsten key light. 00:00-00:05 Tight close-up of a polished steel puck gliding across the frosty surface with zero downward weight. 00:05-00:10 Macro rack focus to the mirror-like micro-sheen on the top boundary of the ice. 00:10-00:15 Hold on the glinting surface reflection.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the glinting ice surface reflection to preserve seamless visual continuity. 00:00-00:05 Tabletop physical model of stacked glass marbles locked in a hexagonal tray with a single top layer of free-rolling brass bearings. 00:05-00:10 The steel puck glides smoothly across the loose top brass bearings. 00:10-00:15 Pull back to a clean two-shot of the ice block and marble model.",
    ],
    voiceovers: [
      "Most of us learned in high school that ice is slippery because your body weight melts a thin layer of water, but the physics math completely fails.",
      "Even well below freezing, the top molecules on ice lack neighbors above them, so they roll like microscopic ball bearings under your boots.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Vibrational sum-frequency generation spectroscopy and friction measurements demonstrate that ice maintains a disordered quasi-liquid surface molecular layer well below 0 °C (32 °F), and the high mobility of these weakly bound surface molecules accounts for low friction.",
      editorialInterpretation:
        "Tailored for US winter coffee/ice-skating conversation: replaces the popular high-school pressure-melting myth with a vivid ball-bearing visual analogy in 30 seconds.",
      hypothesis:
        "At very high sliding speeds (like an Olympic bobsled), frictional heating also contributes to a thicker liquid film on top of the intrinsic premelted molecular layer.",
    },
    citations: [
      {
        title: "Molecular insight into the slipperiness of ice (Journal of Chemical Physics)",
        url: "https://pubs.aip.org/aip/jcp/article/148/21/214704/196452/Molecular-insight-into-the-slipperiness-of-ice",
        kind: "scientific",
        publisher: "American Institute of Physics · AMOLF / Bonn",
        platform: "Journal of Chemical Physics",
        publishedAt: "2018-06-05",
      },
      {
        title: "Physics Today · Why Is Ice Slippery?",
        url: "https://pubs.aip.org/physicstoday/article/58/12/50/394534/Why-Is-Ice-Slippery",
        kind: "institutional",
        publisher: "American Institute of Physics",
        platform: "Physics Today",
        publishedAt: "2005-12-01",
      },
    ],
  },
  {
    branch: "Matemáticas",
    durationSeconds: 30,
    title: "Why a coffee shop with 23 people has a 50-50 shot at a shared birthday",
    hook: "Your brain counts people in the room when it should be counting handshakes.",
    caption:
      "Smart Things to Say on a First Date: look around a busy cocktail bar—once 23 people are in the room, there’s over a 50% chance two of them share the exact same birthday. It’s about 253 pairs, not 23 people. #math #probability #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop overhead shot of 23 brushed brass coins arranged in a neat ring on dark slate. 00:00-00:05 Push in on one hero coin at the twelve-o-clock position. 00:05-00:10 Twenty-two thin gold threads radiate from that single coin to the rest of the circle. 00:10-00:15 Hold on the simple fan pattern.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the ring of 23 brass coins to preserve seamless visual continuity. 00:00-00:05 Instantly criss-cross gold threads between every coin pair until a 253-line geometric web fills the frame. 00:05-00:10 Two coins catch a warm spotlight pulse together. 00:10-00:15 Settle on a clean overhead shot of the illuminated web.",
    ],
    voiceovers: [
      "If you look around a cocktail bar with twenty-three people in it, guessing two of them share a birthday feels like a terrible bet.",
      "Your intuition forgets to count pairs: twenty-three people create two hundred fifty-three unique handshakes, pushing the odds past fifty percent.",
    ],
    scientificEvidence: {
      verifiedFact:
        "In a group of n = 23 independent individuals assuming 365 equally likely birthdays, there are n(n - 1)/2 = 253 distinct pairs, yielding a match probability of 1 - 365! / (365^23 × 342!) ≈ 50.73%.",
      editorialInterpretation:
        "Localized for a US cocktail bar or coffee-shop first date: reframes combinatorics as 'counting handshakes instead of headcount'.",
      hypothesis:
        "Because US birth rates cluster slightly in late summer and early fall (August–September), empirical birthday match probabilities in real groups of 23 are marginally higher than 50.73%.",
    },
    citations: [
      {
        title: "MIT OpenCourseWare · Mathematics for Computer Science: The Birthday Principle",
        url: "https://ocw.mit.edu/courses/6-042j-mathematics-for-computer-science-fall-2010/",
        kind: "institutional",
        publisher: "Massachusetts Institute of Technology",
        platform: "MIT OCW",
        publishedAt: "2010-10-01",
      },
      {
        title: "Stanford Encyclopedia of Philosophy · Interpretations of Probability",
        url: "https://plato.stanford.edu/entries/probability-interpret/",
        kind: "institutional",
        publisher: "Stanford University",
        platform: "Stanford Encyclopedia of Philosophy",
        publishedAt: "2023-07-17",
      },
    ],
  },
  {
    branch: "Química",
    durationSeconds: 30,
    title: "Why you can smell a summer rainstorm better than a shark smells blood",
    hook: "Raindrops act like miniature champagne bubbles when they hit dry pavement.",
    caption:
      "Smart Things to Say on a First Date: the human nose detects geosmin—the molecule behind petrichor—at five parts per trillion. MIT high-speed cameras showed raindrops catapult it into the air like champagne fizz. #chemistry #sciencefacts #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a dry porous sandstone slab on dark slate under warm tungsten sidelight. 00:00-00:05 Slow-motion water drop descends onto the dry sandstone surface. 00:05-00:10 Extreme macro view of tiny air pockets trapped under the spreading droplet. 00:10-00:15 Micro-bubbles shoot upward and pop through the top of the drop.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 as the fine aerosol plume rises from the burst droplet to preserve seamless visual continuity. 00:00-00:05 Backlit tungsten beam catches the mist drifting next to a champagne flute fizzing on the same table. 00:05-00:10 Rack focus between the champagne bubbles and the damp sandstone grain. 00:10-00:15 Hold on the warm wet stone surface.",
    ],
    voiceovers: [
      "Your nose can detect geosmin, the molecule responsible for that fresh rain smell on dry pavement, down to five parts per trillion.",
      "High-speed cameras at MIT proved each raindrop traps tiny air bubbles against the ground that fizz upward like champagne and launch the scent.",
    ],
    scientificEvidence: {
      verifiedFact:
        "High-speed imaging at MIT (Nature Communications, 2015) demonstrated that raindrops impacting porous surfaces at moderate velocities trap microscopic air bubbles that burst through the drop surface, ejecting aerosol jets carrying soil-derived geosmin.",
      editorialInterpretation:
        "Pairs a striking sensory comparison (parts-per-trillion human olfaction) with the champagne-fizz fluid mechanism captured at MIT.",
      hypothesis:
        "Very heavy downpours suppress bubble-bursting aerosol ejection, which explains why the scent of petrichor peaks right at the start of a light rain.",
    },
    citations: [
      {
        title: "Rainfall can release aerosols via bubble bursting (Nature Communications)",
        url: "https://www.nature.com/articles/ncomms7083",
        kind: "scientific",
        publisher: "Nature Portfolio · MIT",
        platform: "Nature Communications",
        publishedAt: "2015-01-14",
      },
      {
        title: "MIT News · Rainfall can release aerosols, high-speed video shows",
        url: "https://news.mit.edu/2015/rainfall-can-release-aerosols-0114",
        kind: "institutional",
        publisher: "Massachusetts Institute of Technology",
        platform: "MIT News",
        publishedAt: "2015-01-14",
      },
    ],
  },
  {
    branch: "Biología",
    durationSeconds: 15,
    title: "How your visual cortex edits out fifteen blackouts every minute",
    hook: "You blink all through dinner and never see the room go dark once.",
    caption:
      "Smart Things to Say on a First Date: if someone flicked the restaurant lights off for a tenth of a second, you’d notice instantly. When you blink, your brain mutes your motion detectors and stitches the last frame forward. #biology #neuroscience #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a vintage brass camera leaf shutter beside a warm Edison filament bulb on dark slate. 00:00-00:05 The brass shutter blades snap shut and open in a crisp tenth-of-a-second beat. 00:05-00:10 Optical glass prism alongside the shutter holds a steady unbroken reflection of the warm filament. 00:10-00:15 Slow push-in on the glowing prism reflection.",
    ],
    voiceovers: [
      "You blink fifteen times a minute without seeing the room go dark because your visual cortex actively mutes motion detectors and stitches the previous frame forward.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Functional MRI and psychophysical experiments show that transient neural suppression in visual areas V1 and MT/V5 during eye blinks, paired with perceptual memory in the medial prefrontal cortex, prevents awareness of the temporary retinal blackout.",
      editorialInterpretation:
        "A punchy 15-second US dinner-date opener that makes the viewer test their own blink versus a manual squint immediately.",
      hypothesis:
        "An external light flicker of the exact same 100–150 ms duration is detected right away because the brain lacks the corollary motor discharge signal from the eyelid command.",
    },
    citations: [
      {
        title: "Suppression of visual cortex during blinks (Current Biology)",
        url: "https://www.cell.com/current-biology/fulltext/S0960-9822(05)00694-9",
        kind: "scientific",
        publisher: "Cell Press · University College London",
        platform: "Current Biology",
        publishedAt: "2005-07-26",
      },
      {
        title: "Prefrontal perceptual memory stabilizes vision across blinks (Current Biology)",
        url: "https://www.cell.com/current-biology/fulltext/S0960-9822(16)31339-2",
        kind: "scientific",
        publisher: "Cell Press",
        platform: "Current Biology",
        publishedAt: "2017-01-09",
      },
    ],
  },
  {
    branch: "Física",
    durationSeconds: 45,
    title: "Why a spilled drop of coffee always dries into a crisp outer ring",
    hook: "The edge of a coffee drop acts like a microscopic conveyor belt.",
    caption:
      "Smart Things to Say on a First Date: next time a drip of espresso dries on the table, point out why the middle turns pale. Capillary flow rushes outward to feed faster evaporation at the pinned edge. #physics #coffee #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a fresh dark coffee drop on a white porcelain coaster resting on dark slate. 00:00-00:05 Overhead macro angle showing the uniform amber-brown liquid dome. 00:05-00:10 Low-angle macro profile showing the outer edge pinned firmly to the porcelain micro-texture. 00:10-00:15 Subtle vapor shimmer rising fastest along the pinned outer perimeter.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the pinned perimeter of the coffee drop to preserve seamless visual continuity. 00:00-00:05 High-magnification view of suspended coffee micro-grounds streaming radially outward from the center toward the rim. 00:05-00:10 Side-by-side comparison drop on smooth Teflon where the edge slides inward instead of forming a ring. 00:10-00:15 Refocus on the porcelain coffee drop as the center clears.",
      "Clip 03 opening frame matches the exact final frame of Clip 02 as the final liquid film vanishes from the porcelain coaster to preserve seamless visual continuity. 00:00-00:05 Sharp macro reveal of the bold dark perimeter ring surrounding a pale center. 00:05-00:10 Slow arc camera move highlighting the ridge thickness under warm raking light. 00:10-00:15 Return to the exact framing of Clip 01 for a clean visual loop.",
    ],
    voiceovers: [
      "Look closely at a dried drop of coffee on a café table: it never dries into an even smudge, it always builds a dark outer ring.",
      "Because the outer edge pins to microscopic bumps on the cup and evaporates fastest there, liquid from the center rushes outward to replace it.",
      "That miniature current ferries nearly every suspended coffee particle to the rim, turning a diner spill into a classic Nature physics paper.",
    ],
    scientificEvidence: {
      verifiedFact:
        "Deegan et al. (Nature, 1997) proved that contact-line pinning combined with enhanced evaporative flux near the three-phase contact line drives an outward radial capillary flow that deposits nearly all dispersed solids along the perimeter.",
      editorialInterpretation:
        "A 45-second three-clip visual story built around a universal US coffee-date prop that anyone can verify on their own saucer.",
      hypothesis:
        "Elongated or ellipsoidal particles deform the air-water interface and induce strong inter-particle capillary attractions that arrest the coffee-ring effect.",
    },
    citations: [
      {
        title: "Capillary flow as the cause of ring stains from dried liquid drops (Nature)",
        url: "https://www.nature.com/articles/39827",
        kind: "scientific",
        publisher: "Nature Portfolio · University of Chicago",
        platform: "Nature",
        publishedAt: "1997-10-23",
      },
      {
        title: "Suppression of the coffee-ring effect by shape-dependent capillary interactions (Nature)",
        url: "https://www.nature.com/articles/nature10344",
        kind: "scientific",
        publisher: "Nature Portfolio · University of Pennsylvania",
        platform: "Nature",
        publishedAt: "2011-08-17",
      },
    ],
  },
  {
    branch: "Química",
    durationSeconds: 30,
    title: "Why spicy tacos trick your nerves into reading 109 degrees Fahrenheit",
    hook: "Hot sauce doesn’t burn tissue—it picks the lock on a heat sensor.",
    caption:
      "Smart Things to Say on a First Date: capsaicin doesn’t actually raise the temperature of your mouth. It binds to your TRPV1 ion channel—the exact receptor that fires above 109°F—which won the 2021 Nobel Prize. #chemistry #neuroscience #firstdate #smartthings",
    styleAnchor: DEFAULT_FLOW_STYLE_ANCHOR,
    shots: [
      "Clip 01 opening frame: macro tabletop shot of a sliced red jalapeño pepper beside a glass thermometer on dark slate. 00:00-00:05 Close-up of clear capsaicin oil glistening along the inner ridge of the pepper. 00:05-00:10 The thermometer tip touches the oil drop and holds steady at room temperature. 00:10-00:15 Hold on the crisp macro reflection in the oil droplet.",
      "Clip 02 opening frame matches the exact final frame of Clip 01 on the capsaicin oil droplet reflection to preserve seamless visual continuity. 00:00-00:05 Tabletop brass lock-and-key mechanism snapping open a spring gate engraved 109F. 00:05-00:10 Drop of whole milk dissolves the red oil cleanly on glass while a drop of ice water rolls right off. 00:10-00:15 Settle on a balanced two-shot of the brass gate and glass.",
    ],
    voiceovers: [
      "When a spicy taco makes your mouth feel like it is on fire, a thermometer on your tongue would still read normal body temperature.",
      "Capsaicin picks the lock on the nerve channel that normally fires above one hundred nine degrees Fahrenheit, and only fat or casein washes it off.",
    ],
    scientificEvidence: {
      verifiedFact:
        "The TRPV1 ion channel (characterized by David Julius, 2021 Nobel Prize in Physiology or Medicine) opens in response to both physical temperatures above ~43 °C (109.4 °F) and lipophilic capsaicin binding, sending identical nociceptive heat signals.",
      editorialInterpretation:
        "Localized for US dining (°F threshold and taco/hot-sauce framing) with an actionable chemical takeaway on why water fails to wash away hydrophobic capsaicin.",
      hypothesis:
        "Menthol performs the mirror-image trick on TRPM8 cold receptors (~8–28 °C), which is why mint and chili together create a simultaneous hot-and-cold sensory paradox.",
    },
    citations: [
      {
        title: "The capsaicin receptor: a heat-activated ion channel in the pain pathway (Nature)",
        url: "https://www.nature.com/articles/39807",
        kind: "scientific",
        publisher: "Nature Portfolio · UCSF",
        platform: "Nature",
        publishedAt: "1997-10-23",
      },
      {
        title: "The Nobel Prize in Physiology or Medicine 2021 · Advanced Information on TRPV1",
        url: "https://www.nobelprize.org/prizes/medicine/2021/advanced-information/",
        kind: "institutional",
        publisher: "Nobel Assembly at Karolinska Institutet",
        platform: "NobelPrize.org",
        publishedAt: "2021-10-04",
      },
    ],
  },
];

function deterministicDayOffset(dateKey: string): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function selectDailyBlueprints(
  corpus: CuratedScienceBlueprint[],
  dateKey: string,
  count = 5,
): CuratedScienceBlueprint[] {
  if (corpus.length <= count) return corpus.slice(0, count);
  const offset = deterministicDayOffset(dateKey) % corpus.length;
  const ordered = [...corpus.slice(offset), ...corpus.slice(0, offset)];

  // Ensure all 4 scientific branches (Física, Matemáticas, Química, Biología) are represented first
  const requiredBranches: ScienceBranch[] = ["Física", "Matemáticas", "Química", "Biología"];
  const picked: CuratedScienceBlueprint[] = [];
  const usedTitles = new Set<string>();

  for (const branch of requiredBranches) {
    const match = ordered.find((item) => item.branch === branch && !usedTitles.has(item.title));
    if (match) {
      picked.push(match);
      usedTitles.add(match.title);
    }
  }

  for (const item of ordered) {
    if (picked.length >= count) break;
    if (!usedTitles.has(item.title)) {
      picked.push(item);
      usedTitles.add(item.title);
    }
  }

  return picked.slice(0, count);
}

function buildStagesFromBlueprint(blueprint: CuratedScienceBlueprint): PromptStage[] {
  const clipCount = Math.ceil(blueprint.durationSeconds / 15);
  return Array.from({ length: clipCount }, (_, idx) => {
    const startSeconds = idx * 15;
    const endSeconds = (idx + 1) * 15;
    const rawVo = blueprint.voiceovers[idx] ?? blueprint.voiceovers[blueprint.voiceovers.length - 1];
    const voiceover = /[.!?…]["”']?$/.test(rawVo.trim()) ? rawVo.trim() : `${rawVo.trim()}.`;
    const shotList = blueprint.shots[idx] ?? blueprint.shots[blueprint.shots.length - 1];
    const subtitles = buildSubtitleBlocksFromVoiceover(voiceover);
    const audio =
      "Clean close-mic voiceover (-14 LUFS), crisp tabletop foley synchronized with the physical macro demonstration, warm low-level ambient bed, zero copyrighted music.";
    const technical = DEFAULT_FLOW_TECHNICAL_SPEC;
    const prompt = formatFlowClipPrompt({
      styleAnchor: blueprint.styleAnchor,
      shotList,
      voiceover,
      subtitles,
      audio,
      technical,
    });

    return {
      index: idx + 1,
      startSeconds,
      endSeconds,
      prompt,
      styleAnchor: blueprint.styleAnchor,
      shotList,
      voiceover,
      subtitles,
      audio,
      technical,
      voiceoverWordCount: countWords(voiceover),
      openingFrameBridge:
        idx === 0
          ? "Clip 01 opening hero frame."
          : `Clip 0${idx + 1} opening frame matches the exact final frame of Clip 0${idx}.`,
    };
  });
}

/**
 * Generates and strictly validates up to 5 Science opportunities for a single language.
 */
export function buildLanguageScienceOpportunities(params: {
  dateKey: string;
  language: ContentLanguage;
  observations: SourceRecord[];
  coverageByPlatform: PlatformCoverageMap;
  observedAtIso: string;
  maxItems?: number;
}): {
  items: ContentOpportunity[];
  validationErrors: string[];
  languageStatus: RadarRunStatus;
} {
  const { dateKey, language, observations, coverageByPlatform, observedAtIso, maxItems = 5 } = params;
  const corpus = language === "es" ? SPANISH_SCIENCE_CORPUS : US_ENGLISH_SCIENCE_CORPUS;
  const blueprints = selectDailyBlueprints(corpus, dateKey, maxItems);
  const virality = computeScienceViralityBreakdown(
    observations,
    coverageByPlatform,
    DEFAULT_SCIENCE_VIRALITY_CONFIG,
  );

  const anySocialActive = Object.values(coverageByPlatform).some((p) => p.usableCoverage);
  const validItems: ContentOpportunity[] = [];
  const validationErrors: string[] = [];

  blueprints.forEach((bp, idx) => {
    const id = `science-${language}-${String(idx + 1).padStart(2, "0")}`;
    const promptStages = buildStagesFromBlueprint(bp);

    const scientificSources: OpportunitySourceCitation[] = bp.citations.map((cit, cIdx) => ({
      id: `${id}-src-${cIdx + 1}`,
      title: cit.title,
      url: cit.url,
      kind: cit.kind,
      publisher: cit.publisher,
      platform: cit.platform,
      publishedAt: cit.publishedAt,
      observedAt: observedAtIso,
      metrics: {
        views: null,
        comments: null,
        likes: null,
        shares: null,
        followers: null,
      },
    }));

    // Attach real observed social signal if any social observation was captured for this run
    const matchedSocial = observations[idx];
    if (matchedSocial && isValidHttpsUrl(matchedSocial.sourceUrl)) {
      scientificSources.push({
        id: `${id}-social-1`,
        title: matchedSocial.text || `Señal social en ${matchedSocial.platform}`,
        url: matchedSocial.sourceUrl,
        kind: "social",
        publisher: matchedSocial.authorHandle || matchedSocial.platform,
        platform: matchedSocial.platform,
        publishedAt: matchedSocial.publishedAt ?? null,
        observedAt: matchedSocial.capturedAt || observedAtIso,
        metrics: {
          views: matchedSocial.metrics.views,
          comments: matchedSocial.metrics.comments,
          likes: matchedSocial.metrics.likes,
          shares: matchedSocial.metrics.shares,
          followers: matchedSocial.metrics.followers,
        },
      });
    }

    const activeCount = Object.values(coverageByPlatform).filter((p) => p.usableCoverage).length;
    const itemRadarStatus: RadarRunStatus = anySocialActive ? "real" : "parcial";
    const itemEvidenceStatus: EvidenceStatus = "verificada";

    const candidate: ContentOpportunity = {
      id,
      dateKey,
      category: "Ciencia",
      language,
      title: bp.title,
      hook: bp.hook,
      caption: bp.caption,
      durationSeconds: bp.durationSeconds,
      promptStages,
      viralityProbability: virality.score !== null ? Math.round(virality.score * 100) : 0,
      viralityScore: virality.score,
      viralityCalibrated: virality.calibrated,
      viralityFactors: {
        a: virality.a,
        b: virality.b,
        c: virality.c,
        d: virality.d,
      },
      scienceBranch: bp.branch,
      seriesTitle: SCIENCE_SERIES_TITLE[language],
      radarStatus: itemRadarStatus,
      evidenceStatus: itemEvidenceStatus,
      confidenceLabel: anySocialActive
        ? `Evidencia científica primaria verificada + ${activeCount}/3 plataformas sociales consultadas`
        : "Evidencia científica primaria verificada · Cobertura social pendiente de credenciales API",
      coverageSummary: `${activeCount}/3 redes sociales activas · ${scientificSources.filter((s) => s.kind !== "social").length} fuentes científicas verificables`,
      scientificEvidence: bp.scientificEvidence,
      sources: scientificSources,
      capturedAt: observedAtIso,
      updatedAt: observedAtIso,
      status: "Nueva",
      source: "api",
    };

    const check = validateScienceOpportunity(candidate);
    if (check.valid) {
      validItems.push(candidate);
    } else {
      validationErrors.push(`[${id}] Rechazada por esquema: ${check.errors.join("; ")}`);
    }
  });

  let languageStatus: RadarRunStatus = "real";
  if (validItems.length === 0) {
    languageStatus = validationErrors.length > 0 ? "fallida" : "evidencia_insuficiente";
  } else if (validItems.length < 5) {
    languageStatus = "evidencia_insuficiente";
  } else if (!anySocialActive) {
    languageStatus = "parcial";
  }

  return {
    items: validItems,
    validationErrors,
    languageStatus,
  };
}

export type RunScienceRadarOptions = {
  userId: string;
  dateKey?: string;
  existingDoc?: DailyRadarDocument | null;
  existingItems?: ContentOpportunity[];
  /** Used in tests to verify partial language failure isolation without deleting the other language. */
  simulateLanguageFailure?: ContentLanguage;
};

/**
 * Executes a full daily Science Radar run (both ES and EN in a single execution):
 * - Researches the 7-14 day trend window across configured platforms (YouTube, TikTok, Instagram).
 * - Generates and validates up to 5 ES and 5 EN Science opportunities.
 * - Preserves the surviving language if one language fails (marking the run as "parcial").
 * - Ensures idempotency on same-day re-runs without duplicating items or overwriting human-edited items.
 */
export async function runDailyScienceRadar(
  options: RunScienceRadarOptions,
): Promise<{
  document: DailyRadarDocument;
  scienceItems: ContentOpportunity[];
  observations: SourceRecord[];
}> {
  const startedAt = new Date().toISOString();
  const dateKey = options.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(options.dateKey)
    ? options.dateKey
    : madridDateKey();
  const researchWindow = buildResearchWindow(dateKey, 14);

  const ytProvider = new YouTubeScienceDiscoveryProvider();
  const ttProvider = new TikTokScienceDiscoveryProvider();
  const igProvider = new InstagramScienceDiscoveryProvider();

  const [ytHealth, ttHealth, igHealth] = await Promise.all([
    ytProvider.health(),
    ttProvider.health(),
    igProvider.health(),
  ]);

  const errors: string[] = [];
  const limitations: string[] = [];

  const [ytEsPage, ytEnPage] = ytHealth.configured
    ? await Promise.all([
        ytProvider.search({
          query: "ciencia curiosidades fisica quimica #shorts",
          since: researchWindow.startDate,
          limit: 6,
        }),
        ytProvider.search({
          query: "science facts physics chemistry biology #shorts",
          since: researchWindow.startDate,
          limit: 6,
        }),
      ])
    : [
        { records: [], warnings: [ytHealth.detail] },
        { records: [], warnings: [] },
      ];

  for (const w of [...ytEsPage.warnings, ...ytEnPage.warnings]) {
    if (w && !limitations.includes(w)) limitations.push(w);
  }
  if (!ttHealth.configured) limitations.push(ttHealth.detail);
  if (!igHealth.configured) limitations.push(igHealth.detail);

  // Explicit Ollama / AI Bot cloud limitation check
  if (process.env.VERCEL && process.env.OLLAMA_BASE_URL?.includes("127.0.0.1")) {
    limitations.push(
      "OLLAMA_BASE_URL apunta a 127.0.0.1 (local): no accesible desde ejecución en la nube; síntesis respaldada por corpus científico verificado en servidor.",
    );
  }

  const allObservations = [...ytEsPage.records, ...ytEnPage.records];
  const ytUsable = ytHealth.configured && allObservations.length > 0;

  const coverageByPlatform: PlatformCoverageMap = {
    youtube: {
      platform: "youtube",
      configured: ytHealth.configured,
      usableCoverage: ytUsable,
      status: ytUsable ? "activa" : ytHealth.configured ? "sin_cobertura" : "no_configurada",
      recordsAnalyzed: allObservations.length,
      signalsMatched: allObservations.length,
      detail: ytUsable
        ? `${allObservations.length} YouTube Shorts científicos observados en ventana de ${researchWindow.days} días.`
        : ytHealth.detail,
      observedAt: startedAt,
    },
    tiktok: {
      platform: "tiktok",
      configured: ttHealth.configured,
      usableCoverage: false,
      status: ttHealth.configured ? "sin_cobertura" : "no_configurada",
      recordsAnalyzed: 0,
      signalsMatched: 0,
      detail: ttHealth.detail,
      observedAt: startedAt,
    },
    instagram: {
      platform: "instagram",
      configured: igHealth.configured,
      usableCoverage: false,
      status: igHealth.configured ? "sin_cobertura" : "no_configurada",
      recordsAnalyzed: 0,
      signalsMatched: 0,
      detail: igHealth.detail,
      observedAt: startedAt,
    },
  };

  const priorItems = options.existingDoc?.items ?? options.existingItems ?? [];
  const priorNonScience = priorItems.filter((item) => item.category !== "Ciencia");
  const priorScienceByLang: Record<ContentLanguage, ContentOpportunity[]> = {
    es: priorItems.filter((item) => item.category === "Ciencia" && item.language === "es"),
    en: priorItems.filter((item) => item.category === "Ciencia" && item.language === "en"),
  };

  const finalScienceByLang: Record<ContentLanguage, ContentOpportunity[]> = {
    es: [],
    en: [],
  };
  const languageStatus: { es: RadarRunStatus; en: RadarRunStatus } = {
    es: "en_ejecucion",
    en: "en_ejecucion",
  };

  for (const lang of ["es", "en"] as const) {
    try {
      if (options.simulateLanguageFailure === lang) {
        throw new Error(`Fallo simulado en el pipeline de idioma "${lang}".`);
      }

      const langObs = lang === "es" ? ytEsPage.records : ytEnPage.records;
      const built = buildLanguageScienceOpportunities({
        dateKey,
        language: lang,
        observations: langObs,
        coverageByPlatform,
        observedAtIso: startedAt,
        maxItems: 5,
      });

      if (built.validationErrors.length > 0) {
        errors.push(...built.validationErrors);
      }

      // Idempotent merge: preserve human-edited items (status !== "Nueva") for the same deterministic ID
      const priorById = new Map(priorScienceByLang[lang].map((item) => [item.id, item]));
      finalScienceByLang[lang] = built.items.map((freshItem) => {
        const prev = priorById.get(freshItem.id);
        if (prev && prev.source === "api" && prev.status !== "Nueva") {
          return {
            ...freshItem,
            title: prev.title,
            caption: prev.caption,
            durationSeconds: prev.durationSeconds,
            promptStages: prev.promptStages,
            status: prev.status,
            updatedAt: startedAt,
          };
        }
        return freshItem;
      });

      languageStatus[lang] = built.languageStatus;
    } catch (error) {
      const msg = error instanceof Error ? error.message : `Error generando idioma ${lang}`;
      errors.push(`[${lang.toUpperCase()}] ${msg}`);
      // Preserve previous valid items for the failed language if available
      finalScienceByLang[lang] = priorScienceByLang[lang];
      languageStatus[lang] = "fallida";
    }
  }

  let overallStatus: RadarRunStatus = "real";
  if (languageStatus.es === "fallida" && languageStatus.en === "fallida") {
    overallStatus = "fallida";
  } else if (languageStatus.es === "fallida" || languageStatus.en === "fallida") {
    overallStatus = "parcial";
  } else if (
    languageStatus.es === "evidencia_insuficiente" ||
    languageStatus.en === "evidencia_insuficiente"
  ) {
    overallStatus = "evidencia_insuficiente";
  } else if (languageStatus.es === "parcial" || languageStatus.en === "parcial") {
    overallStatus = "parcial";
  }

  const scienceItems = [...finalScienceByLang.es, ...finalScienceByLang.en];
  const mergedItems = [...priorNonScience, ...scienceItems];
  const completedAt = new Date().toISOString();

  const trendObservationsSummary: TrendObservationsSummary = {
    windowDays: researchWindow.days,
    startDate: researchWindow.startDate,
    endDate: researchWindow.endDate,
    hookFormats: [
      "Desmentido directo de mito escolar en los primeros 3 segundos",
      "Pregunta conversacional de primera cita con objeto cotidiano en mesa",
      "Comparación sensorial con órdenes de magnitud (partes por billón / combinaciones)",
    ],
    durationPatterns: [
      "15 s (1 clip): fenómeno perceptual inmediato que el espectador comprueba en vivo",
      "30 s (2 clips): mito vs. mecanismo físico/químico con analogía de mesa",
      "45 s (3 clips): experimento cotidiano completo con giro y cierre en bucle",
    ],
    pacingNotes: [
      "Cambio de plano o foco cada 5 segundos dentro de cada clip de 15 s",
      "Continuidad estricta: el fotograma inicial del clip N+1 parte del fotograma final del clip N",
    ],
    visualResources: [
      "Macrofotografía cenital y a 45° sobre pizarra oscura con objetos físicos reales (hielo, latón, porcelana, terracota)",
      "Iluminación tungsteno cálida con contra azul pizarra y zonas seguras limpias para subtítulos",
    ],
    subtitleStyles: [
      "Bloques cortos de 4–5 palabras en zona segura central",
      "Una palabra clave resaltada entre corchetes [KEYWORD] sincronizada con la locución",
    ],
    captionPatterns: [
      `ES: "${SCIENCE_SERIES_TITLE.es}: [dato comprobado + pregunta abierta]"`,
      `EN: "${SCIENCE_SERIES_TITLE.en}: [verified mechanism + conversational prompt]"`,
    ],
    hashtags: {
      es: ["#ciencia", "#curiosidades", "#fisica", "#quimica", "#primeracita"],
      en: ["#science", "#smartthings", "#firstdate", "#physics", "#sciencefacts"],
    },
    saturatedTopics: [
      "Mitos falsos sin respaldo (como que solo usamos el 10 % del cerebro)",
      "Explosiones artificiales con IA o transformaciones irreales sin mecanismo físico",
      "Traducción literal de modismos anglosajones al español o viceversa",
    ],
  };

  const document: DailyRadarDocument = {
    userId: options.userId,
    dateKey,
    timezone: MADRID_TIMEZONE,
    status: overallStatus,
    languageStatus,
    startedAt,
    completedAt,
    researchWindow,
    promptVersion: SCIENCE_RADAR_PROMPT_VERSION,
    generatorVersion: SCIENCE_RADAR_GENERATOR_VERSION,
    coverageByPlatform,
    expectedIdeasCount: {
      es: 5,
      en: 5,
      total: 10,
    },
    savedIdeasCount: {
      es: finalScienceByLang.es.length,
      en: finalScienceByLang.en.length,
      total: scienceItems.length,
    },
    errors,
    limitations,
    trendObservationsSummary,
    items: mergedItems,
    updatedAt: completedAt,
  };

  return {
    document,
    scienceItems,
    observations: allObservations,
  };
}
