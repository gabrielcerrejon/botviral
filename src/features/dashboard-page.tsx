import { ArrowUpRight, Atom, Gamepad2, UserRound } from "lucide-react";
import { BrandLogo, type BrandKind } from "@/components/ui/brand-logos";
import type { AppSection, FlowAccount } from "@/lib/app-types";
import { contentCategories, type ContentCategory } from "@/lib/content-opportunities";
import { getFlowAccountDisplay, getFlowDashboardUrl } from "@/lib/flow-accounts";
import type { PromptLinkItem } from "@/lib/prompt-links";

const appShortcuts: {
  label: string;
  description: string;
  href: string;
  brand: BrandKind;
  className: string;
}[] = [
  { label: "YouTube", description: "Canal y Shorts", href: "https://www.youtube.com/", brand: "youtube", className: "shortcut-youtube" },
  { label: "TikTok", description: "Tendencias y clips", href: "https://www.tiktok.com/", brand: "tiktok", className: "shortcut-tiktok" },
  { label: "Instagram", description: "Reels e insights", href: "https://www.instagram.com/", brand: "instagram", className: "shortcut-instagram" },
];

const categoryIcon: Record<ContentCategory, typeof UserRound> = {
  Personal: UserRound,
  Ciencia: Atom,
  Videojuegos: Gamepad2,
};

export function DashboardPage({
  promptLinks,
  flowAccounts,
  go,
}: {
  promptLinks: PromptLinkItem[];
  flowAccounts: FlowAccount[];
  go: (page: AppSection, category?: ContentCategory) => void;
}) {
  return <>
    <section className="page-title new-page-title">
      <div>
        <span className="eyebrow">CONTENT SYSTEM / PANEL DE LANZAMIENTO</span>
        <h1>Dashboard<span className="title-period">.</span></h1>
        <p className="subtitle">Accesos rápidos a tus cuentas de Google Flow, redes sociales y sistemas de prompts por sección.</p>
      </div>
      <div className="date-stamp">
        <span>SISTEMAS DE PROMPTS</span>
        <b>{promptLinks.length.toString().padStart(2, "0")} <small>ENLACES</small></b>
      </div>
    </section>

    <div className="new-stat-grid">
      <div className="new-stat">
        <span>SISTEMAS / PROMPTS</span>
        <b>{String(promptLinks.length).padStart(2, "0")}</b>
        <small>Botones con enlace directo en Secciones</small>
      </div>
      <div className="new-stat">
        <span>CUENTAS FLOW</span>
        <b>{String(flowAccounts.length).padStart(2, "0")}</b>
        <small>Sesiones de Google Flow independientes</small>
      </div>
      <div className="new-stat">
        <span>REDES SOCIALES</span>
        <b>03</b>
        <small>YouTube / TikTok / Instagram</small>
      </div>
      <div className="new-stat">
        <span>SECCIONES</span>
        <b>03</b>
        <small>Personal / Ciencia / Videojuegos</small>
      </div>
    </div>

    <section className="quick-links-section">
      <div className="section-heading"><div><span className="eyebrow">HERRAMIENTAS Y CUENTAS</span><h2>Accesos directos</h2></div><span className="section-index">01 — 06</span></div>
      <div className="quick-links-surface">
        <div className="shortcut-single-row" aria-label="Accesos directos a redes y Google Flow">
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
                <BrandLogo brand="flow" slot={index} size="sm" />
                <span className="quick-link-copy">
                  <b>
                    <span className="quick-link-title">{display.title}</span>
                    <i>{display.slotBadge}</i>
                  </b>
                  <small>{display.subtitle}</small>
                </span>
                <ArrowUpRight size={14} className="quick-link-arrow" />
              </a>
            );
          })}

          {appShortcuts.map(({ label, description, href, brand, className }) => (
            <a className={`quick-link quick-link-app ${className}`} href={href} target="_blank" rel="noopener noreferrer" key={label}>
              <BrandLogo brand={brand} size="sm" />
              <span className="quick-link-copy">
                <b><span className="quick-link-title">{label}</span></b>
                <small>{description}</small>
              </span>
              <ArrowUpRight size={14} className="quick-link-arrow" />
            </a>
          ))}
        </div>
      </div>
      <p className="micro-note">Cada acceso directo de Google Flow abre su propia cuenta mediante AccountChooser / authuser (sesiones 1–3 independientes).</p>
    </section>

    <section className="category-overview-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CANALES EDITORIALES</span>
          <h2>Tus secciones</h2>
        </div>
        <button type="button" className="text-action" onClick={() => go("Secciones")}>
          Gestionar botones de prompts ({promptLinks.length}) <ArrowUpRight size={14}/>
        </button>
      </div>
      <div className="category-overview-grid">
        {contentCategories.map((category, index) => {
          const Icon = categoryIcon[category];
          const count = promptLinks.filter(
            (item) => item.category === category || item.category === "Todas",
          ).length;
          return (
            <button
              type="button"
              className={`category-overview category-${index + 1}`}
              key={category}
              onClick={() => go("Secciones", category)}
            >
              <span className="category-overview-top">
                <span>0{index + 1} / SECCIÓN</span>
                <Icon size={19}/>
              </span>
              <b>{category}<span>.</span></b>
              <span className="category-overview-bottom">
                {count} {count === 1 ? "botón de prompts" : "botones de prompts"} <ArrowUpRight size={14}/>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  </>;
}
