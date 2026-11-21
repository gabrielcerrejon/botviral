"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowUpRight, Database, Radar, ScanSearch, TrendingUp } from "lucide-react";
import { contentCategories, type ContentOpportunity } from "@/lib/content-opportunities";

type IntegrationStatusItem = {
  key: string;
  name: string;
  kind: string;
  configured: boolean;
};

export function StatisticsPage({ opportunities }: { opportunities: ContentOpportunity[] }) {
  const [integrations, setIntegrations] = useState<IntegrationStatusItem[]>([]);
  const [checked, setChecked] = useState(false);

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

  const byKey = new Map(integrations.map((item) => [item.key, item.configured]));
  const configuredCount = integrations.filter((item) => item.configured).length;
  const discoveryReady = Boolean(byKey.get("youtube") || byKey.get("tiktok") || byKey.get("instagram"));
  const aiBotReady = Boolean(byKey.get("aiBot") || byKey.get("gemini"));
  const firestoreReady = Boolean(byKey.get("firestore"));

  return <>
    <section className="page-title new-page-title"><div><span className="eyebrow">ANALÍTICA / ESTADO DEL SISTEMA</span><h1>Estadísticas<span className="title-period">.</span></h1><p className="subtitle">Panel preparado para métricas reales cuando conectemos fuentes, analizador y base de datos.</p></div><div className="date-stamp"><span>ESTADO</span><b>FASE <small>01</small></b></div></section>
    <div className="stats-readiness"><div className="readiness-mark"><Activity size={22}/></div><div><span className="eyebrow">MÉTRICAS REALES AÚN NO CONECTADAS</span><h2>Las señales de viralidad necesitan datos de origen.</h2><p>Esta pantalla no inventa visualizaciones: hoy muestra el volumen de ideas de demostración. Las tasas de retención, comentarios, alcance y crecimiento aparecerán al conectar las APIs de YouTube, TikTok, Instagram, el bot de IA y Firestore.</p></div><span className="readiness-badge">{configuredCount > 0 ? `${configuredCount} ACTIVAS` : "DEMO"}</span></div>
    <div className="new-stat-grid statistics-snapshot"><div className="new-stat"><span>IDEAS PREPARADAS</span><b>{String(opportunities.length).padStart(2, "0")}</b><small>Contenido de ejemplo</small></div><div className="new-stat"><span>IDIOMAS</span><b>02</b><small>Español / English</small></div><div className="new-stat"><span>SECCIONES</span><b>03</b><small>5 ideas por idioma</small></div><div className="new-stat"><span>FUENTES EN VIVO</span><b>{String(configuredCount).padStart(2, "0")}</b><small>{checked ? (configuredCount > 0 ? "Proveedores configurados" : "Pendiente de conexión") : "Comprobando /api/integrations"}</small></div></div>
    <section className="statistics-sections"><div className="section-heading"><div><span className="eyebrow">VOLUMEN DE CONTENIDO</span><h2>Resumen por sección</h2></div><span className="section-index">{opportunities.length} ITEMS / DEMO</span></div>{contentCategories.map((category, i) => { const list = opportunities.filter((item) => item.category === category); return <div className="statistics-row" key={category}><span className="statistics-row-index">0{i + 1}</span><b>{category}</b><div className="statistics-bars"><i style={{ width: `${Math.min(100, list.length * 10)}%` }}/></div><span>{list.length} IDEAS</span><span>ES {list.filter((item) => item.language === "es").length} / EN {list.filter((item) => item.language === "en").length}</span></div>; })}</section>
    <section className="metrics-roadmap"><div className="section-heading"><div><span className="eyebrow">PREPARADO PARA CONECTAR</span><h2>Métricas del analizador</h2></div><span className="section-index">02 — 05</span></div><div className="roadmap-grid"><div><ScanSearch size={17}/><b>Descubrimiento & Estadísticas</b><p>YouTube, TikTok, Instagram y Twitch: vistas, comentarios, alcance y crecimiento observado.</p><span>{discoveryReady ? "LISTO · APIS SOCIALES" : "PENDIENTE · YOUTUBE / TIKTOK / IG"}</span></div><div><TrendingUp size={17}/><b>Velocidad</b><p>Visualizaciones y comentarios por hora, normalizados por antigüedad.</p><span>{discoveryReady ? "LISTO · SNAPSHOTS" : "PENDIENTE · HISTÓRICO"}</span></div><div><Radar size={17}/><b>Bot de IA & Señal viral</b><p>Síntesis de oportunidades, prompts por tramos y puntuación sobre señales reales.</p><span>{aiBotReady ? "LISTO · AI BOT / GEMINI" : "PENDIENTE · AI BOT / GEMINI"}</span></div><div><Database size={17}/><b>Persistencia</b><p>Histórico de ideas, snapshots, cuentas Flow y resultados de publicación.</p><span>{firestoreReady ? "LISTO · FIRESTORE" : "PENDIENTE · FIRESTORE"}</span></div></div></section>
    <p className="statistics-footer"><ArrowUpRight size={13}/> La capa de contratos y el registro de proveedores existente se conserva como punto de conexión.</p>
  </>;
}
