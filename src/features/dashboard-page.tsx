import { ArrowUpRight, Atom, Gamepad2, UserRound } from "lucide-react";
import { BrandLogo, type BrandKind } from "@/components/ui/brand-logos";
import type { AppSection, FlowAccount } from "@/lib/app-types";
import { contentCategories, type ContentCategory, type ContentOpportunity } from "@/lib/content-opportunities";
import { getFlowAccountDisplay, getFlowDashboardUrl } from "@/lib/flow-accounts";

const appShortcuts: {
  label: string;
  description: string;
  href: string;
  brand: BrandKind;
  className: string;
}[] = [
  { label: "ChatGPT", description: "Asistente de guion", href: "https://chatgpt.com/", brand: "chatgpt", className: "shortcut-chatgpt" },
  { label: "YouTube", description: "Canal y Shorts", href: "https://www.youtube.com/", brand: "youtube", className: "shortcut-youtube" },
  { label: "Instagram", description: "Reels e insights", href: "https://www.instagram.com/", brand: "instagram", className: "shortcut-instagram" },
  { label: "TikTok", description: "Tendencias y clips", href: "https://www.tiktok.com/", brand: "tiktok", className: "shortcut-tiktok" },
];

const categoryIcon: Record<ContentCategory, typeof UserRound> = {
  Personal: UserRound,
  Ciencia: Atom,
  Videojuegos: Gamepad2,
};

export function DashboardPage({
  opportunities,
  flowAccounts,
  go,
}: {
  opportunities: ContentOpportunity[];
  flowAccounts: FlowAccount[];
  go: (page: AppSection, category?: ContentCategory) => void;
}) {
  const freshCount = opportunities.filter((item) => item.status === "Nueva").length;

  return <>
    <section className="page-title new-page-title">
      <div><span className="eyebrow">CONTENT SYSTEM / DAILY BRIEF</span><h1>Dashboard<span className="title-period">.</span></h1><p className="subtitle">Ideas listas para desarrollar, organizadas por tema e idioma.</p></div>
      <div className="date-stamp"><span>OPORTUNIDADES DE HOY</span><b>{opportunities.length.toString().padStart(2, "0")} <small>/ 30</small></b></div>
    </section>

    <div className="new-stat-grid">
      <div className="new-stat"><span>OPORTUNIDADES / HOY</span><b>{String(opportunities.length).padStart(2, "0")}</b><small>5 ideas × 2 idiomas × 3 áreas</small></div>
      <div className="new-stat"><span>POR REVISAR</span><b>{String(freshCount).padStart(2, "0")}</b><small>Ideas aún en estado nueva</small></div>
      <div className="new-stat"><span>IDIOMAS</span><b>02</b><small>Español / English</small></div>
      <div className="new-stat"><span>SECCIONES</span><b>03</b><small>Personal / Ciencia / Videojuegos</small></div>
    </div>

    <section className="quick-links-section">
      <div className="section-heading"><div><span className="eyebrow">HERRAMIENTAS Y CUENTAS</span><h2>Accesos directos</h2></div><span className="section-index">01 — 07</span></div>
      <div className="quick-links-surface">
        <div className="shortcut-apps-row">
          {appShortcuts.map(({ label, description, href, brand, className }) => (
            <a className={`quick-link quick-link-app ${className}`} href={href} target="_blank" rel="noopener noreferrer" key={label}>
              <BrandLogo brand={brand} size="md" />
              <span className="quick-link-copy">
                <b><span className="quick-link-title">{label}</span></b>
                <small>{description}</small>
              </span>
              <ArrowUpRight size={15} className="quick-link-arrow" />
            </a>
          ))}
        </div>

        <div className="shortcut-flow-row" aria-label="Cuentas de Google Flow">
          {flowAccounts.map((account, index) => {
            const href = getFlowDashboardUrl(account, index);
            const display = getFlowAccountDisplay(account, index);
            return (
              <a
                className="quick-link quick-link-flow shortcut-flow"
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                key={account.id ?? `flow-${index}`}
                data-flow-account={account.id ?? `flow-${index + 1}`}
                title={display.tooltip}
              >
                <BrandLogo brand="flow" slot={index} size="md" />
                <span className="quick-link-copy">
                  <b>
                    <span className="quick-link-title">{display.title}</span>
                    <i>{display.slotBadge}</i>
                  </b>
                  <small>{display.subtitle}</small>
                </span>
                <ArrowUpRight size={15} className="quick-link-arrow" />
              </a>
            );
          })}
        </div>
      </div>
      <p className="micro-note">Cada acceso directo de Google Flow abre su propia cuenta mediante AccountChooser / authuser (sesiones 1–3 independientes).</p>
    </section>

    <section className="category-overview-section">
      <div className="section-heading"><div><span className="eyebrow">CANALES EDITORIALES</span><h2>Tus secciones</h2></div><button type="button" className="text-action" onClick={() => go("Secciones")}>Ver las {opportunities.length} ideas <ArrowUpRight size={14}/></button></div>
      <div className="category-overview-grid">
        {contentCategories.map((category, index) => {
          const Icon = categoryIcon[category];
          const count = opportunities.filter((item) => item.category === category).length;
          return <button type="button" className={`category-overview category-${index + 1}`} key={category} onClick={() => go("Secciones", category)}><span className="category-overview-top"><span>0{index + 1} / CONTENIDO</span><Icon size={19}/></span><b>{category}<span>.</span></b><span className="category-overview-bottom">{count} ideas · 2 idiomas <ArrowUpRight size={14}/></span></button>;
        })}
      </div>
    </section>
    <div className="demo-note"><span className="demo-dot"/> DATOS DE DEMOSTRACIÓN <span>Las ideas y probabilidades son ejemplos locales hasta conectar las fuentes de tendencias y el modelo de análisis.</span></div>
  </>;
}
