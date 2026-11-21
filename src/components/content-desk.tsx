"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Bell, ChartNoAxesColumnIncreasing, Clapperboard, LayoutDashboard, UserRound } from "lucide-react";
import { DashboardPage } from "@/features/dashboard-page";
import { ProfilePage } from "@/features/profile-page";
import { SectionsPage } from "@/features/sections-page";
import { StatisticsPage } from "@/features/statistics-page";
import type { AppSection, UserSettings } from "@/lib/app-types";
import { createDailyOpportunities, localDateKey, type ContentCategory, type ContentOpportunity } from "@/lib/content-opportunities";
import { defaultFlowAccounts, normalizeFlowAccounts } from "@/lib/flow-accounts";
import { opportunityRepository, userSettingsRepository } from "@/lib/opportunity-repository";

const defaultSettings: UserSettings = {
  displayName: "Javier M.",
  flowAccounts: defaultFlowAccounts,
};
const pages: { label: AppSection; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Secciones", icon: Clapperboard },
  { label: "Estadísticas", icon: ChartNoAxesColumnIncreasing },
  { label: "Profile", icon: UserRound },
];

export default function ContentDesk() {
  const [active, setActive] = useState<AppSection>("Dashboard");
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [loaded, setLoaded] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [initialCategory, setInitialCategory] = useState<ContentCategory>("Personal");
  const topActionsRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      const dateKey = localDateKey();
      const [today, storedSettings] = await Promise.all([
        opportunityRepository.loadDaily(dateKey),
        userSettingsRepository.loadSettings(),
      ]);
      if (cancelled) return;
      setOpportunities(today ?? createDailyOpportunities(dateKey));
      if (storedSettings) {
        setSettings({
          displayName: storedSettings.displayName || defaultSettings.displayName,
          flowAccounts: normalizeFlowAccounts(storedSettings.flowAccounts),
        });
      }
      setLoaded(true);
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded || !opportunities.length) return;
    void opportunityRepository.saveDaily(localDateKey(), opportunities);
  }, [opportunities, loaded]);

  useEffect(() => {
    if (!loaded) return;
    void userSettingsRepository.saveSettings(settings);
  }, [settings, loaded]);

  useEffect(() => {
    if (!notificationsOpen) return;
    function handleMouseDown(event: MouseEvent) {
      if (topActionsRef.current && !topActionsRef.current.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  function notify(message: string) {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
      toastTimerRef.current = null;
    }, 2600);
  }

  function navigate(page: AppSection, category?: ContentCategory) {
    if (category) setInitialCategory(category);
    setNotificationsOpen(false);
    setActive(page);
  }

  const initials = settings.displayName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "CM";

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span>CM</span><i/></div><div><b>CONTENT<span>MAXXER</span></b><small>IDEA → STORYBOARD</small></div></div>
      <div className="side-scroll"><div className="nav-group"><label>WORKSPACE</label>{pages.map(({ label, icon: Icon }) => <button type="button" className={`nav-item ${active === label ? "selected" : ""}`} onClick={() => navigate(label)} key={label}><Icon size={17} strokeWidth={1.8}/><span>{label}</span>{label === "Secciones" && opportunities.length > 0 && <em>{opportunities.length}</em>}</button>)}</div></div>
      <div className="sidebar-system"><div className="sidebar-system-mark"><Activity size={15}/><span>DAILY CONTENT ENGINE</span></div><b>{loaded ? `${opportunities.length} oportunidades listas` : "Preparando el panel"}</b><p>Tres secciones · dos idiomas · cinco ideas diarias.</p><div className="sidebar-system-bar"><i/></div><small>LOCAL DEMO / API READY</small></div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="breadcrumbs"><span>CONTENT MAXXER</span><b>/</b><strong>{active.toUpperCase()}</strong></div>
        <div className="top-actions" ref={topActionsRef}>
          <button type="button" className="icon-button bell" aria-label="Notificaciones" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}><Bell size={17}/><i/></button>
          <button type="button" className="profile-trigger" onClick={() => navigate("Profile")} aria-label="Abrir perfil"><span className="top-avatar">{initials}</span><span>{settings.displayName}</span></button>
          {notificationsOpen && <div className="header-popover notifications-popover"><strong>Resumen de hoy</strong><button type="button" onClick={() => navigate("Secciones")}><b>{opportunities.length || "—"} oportunidades preparadas</b><span>Personal, Ciencia y Videojuegos · ES / EN.</span></button><button type="button" onClick={() => navigate("Estadísticas")}><b>Analizador en modo demo</b><span>Conecta fuentes para medir señales reales.</span></button></div>}
        </div>
      </header>
      <div className="page-content">{!loaded ? <div className="loading-state"><span className="live-dot"/> Preparando tus secciones…</div> : active === "Dashboard" ? <DashboardPage opportunities={opportunities} flowAccounts={settings.flowAccounts} go={navigate}/> : active === "Secciones" ? <SectionsPage opportunities={opportunities} initialCategory={initialCategory} onSave={(updated) => setOpportunities((all) => all.map((item) => item.id === updated.id ? updated : item))} notify={notify}/> : active === "Estadísticas" ? <StatisticsPage opportunities={opportunities}/> : <ProfilePage settings={settings} onSave={setSettings} notify={notify}/>}</div>
      {toast && <div className="toast"><span className="toast-check">✓</span>{toast}</div>}
    </main>
  </div>;
}
