"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, Eye, EyeOff, Link2 } from "lucide-react";
import {
  ViewsByAccountTable,
  ViewsByAppGrid,
  ViewsBySectionChart,
  ViewsEvolutionChart,
} from "@/components/analytics/analytics-charts";
import { BrandLogo } from "@/components/ui/brand-logos";
import {
  apiConnectionGuides,
  buildPreviewAnalytics,
  type ApiGuideKey,
  type TimeWindowDays,
} from "@/lib/analytics-guides";
import type { AppSection, UserSettings } from "@/lib/app-types";
import { contentCategories, type ContentCategory, type ContentOpportunity } from "@/lib/content-opportunities";
import type { SocialPlatform } from "@/lib/firebase-schema";

type IntegrationStatusItem = {
  key: string;
  name: string;
  kind: string;
  configured: boolean;
};

const timeWindows: TimeWindowDays[] = [7, 14, 30, 90];

export function StatisticsPage({
  opportunities,
  settings,
  go,
  notify,
}: {
  opportunities: ContentOpportunity[];
  settings: UserSettings;
  go: (page: AppSection, category?: ContentCategory) => void;
  notify: (message: string) => void;
}) {
  const [integrations, setIntegrations] = useState<IntegrationStatusItem[]>([]);
  const [checked, setChecked] = useState(false);
  const [days, setDays] = useState<TimeWindowDays>(30);
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | "all">("all");
  const [sectionFilter, setSectionFilter] = useState<ContentCategory | "all">("all");
  const [accountFilter, setAccountFilter] = useState<string>("all");
  const [previewMode, setPreviewMode] = useState(false);
  const [activeGuide, setActiveGuide] = useState<ApiGuideKey>("youtube");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/integrations", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { integrations?: IntegrationStatusItem[] } | null) => {
        if (cancelled) return;
        if (Array.isArray(data?.integrations)) {
          setIntegrations(data.integrations);
        }
        setChecked(true);
      })
      .catch(() => {
        if (!cancelled) setChecked(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const configuredByKey = useMemo(
    () => new Map(integrations.map((item) => [item.key, item.configured])),
    [integrations],
  );

  const statsConfiguredMap: Record<SocialPlatform, boolean> = {
    youtube: Boolean(configuredByKey.get("youtube")),
    tiktok: Boolean(configuredByKey.get("tiktok")),
    instagram: Boolean(configuredByKey.get("instagram") && configuredByKey.get("meta")),
  };

  const missingStatsPlatforms: string[] = [];
  if (!statsConfiguredMap.youtube) missingStatsPlatforms.push("YouTube Data API");
  if (!statsConfiguredMap.tiktok) missingStatsPlatforms.push("TikTok API");
  if (!statsConfiguredMap.instagram) missingStatsPlatforms.push("Instagram Graph API");

  const hasAnyStatsApi =
    statsConfiguredMap.youtube || statsConfiguredMap.tiktok || statsConfiguredMap.instagram;
  const firestoreReady = Boolean(configuredByKey.get("firestore"));
  const aiBotReady = Boolean(configuredByKey.get("aiBot") || configuredByKey.get("gemini"));
  const activeProvidersCount = integrations.filter((item) => item.configured).length;

  const accountOptions = useMemo(
    () =>
      settings.socialAccounts.filter((acc) => {
        if (platformFilter !== "all" && acc.platform !== platformFilter) return false;
        if (sectionFilter !== "all" && acc.section !== sectionFilter) return false;
        return true;
      }),
    [settings.socialAccounts, platformFilter, sectionFilter],
  );

  const effectiveAccountFilter =
    accountFilter !== "all" && accountOptions.some((acc) => acc.id === accountFilter)
      ? accountFilter
      : "all";

  const dataset = useMemo(
    () =>
      buildPreviewAnalytics(settings, days, {
        platform: platformFilter,
        section: sectionFilter,
        accountId: effectiveAccountFilter,
      }),
    [settings, days, platformFilter, sectionFilter, effectiveAccountFilter],
  );

  const currentGuide =
    apiConnectionGuides.find((guide) => guide.key === activeGuide) ?? apiConnectionGuides[0];

  function guideStatus(key: ApiGuideKey): boolean {
    if (key === "youtube") return statsConfiguredMap.youtube;
    if (key === "tiktok") return statsConfiguredMap.tiktok;
    if (key === "instagram") return statsConfiguredMap.instagram;
    if (key === "firestore") return firestoreReady;
    return aiBotReady;
  }

  function jumpToGuide(key: ApiGuideKey) {
    setActiveGuide(key);
    document.getElementById("api-tutorials")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function copyEnvVars(vars: string[]) {
    const text = vars.map((name) => `${name}=`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      notify("Variables de entorno copiadas.");
    } catch {
      notify("No se pudo copiar automáticamente; copia las variables manualmente.");
    }
  }

  return <>
    <section className="page-title new-page-title">
      <div>
        <span className="eyebrow">ANALÍTICA / EVOLUCIÓN Y CONECTORES</span>
        <h1>Estadísticas<span className="title-period">.</span></h1>
        <p className="subtitle">
          Evolución de visitas por aplicación, cuenta y sección de {settings.displayName} ({settings.workspaceName}).
        </p>
      </div>
      <div className="date-stamp">
        <span>APIS ACTIVAS</span>
        <b>{String(activeProvidersCount).padStart(2, "0")} <small>/ {integrations.length || 12}</small></b>
      </div>
    </section>

    {missingStatsPlatforms.length > 0 && (
      <div className="stats-alert-banner" role="status">
        <div className="stats-alert-icon"><AlertTriangle size={20} /></div>
        <div className="stats-alert-copy">
          <span className="eyebrow">FALTA CONEXIÓN CON LAS APIS DE ESTADÍSTICAS</span>
          <h2>
            {hasAnyStatsApi
              ? `Faltan conexiones por activar: ${missingStatsPlatforms.join(", ")}.`
              : "Las APIs de estadísticas todavía no están conectadas."}
          </h2>
          <p>
            {checked
              ? `No se mostrarán métricas reales inventadas mientras falte la conexión de ${missingStatsPlatforms.join(", ")}${!firestoreReady ? " y Cloud Firestore" : ""}. Revisa los tutoriales abajo para añadir las credenciales en tu servidor.`
              : "Comprobando el estado de las integraciones en /api/integrations…"}
          </p>
          <div className="stats-alert-actions">
            <button type="button" className="button primary compact" onClick={() => jumpToGuide("youtube")}>
              <Link2 size={14} /> Cómo conectar las APIs
            </button>
            <button
              type="button"
              className="button secondary compact"
              onClick={() => setPreviewMode((current) => !current)}
            >
              {previewMode ? <EyeOff size={14} /> : <Eye size={14} />}
              {previewMode ? "Ocultar vista previa" : "Ver ejemplo interactivo"}
            </button>
          </div>
        </div>
      </div>
    )}

    <section className="stats-filters-bar" aria-label="Filtros de analítica">
      <div className="filter-group">
        <span className="filter-label">PERIODO</span>
        <div className="filter-pills">
          {timeWindows.map((win) => (
            <button
              type="button"
              key={win}
              className={days === win ? "active" : ""}
              onClick={() => setDays(win)}
            >
              {win}D
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">APLICACIÓN</span>
        <div className="filter-pills">
          {(["all", "youtube", "tiktok", "instagram"] as const).map((plat) => (
            <button
              type="button"
              key={plat}
              className={platformFilter === plat ? "active" : ""}
              onClick={() => setPlatformFilter(plat)}
            >
              {plat === "all" ? "Todas" : plat === "youtube" ? "YouTube" : plat === "tiktok" ? "TikTok" : "Instagram"}
            </button>
          ))}
        </div>
      </div>

      <div className="filter-group">
        <span className="filter-label">SECCIÓN</span>
        <div className="filter-pills">
          <button
            type="button"
            className={sectionFilter === "all" ? "active" : ""}
            onClick={() => setSectionFilter("all")}
          >
            Todas
          </button>
          {contentCategories.map((cat) => (
            <button
              type="button"
              key={cat}
              className={sectionFilter === cat ? "active" : ""}
              onClick={() => setSectionFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <label className="filter-select-wrap">
        <span className="filter-label">CUENTA</span>
        <select
          value={effectiveAccountFilter}
          onChange={(event) => setAccountFilter(event.target.value)}
          aria-label="Filtrar por cuenta social"
        >
          <option value="all">Todas las cuentas ({accountOptions.length})</option>
          {accountOptions.map((acc) => (
            <option key={acc.id} value={acc.id}>
              {acc.label}{acc.handle ? ` (${acc.handle})` : ""}
            </option>
          ))}
        </select>
      </label>
    </section>

    <ViewsEvolutionChart
      series={dataset.series}
      selectedPlatform={platformFilter}
      hasLiveStats={hasAnyStatsApi}
      previewMode={previewMode}
      missingPlatforms={missingStatsPlatforms}
      onEnablePreview={() => setPreviewMode(true)}
      onJumpToTutorials={() => jumpToGuide("youtube")}
    />

    <ViewsByAppGrid
      byApp={dataset.byApp}
      configuredMap={statsConfiguredMap}
      previewMode={previewMode}
      onSelectTutorial={jumpToGuide}
    />

    <div className="analytics-two-col">
      <ViewsByAccountTable
        userId={settings.userId}
        rows={dataset.byAccount}
        configuredMap={statsConfiguredMap}
        previewMode={previewMode}
        onOpenProfile={() => go("Profile")}
      />

      <ViewsBySectionChart
        rows={dataset.bySection}
        opportunities={opportunities}
        hasLiveStats={hasAnyStatsApi}
        previewMode={previewMode}
      />
    </div>

    <section id="api-tutorials" className="api-tutorials-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">GUÍA DE INTEGRACIÓN Y DOCUMENTACIÓN</span>
          <h2>Tutorial: cómo conectar cada API</h2>
        </div>
        <span className="section-index">05 CONECTORES</span>
      </div>

      <div className="api-tutorial-tabs" role="tablist" aria-label="Elegir API">
        {apiConnectionGuides.map((guide) => {
          const connected = guideStatus(guide.key);
          return (
            <button
              type="button"
              role="tab"
              aria-selected={activeGuide === guide.key}
              className={activeGuide === guide.key ? "active" : ""}
              key={guide.key}
              onClick={() => setActiveGuide(guide.key)}
            >
              <BrandLogo brand={guide.brand} size="sm" />
              <span>
                <b>{guide.title}</b>
                <small className={connected ? "ok" : "missing"}>
                  {connected ? "Conectada" : "Falta conexión"}
                </small>
              </span>
            </button>
          );
        })}
      </div>

      <article className="api-tutorial-panel" role="tabpanel">
        <div className="api-tutorial-head">
          <div className="api-tutorial-title">
            <BrandLogo brand={currentGuide.brand} size="md" />
            <div>
              <h3>{currentGuide.title}</h3>
              <p>{currentGuide.summary}</p>
            </div>
          </div>
          <span className={guideStatus(currentGuide.key) ? "status-pill-ok" : "status-pill-missing"}>
            {guideStatus(currentGuide.key) ? (
              <><CheckCircle2 size={13} /> CONECTADA</>
            ) : (
              <><AlertTriangle size={13} /> FALTA CONEXIÓN</>
            )}
          </span>
        </div>

        <ol className="api-steps-list">
          {currentGuide.steps.map((step, index) => (
            <li key={index}>
              <span>0{index + 1}</span>
              <p>{step}</p>
            </li>
          ))}
        </ol>

        <div className="api-env-box">
          <div>
            <span className="eyebrow">VARIABLES EN SERVIDOR (.ENV.LOCAL / VERCEL)</span>
            <code>{currentGuide.envVars.map((name) => `${name}=`).join("  ·  ")}</code>
          </div>
          <div className="api-tutorial-actions">
            <button type="button" className="button secondary compact" onClick={() => copyEnvVars(currentGuide.envVars)}>
              <Copy size={13} /> Copiar variables
            </button>
            <a
              className="button primary compact api-official-link"
              href={currentGuide.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              + Información oficial <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </article>
    </section>
  </>;
}
