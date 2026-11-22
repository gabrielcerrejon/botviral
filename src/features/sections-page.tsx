"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownToLine,
  Atom,
  BookOpenCheck,
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  FlaskConical,
  Languages,
  Pencil,
  RefreshCw,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  contentCategories,
  countWords,
  createPromptStages,
  MADRID_TIMEZONE,
  SCIENCE_SERIES_TITLE,
  type ContentCategory,
  type ContentLanguage,
  type ContentOpportunity,
  type EvidenceStatus,
  type RadarRunStatus,
} from "@/lib/content-opportunities";
import type { DailyRadarDocument } from "@/lib/science-radar";

const languageName: Record<ContentLanguage, string> = {
  es: "Español",
  en: "English (US)",
};

const radarStatusLabel: Record<RadarRunStatus, string> = {
  demo: "DEMO",
  real: "REAL",
  parcial: "PARCIAL",
  en_ejecucion: "EN EJECUCIÓN",
  fallida: "FALLIDA",
  evidencia_insuficiente: "EVIDENCIA INSUFICIENTE",
};

const evidenceStatusLabel: Record<EvidenceStatus, string> = {
  verificada: "EVIDENCIA VERIFICADA",
  parcial: "EVIDENCIA PARCIAL",
  evidencia_insuficiente: "EVIDENCIA INSUFICIENTE",
  demo: "DEMO",
};

function clampDuration(value: string | number, category: ContentCategory): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (category === "Ciencia") {
    if (parsed <= 15) return 15;
    if (parsed <= 30) return 30;
    return 45;
  }
  if (!Number.isFinite(parsed)) return 15;
  return Math.min(600, Math.max(15, Math.round(parsed)));
}

function formatMetricOrNull(val: number | null | undefined): string {
  if (val === null || val === undefined) return "null (no verificado)";
  return val.toLocaleString("es-ES");
}

