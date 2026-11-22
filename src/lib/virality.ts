import type { SourceRecord } from "@/lib/provider-contracts";

export type ViralityInputs = {
  a: number | null;
  b: number | null;
  c: number | null;
  d: number | null;
};

export type ViralityFactorKey = "A" | "B" | "C" | "D";

export type ViralityFactorDetail = {
  factor: ViralityFactorKey;
  label: string;
  value: number | null;
  numerator: number | null;
  denominator: number | null;
  windowDays: number;
  sampleSize: number;
  source: string;
  thresholdRule: string;
  nullReason: string | null;
};

export type PlatformCoverageEntry = {
  platform: "youtube" | "tiktok" | "instagram";
  configured: boolean;
  usableCoverage: boolean;
  status: "activa" | "no_configurada" | "error" | "sin_cobertura";
  recordsAnalyzed: number;
  signalsMatched: number;
  detail: string;
  observedAt: string;
};

export type PlatformCoverageMap = Record<"youtube" | "tiktok" | "instagram", PlatformCoverageEntry>;

export type ViralityRuleConfig = {
  windowDays: number;
  /** Documented threshold for small account follower ceiling; null if not yet calibrated. */
  smallAccountMaxFollowers: number | null;
  /** Documented threshold for views/followers breakout ratio on small accounts; null if uncalibrated. */
  smallAccountBreakoutRatio: number | null;
  /** Documented threshold for pattern viral views; null if uncalibrated. */
  viralPatternMinViews: number | null;
  /** Minimum comparable sample size required before A, B or D can be computed. */
  minComparableSample: number;
  /** Minimum comments required by the radar rule for factor D (strictly 500). */
  minCommentsForD: number;
  /** High comment/view ratio threshold for factor D; null if uncalibrated. */
  highCommentToViewRatio: number | null;
  /** True only when thresholds are backed by validated historical own-account dataset. */
  calibratedWithHistoricalDataset: boolean;
};

/**
 * Default radar scoring configuration:
 * Keeps thresholds uncalibrated (null) unless historical validation data is provided,
 * preventing invented thresholds while strictly enforcing the radar's >= 500 comments rule for D.
 */
export const DEFAULT_SCIENCE_VIRALITY_CONFIG: ViralityRuleConfig = {
  windowDays: 14,
  smallAccountMaxFollowers: null,
  smallAccountBreakoutRatio: null,
  viralPatternMinViews: null,
  minComparableSample: 5,
  minCommentsForD: 500,
  highCommentToViewRatio: null,
  calibratedWithHistoricalDataset: false,
};

// Null means unavailable. We do not substitute zero or invent a proxy for missing source data.
export function scoreVirality({ a, b, c, d }: ViralityInputs): number | null {
  if (
    [a, b, c, d].some(
      (value) =>
        value === null ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1,
    )
  ) {
    return null;
  }
  return Number((a! * b! * c! * d!).toFixed(4));
}

export function urgencyFor(score: number | null, calibrated = false) {
  if (score === null) {
    return {
      label: "Sin calibrar · Evidencia social pendiente",
      tone: "unknown" as const,
      calibrated: false,
    };
  }
  if (!calibrated) {
    return {
      label: "Score experimental · Sin calibración histórica",
      tone: "medium" as const,
      calibrated: false,
    };
  }
  if (score >= 0.22) return { label: "Emergencia calibrada", tone: "urgent" as const, calibrated: true };
  if (score >= 0.1) return { label: "Alta", tone: "high" as const, calibrated: true };
  if (score >= 0.04) return { label: "Oportunidad", tone: "medium" as const, calibrated: true };
  return { label: "En observación", tone: "low" as const, calibrated: true };
}

/**
 * Computes factors A, B, C, D and P(T) = A * B * C * D following the canonical Science Radar rules:
 * - Never converts missing metrics, thresholds or denominators into 0.
 * - Factor D strictly excludes publications with fewer than 500 comments.
 * - P(T) is calculated ONLY when all four factors are non-null numbers in [0, 1].
 */
