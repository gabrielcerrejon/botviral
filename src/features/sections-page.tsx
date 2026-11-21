"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownToLine, ChevronDown, Copy, Languages, Pencil, Save, X } from "lucide-react";
import { contentCategories, type ContentCategory, type ContentLanguage, type ContentOpportunity, createPromptStages } from "@/lib/content-opportunities";

const languageName: Record<ContentLanguage, string> = { es: "Español", en: "English" };

function clampDuration(value: string | number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return 15;
  return Math.min(600, Math.max(15, Math.round(parsed)));
}

export function SectionsPage({ opportunities, initialCategory, onSave, notify }: { opportunities: ContentOpportunity[]; initialCategory: ContentCategory; onSave: (item: ContentOpportunity) => void; notify: (message: string) => void }) {
  const [category, setCategory] = useState<ContentCategory>(initialCategory);
  const [language, setLanguage] = useState<ContentLanguage>("es");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<ContentOpportunity | null>(null);
  const filtered = useMemo(() => opportunities.filter((item) => item.category === category && item.language === language), [opportunities, category, language]);

  async function copy(text: string, label: string) {
    try { await navigator.clipboard.writeText(text); notify(`${label} copiado.`); }
    catch { notify("El navegador no permitió copiar. Selecciona el texto manualmente."); }
  }

  return <>
    <section className="page-title new-page-title">
      <div><span className="eyebrow">IDEA QUE SE CONVIERTE EN GUION</span><h1>Secciones<span className="title-period">.</span></h1><p className="subtitle">Cinco oportunidades diarias en cada idioma para cada línea editorial.</p></div>
      <div className="date-stamp"><span>SELECCIÓN ACTUAL</span><b>{String(filtered.length).padStart(2, "0")} <small>IDEAS</small></b></div>
    </section>
    <div className="section-filter-bar">
      <div className="category-tabs" role="tablist" aria-label="Sección de contenido">{contentCategories.map((item, i) => <button type="button" key={item} role="tab" aria-selected={category === item} className={category === item ? "active" : ""} onClick={() => { setCategory(item); setExpanded(null); }}><span>0{i + 1}</span>{item}</button>)}</div>
      <div className="language-tabs" role="tablist" aria-label="Idioma">{(["es", "en"] as const).map((item) => <button type="button" key={item} role="tab" aria-selected={language === item} className={language === item ? "active" : ""} onClick={() => { setLanguage(item); setExpanded(null); }}><Languages size={14}/>{languageName[item]}</button>)}</div>
    </div>
    <div className="opportunities-list-head"><span>OPORTUNIDADES / {category.toUpperCase()} / {language.toUpperCase()}</span><span>01—{String(filtered.length).padStart(2, "0")} · 60 SEC · {filtered.length} RESULTADOS</span></div>
    <div className="new-opportunity-list">
      {filtered.map((item, index) => <article className={`new-opportunity ${expanded === item.id ? "is-expanded" : ""}`} key={item.id}>
        <div className="new-opportunity-top"><div className="new-opportunity-number">{String(index + 1).padStart(2, "0")}</div><div className="new-opportunity-title"><div className="opportunity-meta"><span>{category.toUpperCase()}</span><i/> <span>{language === "es" ? "ESPAÑOL" : "ENGLISH"}</span><i/> <span>{item.durationSeconds} SEC</span></div><h2>{item.title}</h2><p className="opportunity-hook">{item.hook}</p></div><div className="virality-meter"><span>VIRALIDAD <sup>DEMO</sup></span><b>{item.viralityProbability}<small>%</small></b><div><i style={{ width: `${item.viralityProbability}%` }}/></div></div></div>
        <div className="new-opportunity-caption"><span>CAPTION</span><p>{item.caption}</p></div>
        <div className="new-opportunity-actions"><button type="button" onClick={() => copy(item.caption, "Caption")}><Copy size={13}/> Copiar caption</button><button type="button" onClick={() => setExpanded(expanded === item.id ? null : item.id)}><span className="stage-action-count">{item.promptStages.length} ETAPAS</span>{expanded === item.id ? "Ocultar prompts" : "Ver prompts"}<ChevronDown size={14}/></button><button type="button" onClick={() => setEditing(item)}><Pencil size={13}/> Editar</button><span className={`status-tag status-${item.status.toLowerCase().replaceAll(" ", "-")}`}>{item.status}</span></div>
        {expanded === item.id && <div className="prompt-stage-list"><div className="prompt-stage-heading"><div><span className="eyebrow">STORYBOARD / {item.durationSeconds} SEC</span><h3>Prompts por etapa</h3></div><button type="button" className="text-action" onClick={() => copy(item.promptStages.map((stage) => `${String(stage.startSeconds).padStart(2, "0")}–${String(stage.endSeconds).padStart(2, "0")}s · ${stage.prompt}`).join("\n\n"), "Storyboard")}><Copy size={13}/> Copiar storyboard</button></div>{item.promptStages.map((stage) => <div className="prompt-stage" key={stage.index}><div className="prompt-stage-time"><b>{String(stage.index).padStart(2, "0")}</b><span>{String(stage.startSeconds).padStart(2, "0")}—{String(stage.endSeconds).padStart(2, "0")}s</span></div><p>{stage.prompt}</p><button type="button" aria-label={`Copiar prompt ${stage.index}`} onClick={() => copy(stage.prompt, `Prompt ${stage.index}`)}><Copy size={13}/></button></div>)}<p className="micro-note">Cada etapa cubre hasta 15 segundos. Al cambiar la duración, se recalcula el número de prompts como ⌈duración ÷ 15⌉.</p></div>}
      </article>)}
    </div>
    <div className="demo-note"><span className="demo-dot"/> EJEMPLOS LOCALES <span>El potencial viral aún no está calculado con publicaciones reales; se reemplazará por señales observadas al conectar las APIs.</span></div>
    {editing && <OpportunityEditor item={editing} onClose={() => setEditing(null)} onSave={(updated) => { onSave(updated); setEditing(null); notify("Oportunidad guardada."); }}/ >}
  </>;
}