export function SectionsPage({
  opportunities,
  initialCategory,
  selectedDateKey,
  availableDates,
  dailyRadarDoc,
  radarRunning,
  onSelectDate,
  onRunScienceRadar,
  onSave,
  notify,
}: {
  opportunities: ContentOpportunity[];
  initialCategory: ContentCategory;
  selectedDateKey: string;
  availableDates: string[];
  dailyRadarDoc: DailyRadarDocument | null;
  radarRunning: boolean;
  onSelectDate: (dateKey: string) => void;
  onRunScienceRadar: (dateKey: string) => Promise<void> | void;
  onSave: (item: ContentOpportunity) => void;
  notify: (message: string) => void;
}) {
  const [category, setCategory] = useState<ContentCategory>(initialCategory);
  const [language, setLanguage] = useState<ContentLanguage>("es");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [expandedEvidence, setExpandedEvidence] = useState<string | null>(null);
  const [showTrendInsights, setShowTrendInsights] = useState(false);
  const [editing, setEditing] = useState<ContentOpportunity | null>(null);

  useEffect(() => {
    setCategory(initialCategory);
    setExpanded(null);
    setExpandedEvidence(null);
  }, [initialCategory]);

  const filtered = useMemo(
    () =>
      opportunities.filter(
        (item) => item.category === category && item.language === language,
      ),
    [opportunities, category, language],
  );

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copiado.`);
    } catch {
      notify("El navegador no permitió copiar. Selecciona el texto manualmente.");
    }
  }

  const currentRadarStatus: RadarRunStatus = radarRunning
    ? "en_ejecucion"
    : dailyRadarDoc?.status ?? (filtered.some((i) => i.source === "api") ? "parcial" : "demo");

  const currentLangStatus: RadarRunStatus = radarRunning
    ? "en_ejecucion"
    : dailyRadarDoc?.languageStatus?.[language] ?? currentRadarStatus;

  return (
    <>
      <section className="page-title new-page-title">
        <div>
          <span className="eyebrow">
            {category === "Ciencia"
              ? `RADAR CIENTÍFICO DIARIO · ${SCIENCE_SERIES_TITLE[language].toUpperCase()}`
              : "IDEA QUE SE CONVIERTE EN GUION"}
          </span>
          <h1>
            Secciones<span className="title-period">.</span>
          </h1>
          <p className="subtitle">
            {category === "Ciencia"
              ? language === "es"
                ? "Serie «Cosas de listos para tu primera cita»: hasta 5 hallazgos científicos diarios verificables (Física, Matemáticas, Química y Biología) con prompts 9:16 de 15s para Google Flow."
                : "Series “Smart Things to Say on a First Date”: up to 5 daily verifiable science facts for US audiences with 15s 9:16 Google Flow prompts."
              : "Cinco oportunidades diarias en cada idioma para cada línea editorial."}
          </p>
        </div>
        <div className="date-stamp">
          <span>{selectedDateKey} · {MADRID_TIMEZONE.toUpperCase()}</span>
          <b>
            {String(filtered.length).padStart(2, "0")} <small>IDEAS</small>
          </b>
        </div>
      </section>

      <div className="section-filter-bar">
        <div className="category-tabs" role="tablist" aria-label="Sección de contenido">
          {contentCategories.map((item, i) => (
            <button
              type="button"
              key={item}
              role="tab"
              aria-selected={category === item}
              className={category === item ? "active" : ""}
              onClick={() => {
                setCategory(item);
                setExpanded(null);
                setExpandedEvidence(null);
              }}
            >
              <span>0{i + 1}</span>
              {item}
            </button>
          ))}
        </div>

        <div className="section-date-controls">
          <label className="radar-date-picker" aria-label="Fecha en Europe/Madrid">
            <Calendar size={14} />
            <input
              type="date"
              value={selectedDateKey}
              onChange={(event) => {
                if (event.target.value) onSelectDate(event.target.value);
              }}
            />
          </label>
          {availableDates.length > 1 && (
            <select
              className="radar-history-select"
              aria-label="Días anteriores guardados"
              value={selectedDateKey}
              onChange={(event) => onSelectDate(event.target.value)}
            >
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  Histórico · {d}
                </option>
              ))}
            </select>
          )}
          <div className="language-tabs" role="tablist" aria-label="Idioma">
            {(["es", "en"] as const).map((item) => (
              <button
                type="button"
                key={item}
                role="tab"
                aria-selected={language === item}
                className={language === item ? "active" : ""}
                onClick={() => {
                  setLanguage(item);
                  setExpanded(null);
                  setExpandedEvidence(null);
                }}
              >
                <Languages size={14} />
                {languageName[item]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {category === "Ciencia" && (
        <section className="science-radar-banner" aria-label="Estado del radar científico">
          <div className="science-radar-banner-top">
            <div className="science-radar-identity">
              <div className="science-radar-badges">
                <span className={`radar-status-pill radar-status-${currentRadarStatus}`}>
                  <Atom size={13} /> ESTADO GLOBAL: {radarStatusLabel[currentRadarStatus]}
                </span>
                <span className={`radar-status-pill radar-status-${currentLangStatus}`}>
                  {language.toUpperCase()}: {radarStatusLabel[currentLangStatus]}
                </span>
                <span className="radar-meta-pill">
                  <Clock size={12} /> 09:00 {MADRID_TIMEZONE}
                </span>
                <span className="radar-meta-pill">
                  VENTANA: {dailyRadarDoc?.researchWindow.days ?? 14}D (
                  {dailyRadarDoc?.researchWindow.startDate ?? "—"} →{" "}
                  {dailyRadarDoc?.researchWindow.endDate ?? selectedDateKey})
                </span>
              </div>
              <h2>
                {language === "es"
                  ? `Serie ES: «${SCIENCE_SERIES_TITLE.es}»`
                  : `US Series EN: “${SCIENCE_SERIES_TITLE.en}”`}
              </h2>
              <p>
                {currentRadarStatus === "demo"
                  ? "Mostrando semillas locales de demostración (sus puntuaciones no son observaciones reales). Ejecuta el radar para generar las 5 oportunidades verificadas en español y 5 en inglés con fuentes científicas primarias y desglose A×B×C×D."
                  : `Ejecución ${selectedDateKey} (${MADRID_TIMEZONE}) · Guardadas: ES ${dailyRadarDoc?.savedIdeasCount.es ?? filtered.length}/${dailyRadarDoc?.expectedIdeasCount.es ?? 5} · EN ${dailyRadarDoc?.savedIdeasCount.en ?? 5}/${dailyRadarDoc?.expectedIdeasCount.en ?? 5} · Generador: ${dailyRadarDoc?.generatorVersion ?? "v2.1"}`}
              </p>
            </div>

            <div className="science-radar-actions">
              <button
                type="button"
                className="button primary"
                disabled={radarRunning}
                onClick={() => void onRunScienceRadar(selectedDateKey)}
              >
                <RefreshCw size={14} className={radarRunning ? "spin-icon" : ""} />
                {radarRunning ? "Ejecutando radar (ES + EN)…" : "Ejecutar radar científico"}
              </button>
              <button
                type="button"
                className="button secondary compact"
                onClick={() => setShowTrendInsights((prev) => !prev)}
              >
                <FlaskConical size={13} />
                {showTrendInsights ? "Ocultar cobertura y reglas" : "Ver cobertura y reglas"}
              </button>
            </div>
          </div>

          <div className="science-platform-coverage-grid">
            {(["youtube", "tiktok", "instagram"] as const).map((platKey) => {
              const cov = dailyRadarDoc?.coverageByPlatform?.[platKey];
              const label =
                platKey === "youtube"
                  ? "YouTube Shorts"
                  : platKey === "tiktok"
                    ? "TikTok"
                    : "Instagram Reels";
              return (
                <div className="science-coverage-card" key={platKey}>
                  <div className="science-coverage-head">
                    <b>{label}</b>
                    <span
                      className={`coverage-badge ${cov?.usableCoverage ? "is-active" : "is-pending"}`}
                    >
                      {cov?.usableCoverage
                        ? `ACTIVA (${cov.recordsAnalyzed} vídeos)`
                        : cov?.configured
                          ? "SIN COBERTURA GLOBAL"
                          : "NO CONFIGURADA"}
                    </span>
                  </div>
                  <small>{cov?.detail ?? "Sin datos observados en esta fecha; métricas guardadas como null."}</small>
                </div>
              );
            })}
          </div>

          {dailyRadarDoc && (dailyRadarDoc.limitations.length > 0 || dailyRadarDoc.errors.length > 0) && (
            <div className="science-radar-notices">
              {dailyRadarDoc.errors.map((err, i) => (
                <div className="radar-notice is-error" key={`err-${i}`}>
                  <AlertCircle size={14} />
                  <span>{err}</span>
                </div>
              ))}
              {dailyRadarDoc.limitations.map((lim, i) => (
                <div className="radar-notice is-limitation" key={`lim-${i}`}>
                  <AlertCircle size={14} />
                  <span>{lim}</span>
                </div>
              ))}
            </div>
          )}

          {showTrendInsights && (
            <div className="science-trend-drawer">
              <div className="science-trend-col">
                <span className="eyebrow">VENTANA ANALIZADA (7–14 DÍAS)</span>
                <h4>Patrones de formato y saturación</h4>
                <ul>
                  {(dailyRadarDoc?.trendObservationsSummary?.hookFormats ?? []).map((h, i) => (
                    <li key={`hk-${i}`}>
                      <b>Gancho:</b> {h}
                    </li>
                  ))}
                  {(dailyRadarDoc?.trendObservationsSummary?.durationPatterns ?? []).map((d, i) => (
                    <li key={`dur-${i}`}>
                      <b>Duración:</b> {d}
                    </li>
                  ))}
                  {(dailyRadarDoc?.trendObservationsSummary?.saturatedTopics ?? []).map((s, i) => (
                    <li key={`sat-${i}`}>
                      <b>Evitar (saturado/mito):</b> {s}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="science-trend-col">
                <span className="eyebrow">PROGRAMACIÓN AUTOMÁTICA · 09:00 EUROPE/MADRID</span>
                <h4>Endpoint de servidor y requisitos</h4>
                <p>
                  Ruta implementada: <code>GET/POST /api/cron/science-radar</code> (con guardia DST CET/CEST para las{" "}
                  <b>09:00 Europe/Madrid</b> e idempotencia por fecha <code>users/&#123;uid&#125;/dailyOpportunities/&#123;YYYY-MM-DD&#125;/items/&#123;science-es-01..05&#125;</code>).
                </p>
                <p>
                  Para activar la ejecución desatendida en la nube sin navegador abierto:
                  configura <code>CRON_SECRET</code>, <code>RADAR_TARGET_UIDS</code> y las credenciales{" "}
                  <code>FIREBASE_PROJECT_ID</code> / <code>FIREBASE_CLIENT_EMAIL</code> / <code>FIREBASE_PRIVATE_KEY</code> en Vercel, además de crear la base de datos Firestore <code>(default)</code> en Firebase Console.
                </p>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="opportunities-list-head">
        <span>
          OPORTUNIDADES / {category.toUpperCase()} / {language.toUpperCase()} / {selectedDateKey}
        </span>
        <span>
          01—{String(filtered.length).padStart(2, "0")} ·{" "}
          {category === "Ciencia" ? "15 / 30 / 45 SEC · FLOW 9:16" : "60 SEC"} · {filtered.length} RESULTADOS
        </span>
      </div>

      <div className="new-opportunity-list">
        {filtered.map((item, index) => {
          const isScience = item.category === "Ciencia";
          const hasValidScore =
            typeof item.viralityScore === "number" && Number.isFinite(item.viralityScore);
          const displayPercentage = hasValidScore
            ? (item.viralityScore! * 100).toFixed(1)
            : null;
          const itemRadarState: RadarRunStatus =
            item.radarStatus ?? (item.source === "api" ? "parcial" : "demo");
          const itemEvState: EvidenceStatus =
            item.evidenceStatus ?? (item.source === "api" ? "verificada" : "demo");

          return (
            <article
              className={`new-opportunity ${expanded === item.id ? "is-expanded" : ""}`}
              key={item.id}
            >
              <div className="new-opportunity-top">
                <div className="new-opportunity-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="new-opportunity-title">
                  <div className="opportunity-meta">
                    <span>{category.toUpperCase()}</span>
                    {item.scienceBranch && (
                      <>
                        <i /> <span className="branch-tag">{item.scienceBranch.toUpperCase()}</span>
                      </>
                    )}
                    <i /> <span>{language === "es" ? "ESPAÑOL" : "ENGLISH (US)"}</span>
                    <i /> <span>{item.durationSeconds} SEC ({item.promptStages.length} CLIPS)</span>
                    {isScience && (
                      <>
                        <i />
                        <span className={`radar-inline-tag state-${itemRadarState}`}>
                          {radarStatusLabel[itemRadarState]}
                        </span>
                        <span className={`evidence-inline-tag ev-${itemEvState}`}>
                          {evidenceStatusLabel[itemEvState]}
                        </span>
                      </>
                    )}
                  </div>
                  {item.seriesTitle && (
                    <div className="opportunity-series-kicker">{item.seriesTitle}</div>
                  )}
                  <h2>{item.title}</h2>
                  <p className="opportunity-hook">{item.hook}</p>
                </div>

                <div
                  className={`virality-meter ${
                    isScience
                      ? hasValidScore
                        ? item.viralityCalibrated
                          ? "is-calibrated"
                          : "is-experimental"
                        : "is-uncalibrated-null"
                      : ""
                  }`}
                >
                  {isScience ? (
                    <>
                      <span>
                        P(T) A×B×C×D{" "}
                        <sup>
                          {hasValidScore
                            ? item.viralityCalibrated
                              ? "CALIBRADO"
                              : "EXP"
                            : "NULL"}
                        </sup>
                      </span>
                      <b>
                        {displayPercentage !== null ? (
                          <>
                            {displayPercentage}
                            <small>%</small>
                          </>
                        ) : (
                          <>
                            —<small> sin score</small>
                          </>
                        )}
                      </b>
                      <div>
                        <i
                          style={{
                            width:
                              displayPercentage !== null
                                ? `${Math.min(100, Number(displayPercentage))}%`
                                : "0%",
                          }}
                        />
                      </div>
                      <small className="virality-micro-reason">
                        {hasValidScore
                          ? `Score 0–1: ${item.viralityScore!.toFixed(4)} (${item.viralityCalibrated ? "calibrado" : "sin calibración histórica"})`
                          : "Factores sociales = null (nunca 0 · gris ≠ bajo potencial)"}
                      </small>
                    </>
                  ) : (
                    <>
                      <span>
                        VIRALIDAD <sup>DEMO</sup>
                      </span>
                      <b>
                        {item.viralityProbability || "—"}
                        <small>{item.viralityProbability ? "%" : ""}</small>
                      </b>
                      <div>
                        <i style={{ width: `${item.viralityProbability || 0}%` }} />
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="new-opportunity-caption">
                <span>CAPTION ({language === "es" ? "ESPAÑOL" : "US ENGLISH"})</span>
                <p>{item.caption}</p>
              </div>

              {isScience && (item.confidenceLabel || item.coverageSummary) && (
                <div className="science-quick-summary">
                  <span>
                    <ShieldCheck size={13} /> <b>Confianza:</b>{" "}
                    {item.confidenceLabel ?? "Pendiente"}
                  </span>
                  <span>
                    <b>Cobertura:</b> {item.coverageSummary ?? "Sin datos"}
                  </span>
                  {item.capturedAt && (
                    <span>
                      <b>Capturado (UTC):</b> {item.capturedAt.slice(0, 19).replace("T", " ")}Z
                    </span>
                  )}
                </div>
              )}

              <div className="new-opportunity-actions">
                <button type="button" onClick={() => copy(item.caption, "Caption")}>
                  <Copy size={13} /> Copiar caption
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                >
                  <span className="stage-action-count">{item.promptStages.length} CLIPS · 15S</span>
                  {expanded === item.id ? "Ocultar prompts Flow" : "Ver prompts Flow"}
                  <ChevronDown size={14} />
                </button>
                {isScience && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEvidence(expandedEvidence === item.id ? null : item.id)
                    }
                  >
                    <BookOpenCheck size={13} />
                    <span>{item.sources?.length ?? 0} FUENTES</span>
                    {expandedEvidence === item.id
                      ? "Ocultar evidencia y A×B×C×D"
                      : "Evidencia, fuentes y A×B×C×D"}
                    <ChevronDown size={14} />
                  </button>
                )}
                <button type="button" onClick={() => setEditing(item)}>
                  <Pencil size={13} /> Editar
                </button>
                <span
                  className={`status-tag status-${item.status
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {item.status}
                </span>
              </div>

              {isScience && expandedEvidence === item.id && (
                <div className="science-evidence-panel">
                  {item.scientificEvidence ? (
                    <div className="science-veracity-grid">
                      <div className="veracity-card is-fact">
                        <span className="eyebrow">01 · DATO COMPROBADO (EVIDENCIA PRIMARIA)</span>
                        <p>{item.scientificEvidence.verifiedFact}</p>
                      </div>
                      <div className="veracity-card is-editorial">
                        <span className="eyebrow">02 · INTERPRETACIÓN EDITORIAL ({item.seriesTitle})</span>
                        <p>{item.scientificEvidence.editorialInterpretation}</p>
                      </div>
                      <div className="veracity-card is-hypothesis">
                        <span className="eyebrow">03 · HIPÓTESIS Y LÍMITE EXPERIMENTAL</span>
                        <p>{item.scientificEvidence.hypothesis}</p>
                      </div>
                    </div>
                  ) : (
                    <p className="micro-note">
                      Esta tarjeta es una semilla de demostración local. Pulsa «Ejecutar radar científico» arriba para cargar el desglose de dato comprobado, interpretación editorial, hipótesis y fuentes verificadas.
                    </p>
                  )}

                  <div className="science-sources-block">
                    <div className="prompt-stage-heading">
                      <div>
                        <span className="eyebrow">FUENTES VERIFICABLES Y MÉTRICAS OBSERVADAS</span>
                        <h3>Fuentes científicas, institucionales y señales ({item.sources?.length ?? 0})</h3>
                      </div>
                    </div>
                    {item.sources && item.sources.length > 0 ? (
                      <div className="science-sources-list">
                        {item.sources.map((src) => (
                          <div className="science-source-item" key={src.id}>
                            <div className="science-source-main">
                              <div className="science-source-badges">
                                <span className={`source-kind-pill kind-${src.kind}`}>
                                  {src.kind === "scientific"
                                    ? "PUBLICACIÓN CIENTÍFICA"
                                    : src.kind === "institutional"
                                      ? "ORGANISMO / UNIVERSIDAD"
                                      : "SEÑAL SOCIAL"}
                                </span>
                                <span>{src.publisher}</span>
                                <span>· {src.platform}</span>
                                {src.publishedAt && <span>· Publicado: {src.publishedAt}</span>}
                                <span>· Consultado: {src.observedAt.slice(0, 10)}</span>
                              </div>
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="science-source-link"
                              >
                                {src.title} <ExternalLink size={12} />
                              </a>
                            </div>
                            <div className="science-source-metrics">
                              <span>
                                <b>Views:</b> {formatMetricOrNull(src.metrics.views)}
                              </span>
                              <span>
                                <b>Comments:</b> {formatMetricOrNull(src.metrics.comments)}
                              </span>
                              <span>
                                <b>Likes:</b> {formatMetricOrNull(src.metrics.likes)}
                              </span>
                              <span>
                                <b>Shares:</b> {formatMetricOrNull(src.metrics.shares)}
                              </span>
                              <span>
                                <b>Followers:</b> {formatMetricOrNull(src.metrics.followers)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="micro-note">
                        Sin fuentes cargadas en modo semilla demo. Ejecuta el radar científico para poblar las citas primarias verificadas.
                      </p>
                    )}
                  </div>

                  {item.viralityFactors && (
                    <div className="science-factors-block">
                      <div className="prompt-stage-heading">
                        <div>
                          <span className="eyebrow">DESGLOSE DE VIRALIDAD · P(T) = A × B × C × D</span>
                          <h3>Factores observados, numeradores, denominadores y motivos de null</h3>
                        </div>
                      </div>
                      <div className="science-factors-grid">
                        {(["a", "b", "c", "d"] as const).map((fKey) => {
                          const f = item.viralityFactors![fKey];
                          return (
                            <div
                              className={`science-factor-card ${f.value === null ? "is-null" : "is-valid"}`}
                              key={f.factor}
                            >
                              <div className="science-factor-top">
                                <b>FACTOR {f.factor}</b>
                                <span>
                                  {f.value !== null ? f.value.toFixed(4) : "null"}
                                </span>
                              </div>
                              <p className="factor-label">{f.label}</p>
                              <div className="factor-meta-list">
                                <span>
                                  <b>Num / Den:</b>{" "}
                                  {f.numerator !== null ? f.numerator : "null"} /{" "}
                                  {f.denominator !== null ? f.denominator : "null"}
                                </span>
                                <span>
                                  <b>Ventana / Muestra:</b> {f.windowDays}d · n={f.sampleSize}
                                </span>
                                <span>
                                  <b>Fuente:</b> {f.source}
                                </span>
                                <span>
                                  <b>Regla:</b> {f.thresholdRule}
                                </span>
                              </div>
                              {f.nullReason && (
                                <div className="factor-null-reason">
                                  <b>Motivo de null:</b> {f.nullReason}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {expanded === item.id && (
                <div className="prompt-stage-list">
                  <div className="prompt-stage-heading">
                    <div>
                      <span className="eyebrow">
                        STORYBOARD GOOGLE FLOW / {item.durationSeconds} SEC · {item.promptStages.length} CLIPS DE 15S · VERTICAL 9:16
                      </span>
                      <h3>Prompts autónomos por clip (con STYLE ANCHOR idéntico y continuidad)</h3>
                    </div>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() =>
                        copy(
                          item.promptStages
                            .map(
                              (stage) =>
                                `=== CLIP ${String(stage.index).padStart(2, "0")} (${String(stage.startSeconds).padStart(2, "0")}–${String(stage.endSeconds).padStart(2, "0")}s) ===\n${stage.prompt}`,
                            )
                            .join("\n\n"),
                          "Storyboard completo",
                        )
                      }
                    >
                      <Copy size={13} /> Copiar storyboard
                    </button>
                  </div>

                  {item.promptStages.map((stage) => {
                    const voWords =
                      stage.voiceoverWordCount ?? countWords(stage.voiceover ?? "");
                    return (
                      <div className="prompt-stage" key={stage.index}>
                        <div className="prompt-stage-time">
                          <b>CLIP {String(stage.index).padStart(2, "0")}</b>
                          <span>
                            {String(stage.startSeconds).padStart(2, "0")}—
                            {String(stage.endSeconds).padStart(2, "0")}s
                          </span>
                          {voWords > 0 && (
                            <small className="vo-word-pill">{voWords}/40 pal. VO</small>
                          )}
                        </div>
                        <div className="prompt-stage-body">
                          <pre className="flow-prompt-pre">{stage.prompt}</pre>
                        </div>
                        <button
                          type="button"
                          aria-label={`Copiar prompt ${stage.index}`}
                          onClick={() => copy(stage.prompt, `Clip ${stage.index} para Google Flow`)}
                        >
                          <Copy size={13} />
                        </button>
                      </div>
                    );
                  })}
                  <p className="micro-note">
                    Cada clip dura exactamente 15 segundos en formato vertical 9:16 sin marcas de agua, repite idéntico el bloque STYLE ANCHOR y mantiene el orden: STYLE ANCHOR → SHOT LIST → VOICEOVER (≤ 40 palabras) → ON-SCREEN SUBTITLES → AUDIO → TECHNICAL.
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="demo-note">
        <span className="demo-dot" />{" "}
        {category === "Ciencia"
          ? currentRadarStatus === "demo"
            ? "SEMILLAS DEMO EN CIENCIA"
            : `RADAR CIENTÍFICO (${radarStatusLabel[currentRadarStatus]})`
          : "EJEMPLOS LOCALES"}{" "}
        <span>
          {category === "Ciencia"
            ? "Los datos ausentes o métricas sociales no verificadas se guardan siempre como null (nunca como 0). Estas propuestas requieren revisión humana antes de producir o publicar."
            : "El potencial viral aún no está calculado con publicaciones reales; se reemplazará por señales observadas al conectar las APIs."}
        </span>
      </div>

      {editing && (
        <OpportunityEditor
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(updated) => {
            onSave(updated);
            setEditing(null);
            notify("Oportunidad guardada.");
          }}
        />
      )}
    </>
  );
}

function OpportunityEditor({
  item,
  onClose,
  onSave,
}: {
  item: ContentOpportunity;
  onClose: () => void;
  onSave: (item: ContentOpportunity) => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [caption, setCaption] = useState(item.caption);
  const [duration, setDuration] = useState(String(item.durationSeconds));
  const [stages, setStages] = useState(item.promptStages);
  const [status, setStatus] = useState(item.status);
  const durationSeconds = clampDuration(duration, item.category);
  const stageCount = Math.ceil(durationSeconds / 15);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function adjustDuration(value: string) {
    setDuration(value);
    const seconds = clampDuration(value, item.category);
    const templates = createPromptStages(`${title}: ${caption}`, seconds, item.language);
    setStages((prev) =>
      templates.map((stage, index) => ({
        ...stage,
        prompt: prev[index]?.prompt ?? stage.prompt,
      })),
    );
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    onSave({
      ...item,
      title: trimmedTitle,
      caption,
      durationSeconds,
      promptStages: stages,
      status,
    });
  }

  return (
    <div
      className="modal-backdrop new-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        className="new-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="opportunity-editor-title"
        onSubmit={handleSubmit}
      >
        <div className="new-editor-head">
          <div>
            <span className="eyebrow">EDITAR / {item.category.toUpperCase()}</span>
            <h2 id="opportunity-editor-title">
              Oportunidad <span>#{item.id}</span>
            </h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
            <X size={17} />
          </button>
        </div>
        <label>
          Título
          <input
            value={title}
            maxLength={200}
            required
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label>
          Caption
          <textarea
            rows={4}
            maxLength={2200}
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
          />
        </label>
        <div className="editor-row">
          <label>
            Duración del vídeo
            {item.category === "Ciencia" ? (
              <select value={String(durationSeconds)} onChange={(event) => adjustDuration(event.target.value)}>
                <option value="15">15 segundos (1 clip Flow)</option>
                <option value="30">30 segundos (2 clips Flow)</option>
                <option value="45">45 segundos (3 clips Flow)</option>
              </select>
            ) : (
              <input
                type="number"
                min="15"
                max="600"
                step="1"
                required
                value={duration}
                onChange={(event) => adjustDuration(event.target.value)}
              />
            )}
          </label>
          <label>
            Estado
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as ContentOpportunity["status"])}
            >
              <option>Nueva</option>
              <option>En producción</option>
              <option>Publicada</option>
            </select>
          </label>
        </div>
        <div className="editor-stage-count">
          <ArrowDownToLine size={14} />
          <span>{stageCount} prompts · 15 segundos por etapa</span>
          <small>Duración total: {durationSeconds}s</small>
        </div>
        <div className="editor-prompts">
          {stages.map((stage, index) => (
            <label key={stage.index}>
              <span>
                CLIP {String(stage.index).padStart(2, "0")} · {stage.startSeconds}–{stage.endSeconds}s
              </span>
              <textarea
                rows={6}
                value={stage.prompt}
                onChange={(event) =>
                  setStages((all) =>
                    all.map((current, i) =>
                      i === index ? { ...current, prompt: event.target.value } : current,
                    ),
                  )
                }
              />
            </label>
          ))}
        </div>
        <div className="new-editor-foot">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="button primary">
            <Save size={14} /> Guardar cambios
          </button>
        </div>
      </form>
    </div>
  );
}
