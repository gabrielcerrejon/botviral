"use client";

import { useState } from "react";
import { AlertTriangle, ArrowUpRight, Eye, Link2, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logos";
import {
  formatCompactNumber,
  type AccountMetricRow,
  type ApiGuideKey,
  type SectionMetricRow,
} from "@/lib/analytics-guides";
import type { ContentCategory, ContentOpportunity } from "@/lib/content-opportunities";
import { firestorePaths, type AnalyticsTimePoint, type SocialPlatform } from "@/lib/firebase-schema";

const seriesConfig: { key: SocialPlatform; label: string; color: string }[] = [
  { key: "youtube", label: "YouTube", color: "#FF0000" },
  { key: "tiktok", label: "TikTok", color: "#06B6D4" },
  { key: "instagram", label: "Instagram", color: "#DD2A7B" },
];

export function ViewsEvolutionChart({
  series,
  selectedPlatform,
  hasLiveStats,
  previewMode,
  missingPlatforms,
  onEnablePreview,
  onJumpToTutorials,
}: {
  series: AnalyticsTimePoint[];
  selectedPlatform: SocialPlatform | "all";
  hasLiveStats: boolean;
  previewMode: boolean;
  missingPlatforms: string[];
  onEnablePreview: () => void;
  onJumpToTutorials: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const showSeries = hasLiveStats || previewMode;

  const width = 720;
  const height = 240;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const visiblePlatforms = seriesConfig.filter(
    (item) => selectedPlatform === "all" || selectedPlatform === item.key,
  );

  const allValues = showSeries
    ? series.flatMap((point) =>
        visiblePlatforms
          .map((item) => point[item.key])
          .filter((val): val is number => typeof val === "number" && Number.isFinite(val)),
      )
    : [];
  const maxVal = Math.max(100, ...allValues);

  const getX = (index: number) =>
    series.length <= 1 ? padL + chartW / 2 : padL + (index / (series.length - 1)) * chartW;
  const getY = (val: number) => padT + chartH - (val / maxVal) * chartH;

  const resolvedIndex =
    activeIndex !== null && activeIndex >= 0 && activeIndex < series.length
      ? activeIndex
      : series.length - 1;
  const activePoint = series[resolvedIndex];

  const tickIndexes = series.length <= 7
    ? series.map((_, i) => i)
    : [0, Math.floor((series.length - 1) / 3), Math.floor(((series.length - 1) * 2) / 3), series.length - 1];

  return (
    <section className="analytics-card">
      <div className="analytics-card-head">
        <div>
          <span className="eyebrow">EVOLUCIÓN TEMPORAL DE VISUALIZACIONES</span>
          <h2>Visitas a lo largo del tiempo</h2>
        </div>
        <div className="analytics-badges">
          {previewMode ? (
            <span className="status-pill-warn">VISTA PREVIA · SIMULACIÓN</span>
          ) : hasLiveStats ? (
            <span className="status-pill-ok">API EN VIVO</span>
          ) : (
            <span className="status-pill-missing">FALTA CONEXIÓN API</span>
          )}
        </div>
      </div>

      {showSeries && activePoint && (
        <div className="evolution-readout" aria-live="polite">
          <span>{activePoint.date}</span>
          <div className="evolution-readout-metrics">
            {visiblePlatforms.map((item) => (
              <strong key={item.key}>
                <i style={{ background: item.color }} />
                {item.label}: {formatCompactNumber(activePoint[item.key])}
              </strong>
            ))}
          </div>
        </div>
      )}

      <div className="evolution-chart-wrap">
        <svg viewBox={`0 0 ${width} ${height}`} className="evolution-svg" role="img" aria-label="Gráfico de evolución de visitas por plataforma">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padT + chartH * (1 - ratio);
            const labelVal = showSeries ? formatCompactNumber(Math.round(maxVal * ratio)) : "—";
            return (
              <g key={ratio}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#d8d6cf"
                  strokeDasharray={ratio === 0 ? undefined : "4 4"}
                  strokeWidth="1"
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" className="evolution-axis-label">
                  {labelVal}
                </text>
              </g>
            );
          })}

          {tickIndexes.map((idx) => {
            const point = series[idx];
            if (!point) return null;
            return (
              <text key={point.date} x={getX(idx)} y={height - 10} textAnchor="middle" className="evolution-axis-label">
                {point.label}
              </text>
            );
          })}

          {showSeries &&
            visiblePlatforms.map((item) => {
              const coords = series
                .map((point, index) => {
                  const val = point[item.key];
                  return val === null ? null : { index, x: getX(index), y: getY(val), val };
                })
                .filter((pt): pt is { index: number; x: number; y: number; val: number } => pt !== null);

              if (!coords.length) return null;

              const linePath = coords.map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(" ");
              const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(padT + chartH).toFixed(1)} L${coords[0].x.toFixed(1)},${(padT + chartH).toFixed(1)} Z`;

              return (
                <g key={item.key}>
                  <path d={areaPath} fill={item.color} fillOpacity="0.08" />
                  <path d={linePath} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {coords.map((pt) => (
                    <circle
                      key={`${item.key}-${pt.index}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={resolvedIndex === pt.index ? 5 : 3}
                      fill={resolvedIndex === pt.index ? item.color : "#fcfbf8"}
                      stroke={item.color}
                      strokeWidth="2"
                      className="evolution-dot"
                      onMouseEnter={() => setActiveIndex(pt.index)}
                      onClick={() => setActiveIndex(pt.index)}
                    />
                  ))}
                </g>
              );
            })}
        </svg>

        {!showSeries && (
          <div className="evolution-overlay">
            <AlertTriangle size={20} />
            <strong>Falta conexión con las APIs de estadísticas</strong>
            <p>
              No hay datos reales porque faltan las claves servidor de{" "}
              {missingPlatforms.join(", ")}. Conéctalas en tu entorno o prueba la vista previa.
            </p>
            <div className="evolution-overlay-actions">
              <button type="button" className="button primary compact" onClick={onJumpToTutorials}>
                <Link2 size={14} /> Ver tutorial de conexión
              </button>
              <button type="button" className="button secondary compact" onClick={onEnablePreview}>
                <Eye size={14} /> Previsualizar con ejemplo
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="evolution-legend">
        {visiblePlatforms.map((item) => (
          <span key={item.key}>
            <i style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
        <span className="evolution-legend-note">
          {previewMode ? "Datos simulados para validar filtros y escalas" : hasLiveStats ? "Datos reales capturados" : "En espera de APIs"}
        </span>
      </div>
    </section>
  );
}

export function ViewsByAppGrid({
  byApp,
  configuredMap,
  previewMode,
  onSelectTutorial,
}: {
  byApp: Record<SocialPlatform, number>;
  configuredMap: Record<SocialPlatform, boolean>;
  previewMode: boolean;
  onSelectTutorial: (key: ApiGuideKey) => void;
}) {
  const maxViews = Math.max(1, byApp.youtube, byApp.tiktok, byApp.instagram);

  return (
    <section className="analytics-section-block">
      <div className="section-heading">
        <div>
          <span className="eyebrow">DESGLOSE POR APLICACIÓN</span>
          <h2>Visitas por plataforma</h2>
        </div>
        <span className="section-index">03 APPS</span>
      </div>

      <div className="app-metrics-grid">
        {seriesConfig.map(({ key, label, color }) => {
          const isConnected = configuredMap[key];
          const canShowValue = isConnected || previewMode;
          const views = byApp[key];
          const pct = canShowValue ? Math.max(8, Math.round((views / maxViews) * 100)) : 0;

          return (
            <article className="app-metric-card" key={key}>
              <div className="app-metric-top">
                <BrandLogo brand={key} size="sm" />
                <div>
                  <b>{label}</b>
                  <span className={isConnected ? "api-state ok" : "api-state missing"}>
                    {isConnected ? "API conectada" : "Falta conexión"}
                  </span>
                </div>
              </div>

              <div className="app-metric-value">
                <b>{canShowValue ? formatCompactNumber(views) : "Sin API"}</b>
                <small>
                  {isConnected
                    ? "Visitas en el periodo"
                    : previewMode
                      ? "Vista previa de ejemplo"
                      : "Conecta la API para leer visitas"}
                </small>
              </div>

              <div className="app-metric-bar">
                <i style={{ width: `${pct}%`, background: color }} />
              </div>

              <div className="app-metric-foot">
                <button type="button" className="text-action" onClick={() => onSelectTutorial(key)}>
                  {isConnected ? "Ver guía API" : "Cómo conectar API"} <ArrowUpRight size={13} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function ViewsByAccountTable({
  userId,
  rows,
  configuredMap,
  previewMode,
  onOpenProfile,
}: {
  userId: string;
  rows: AccountMetricRow[];
  configuredMap: Record<SocialPlatform, boolean>;
  previewMode: boolean;
  onOpenProfile: () => void;
}) {
  return (
    <section className="analytics-card">
      <div className="analytics-card-head">
        <div>
          <span className="eyebrow">CUENTAS CONFIGURADAS · FIRESTORE READY</span>
          <h2>Visitas por cuenta</h2>
        </div>
        <button type="button" className="button secondary compact" onClick={onOpenProfile}>
          Editar cuentas en Profile
        </button>
      </div>

      <div className="account-metrics-list">
        {rows.map(({ account, views, growthPct }) => {
          const isConnected = configuredMap[account.platform];
          const showMetric = isConnected || previewMode;
          return (
            <div className="account-metric-row" key={account.id}>
              <BrandLogo brand={account.platform} size="sm" />
              <div className="account-metric-main">
                <div className="account-metric-title">
                  <b>{account.label}</b>
                  <span className="section-pill">{account.section}</span>
                </div>
                <small>
                  {account.handle ? account.handle : "Sin @handle asociado en Profile"} ·{" "}
                  <code>{firestorePaths.socialAccountDoc(userId, account.id)}</code>
                </small>
              </div>
              <div className="account-metric-stat">
                <b>{showMetric ? formatCompactNumber(views) : "Falta API"}</b>
                <span>
                  {showMetric && growthPct !== null
                    ? `+${growthPct}% ${previewMode && !isConnected ? "(ejemplo)" : ""}`
                    : "Pendiente de conexión"}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function ViewsBySectionChart({
  rows,
  opportunities,
  hasLiveStats,
  previewMode,
}: {
  rows: SectionMetricRow[];
  opportunities: ContentOpportunity[];
  hasLiveStats: boolean;
  previewMode: boolean;
}) {
  const showBars = hasLiveStats || previewMode;
  const maxSectionTotal = Math.max(1, ...rows.map((r) => r.total ?? 0));

  return (
    <section className="analytics-card">
      <div className="analytics-card-head">
        <div>
          <span className="eyebrow">RENDIMIENTO POR CANAL EDITORIAL</span>
          <h2>Visitas por sección</h2>
        </div>
        <span className="section-index">{rows.length} SECCIONES</span>
      </div>

      <div className="section-stacked-list">
        {rows.map((row, index) => {
          const opps = opportunities.filter((item) => item.category === row.section);
          const esCount = opps.filter((item) => item.language === "es").length;
          const enCount = opps.filter((item) => item.language === "en").length;
          const total = row.total ?? 0;

          const ytPct = showBars && total > 0 ? Math.round(((row.youtube ?? 0) / maxSectionTotal) * 100) : 0;
          const ttPct = showBars && total > 0 ? Math.round(((row.tiktok ?? 0) / maxSectionTotal) * 100) : 0;
          const igPct = showBars && total > 0 ? Math.round(((row.instagram ?? 0) / maxSectionTotal) * 100) : 0;

          return (
            <div className="section-stacked-row" key={row.section}>
              <div className="section-stacked-head">
                <div>
                  <span className="statistics-row-index">0{index + 1}</span>
                  <b>{row.section}</b>
                  <small>
                    {opps.length} ideas · ES {esCount} / EN {enCount}
                  </small>
                </div>
                <strong className="section-stacked-total">
                  {showBars ? `${formatCompactNumber(total)} visitas` : "Falta conexión API"}
                </strong>
              </div>

              <div className="section-stacked-bar" aria-label={`Distribución de visitas en ${row.section}`}>
                {showBars ? (
                  <>
                    <i style={{ width: `${ytPct}%`, background: "#FF0000" }} title={`YouTube: ${formatCompactNumber(row.youtube)}`} />
                    <i style={{ width: `${ttPct}%`, background: "#06B6D4" }} title={`TikTok: ${formatCompactNumber(row.tiktok)}`} />
                    <i style={{ width: `${igPct}%`, background: "#DD2A7B" }} title={`Instagram: ${formatCompactNumber(row.instagram)}`} />
                  </>
                ) : (
                  <span className="section-stacked-empty">
                    <Sparkles size={12} /> Conecta YouTube, TikTok o Instagram para graficar visitas reales
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