function OpportunityEditor({ item, onClose, onSave }: { item: ContentOpportunity; onClose: () => void; onSave: (item: ContentOpportunity) => void }) {
  const [title, setTitle] = useState(item.title);
  const [caption, setCaption] = useState(item.caption);
  const [duration, setDuration] = useState(String(item.durationSeconds));
  const [stages, setStages] = useState(item.promptStages);
  const [status, setStatus] = useState(item.status);
  const durationSeconds = clampDuration(duration);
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
    const seconds = clampDuration(value);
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
    onSave({ ...item, title: trimmedTitle, caption, durationSeconds, promptStages: stages, status });
  }

  return <div className="modal-backdrop new-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><form className="new-editor" role="dialog" aria-modal="true" aria-labelledby="opportunity-editor-title" onSubmit={handleSubmit}><div className="new-editor-head"><div><span className="eyebrow">EDITAR / {item.category.toUpperCase()}</span><h2 id="opportunity-editor-title">Oportunidad <span>#{item.id.slice(-2)}</span></h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar"><X size={17}/></button></div><label>Título<input value={title} required onChange={(event) => setTitle(event.target.value)}/></label><label>Caption<textarea rows={4} value={caption} onChange={(event) => setCaption(event.target.value)}/></label><div className="editor-row"><label>Duración del vídeo<input type="number" min="15" max="600" step="1" required value={duration} onChange={(event) => adjustDuration(event.target.value)}/></label><label>Estado<select value={status} onChange={(event) => setStatus(event.target.value as ContentOpportunity["status"])}><option>Nueva</option><option>En producción</option><option>Publicada</option></select></label></div><div className="editor-stage-count"><ArrowDownToLine size={14}/><span>{stageCount} prompts · 15 segundos por etapa</span><small>Duración total: {durationSeconds}s</small></div><div className="editor-prompts">{stages.map((stage, index) => <label key={stage.index}><span>ETAPA {String(stage.index).padStart(2, "0")} · {stage.startSeconds}–{stage.endSeconds}s</span><textarea rows={3} value={stage.prompt} onChange={(event) => setStages((all) => all.map((current, i) => i === index ? { ...current, prompt: event.target.value } : current))}/></label>)}</div><div className="new-editor-foot"><button type="button" className="button secondary" onClick={onClose}>Cancelar</button><button type="submit" className="button primary"><Save size={14}/> Guardar cambios</button></div></form></div>;
}