export function computeScienceViralityBreakdown(
  observations: SourceRecord[],
  platformCoverage: PlatformCoverageMap,
  config: ViralityRuleConfig = DEFAULT_SCIENCE_VIRALITY_CONFIG,
): {
  a: ViralityFactorDetail;
  b: ViralityFactorDetail;
  c: ViralityFactorDetail;
  d: ViralityFactorDetail;
  score: number | null;
  calibrated: boolean;
  statusNote: string;
} {
  const windowDays = config.windowDays;
  const activePlatforms = Object.values(platformCoverage).filter((p) => p.usableCoverage);
  const activePlatformNames = activePlatforms.map((p) => p.platform).join(", ") || "ninguna";

  // Factor A: Rendimiento del formato en cuentas pequeñas en relación con su audiencia
  const obsWithViewsAndFollowers = observations.filter(
    (obs) =>
      obs.metrics.views !== null &&
      obs.metrics.views >= 0 &&
      obs.metrics.followers !== null &&
      obs.metrics.followers > 0,
  );

  let factorA: ViralityFactorDetail;
  if (config.smallAccountMaxFollowers === null || config.smallAccountBreakoutRatio === null) {
    factorA = {
      factor: "A",
      label: "Rendimiento en cuentas pequeñas (views / followers)",
      value: null,
      numerator: null,
      denominator: obsWithViewsAndFollowers.length > 0 ? obsWithViewsAndFollowers.length : null,
      windowDays,
      sampleSize: obsWithViewsAndFollowers.length,
      source: activePlatformNames,
      thresholdRule: "Requiere umbral histórico documentado de cuenta pequeña y ratio views/followers.",
      nullReason:
        obsWithViewsAndFollowers.length === 0
          ? "Sin muestra comparable con seguidores y visualizaciones verificadas en los últimos 7–14 días."
          : "Umbral de cuenta pequeña y ratio de breakout pendiente de calibración histórica propia.",
    };
  } else {
    const smallAccountSample = obsWithViewsAndFollowers.filter(
      (obs) => (obs.metrics.followers as number) <= config.smallAccountMaxFollowers!,
    );
    if (smallAccountSample.length < config.minComparableSample) {
      factorA = {
        factor: "A",
        label: "Rendimiento en cuentas pequeñas (views / followers)",
        value: null,
        numerator: null,
        denominator: smallAccountSample.length || null,
        windowDays,
        sampleSize: smallAccountSample.length,
        source: activePlatformNames,
        thresholdRule: `followers <= ${config.smallAccountMaxFollowers} & views/followers >= ${config.smallAccountBreakoutRatio}`,
        nullReason: `Muestra insuficiente de cuentas pequeñas (${smallAccountSample.length}/${config.minComparableSample} requeridas).`,
      };
    } else {
      const breakoutCount = smallAccountSample.filter(
        (obs) =>
          (obs.metrics.views as number) / (obs.metrics.followers as number) >=
          config.smallAccountBreakoutRatio!,
      ).length;
      factorA = {
        factor: "A",
        label: "Rendimiento en cuentas pequeñas (views / followers)",
        value: Number((breakoutCount / smallAccountSample.length).toFixed(4)),
        numerator: breakoutCount,
        denominator: smallAccountSample.length,
        windowDays,
        sampleSize: smallAccountSample.length,
        source: activePlatformNames,
        thresholdRule: `followers <= ${config.smallAccountMaxFollowers} & views/followers >= ${config.smallAccountBreakoutRatio}`,
        nullReason: null,
      };
    }
  }

  // Factor B: Proporción de vídeos del patrón concreto con rendimiento viral en la muestra comparable
  const obsWithViews = observations.filter(
    (obs) => obs.metrics.views !== null && obs.metrics.views >= 0,
  );

  let factorB: ViralityFactorDetail;
  if (config.viralPatternMinViews === null) {
    factorB = {
      factor: "B",
      label: "Replicabilidad viral del patrón narrativo",
      value: null,
      numerator: null,
      denominator: obsWithViews.length > 0 ? obsWithViews.length : null,
      windowDays,
      sampleSize: obsWithViews.length,
      source: activePlatformNames,
      thresholdRule: "Requiere umbral de rendimiento viral medible y muestra comparable del patrón.",
      nullReason:
        obsWithViews.length < config.minComparableSample
          ? `Sin muestra comparable suficiente del patrón (${obsWithViews.length}/${config.minComparableSample} vídeos con visualizaciones verificadas).`
          : "Umbral de rendimiento viral del patrón pendiente de calibración histórica propia.",
    };
  } else if (obsWithViews.length < config.minComparableSample) {
    factorB = {
      factor: "B",
      label: "Replicabilidad viral del patrón narrativo",
      value: null,
      numerator: null,
      denominator: obsWithViews.length || null,
      windowDays,
      sampleSize: obsWithViews.length,
      source: activePlatformNames,
      thresholdRule: `views >= ${config.viralPatternMinViews} en muestra >= ${config.minComparableSample}`,
      nullReason: `Muestra comparable insuficiente (${obsWithViews.length}/${config.minComparableSample}).`,
    };
  } else {
    const viralCount = obsWithViews.filter(
      (obs) => (obs.metrics.views as number) >= config.viralPatternMinViews!,
    ).length;
    factorB = {
      factor: "B",
      label: "Replicabilidad viral del patrón narrativo",
      value: Number((viralCount / obsWithViews.length).toFixed(4)),
      numerator: viralCount,
      denominator: obsWithViews.length,
      windowDays,
      sampleSize: obsWithViews.length,
      source: activePlatformNames,
      thresholdRule: `views >= ${config.viralPatternMinViews} en muestra >= ${config.minComparableSample}`,
      nullReason: null,
    };
  }

  // Factor C: Plataformas con señal verificable / total de plataformas analizadas con cobertura utilizable
  const totalAnalyzedPlatforms = activePlatforms.length;
  const platformsWithSignal = activePlatforms.filter((p) => p.signalsMatched > 0).length;

  let factorC: ViralityFactorDetail;
  if (totalAnalyzedPlatforms === 0) {
    factorC = {
      factor: "C",
      label: "Cobertura multiplataforma con señal verificable",
      value: null,
      numerator: null,
      denominator: null,
      windowDays,
      sampleSize: 0,
      source: "YouTube Shorts · TikTok · Instagram Reels",
      thresholdRule: "plataformas_con_señal / plataformas_analizadas_con_cobertura",
      nullReason:
        "Ninguna plataforma social tiene conector activo con cobertura utilizable en esta ejecución (denominador ausente).",
    };
  } else {
    factorC = {
      factor: "C",
      label: "Cobertura multiplataforma con señal verificable",
      value: Number((platformsWithSignal / totalAnalyzedPlatforms).toFixed(4)),
      numerator: platformsWithSignal,
      denominator: totalAnalyzedPlatforms,
      windowDays,
      sampleSize: observations.length,
      source: activePlatformNames,
      thresholdRule: "plataformas_con_señal / plataformas_analizadas_con_cobertura",
      nullReason: null,
    };
  }

  // Factor D: Frecuencia de tasas comentarios/visualizaciones elevadas en publicaciones comparables (excluye < 500 comentarios)
  const eligibleForD = observations.filter(
    (obs) =>
      obs.metrics.comments !== null &&
      obs.metrics.comments >= config.minCommentsForD &&
      obs.metrics.views !== null &&
      obs.metrics.views > 0,
  );

  let factorD: ViralityFactorDetail;
  if (eligibleForD.length === 0) {
    factorD = {
      factor: "D",
      label: "Tasa de conversación elevada (≥ 500 comentarios)",
      value: null,
      numerator: null,
      denominator: null,
      windowDays,
      sampleSize: 0,
      source: activePlatformNames,
      thresholdRule: `Excluye publicaciones con < ${config.minCommentsForD} comentarios; requiere tasa comments/views elevada.`,
      nullReason: `Ninguna publicación observada supera el mínimo de ${config.minCommentsForD} comentarios verificados con visualizaciones válidas.`,
    };
  } else if (config.highCommentToViewRatio === null) {
    factorD = {
      factor: "D",
      label: "Tasa de conversación elevada (≥ 500 comentarios)",
      value: null,
      numerator: null,
      denominator: eligibleForD.length,
      windowDays,
      sampleSize: eligibleForD.length,
      source: activePlatformNames,
      thresholdRule: `comments >= ${config.minCommentsForD} & comments/views >= percentil histórico calibrado`,
      nullReason: `Se observaron ${eligibleForD.length} publicaciones con ≥ ${config.minCommentsForD} comentarios, pero falta umbral histórico calibrado de comments/views.`,
    };
  } else {
    const highConvCount = eligibleForD.filter(
      (obs) =>
        (obs.metrics.comments as number) / (obs.metrics.views as number) >=
        config.highCommentToViewRatio!,
    ).length;
    factorD = {
      factor: "D",
      label: "Tasa de conversación elevada (≥ 500 comentarios)",
      value: Number((highConvCount / eligibleForD.length).toFixed(4)),
      numerator: highConvCount,
      denominator: eligibleForD.length,
      windowDays,
      sampleSize: eligibleForD.length,
      source: activePlatformNames,
      thresholdRule: `comments >= ${config.minCommentsForD} & comments/views >= ${config.highCommentToViewRatio}`,
      nullReason: null,
    };
  }

  const score = scoreVirality({
    a: factorA.value,
    b: factorB.value,
    c: factorC.value,
    d: factorD.value,
  });

  const calibrated = Boolean(score !== null && config.calibratedWithHistoricalDataset);
  const statusNote =
    score === null
      ? "P(T) = null: faltan factores o umbrales verificables (nunca se sustituyen por cero). Un estado gris por falta de evidencia social no implica bajo potencial editorial."
      : calibrated
        ? "P(T) calculado con los cuatro factores verificados y calibración histórica activa."
        : "P(T) experimental en rango 0–1 (sin validación histórica propia; urgencia azul desactivada).";

  return {
    a: factorA,
    b: factorB,
    c: factorC,
    d: factorD,
    score,
    calibrated,
    statusNote,
  };
}
