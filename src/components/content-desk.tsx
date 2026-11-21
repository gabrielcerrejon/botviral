"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Bell, ChartNoAxesColumnIncreasing, Clapperboard, LayoutDashboard, Menu, UserRound, X } from "lucide-react";
import { DashboardPage } from "@/features/dashboard-page";
import { ProfilePage } from "@/features/profile-page";
import { SectionsPage } from "@/features/sections-page";
import { StatisticsPage } from "@/features/statistics-page";
import type { AppSection, UserSettings } from "@/lib/app-types";
import { createDailyOpportunities, localDateKey, type ContentCategory, type ContentOpportunity } from "@/lib/content-opportunities";
import { defaultUserSettings, normalizeSocialAccounts, normalizeUserId } from "@/lib/firebase-schema";
import { normalizeFlowAccounts } from "@/lib/flow-accounts";
import { opportunityRepository, userSettingsRepository } from "@/lib/opportunity-repository";

const pages: { label: AppSection; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Secciones", icon: Clapperboard },
  { label: "Estadísticas", icon: ChartNoAxesColumnIncreasing },
  { label: "Profile", icon: UserRound },
];

export default function ContentDesk() {
  const [active, setActive] = useState<AppSection>("Dashboard");
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [settings, setSettings] = useState<UserSettings>(defaultUserSettings);
  const [loaded, setLoaded] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [initialCategory, setInitialCategory] = useState<ContentCategory>("Personal");
  const topActionsRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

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
          userId: normalizeUserId(storedSettings.userId),
          displayName: storedSettings.displayName || defaultUserSettings.displayName,
          workspaceName: storedSettings.workspaceName || defaultUserSettings.workspaceName,
          email: storedSettings.email || "",
          flowAccounts: normalizeFlowAccounts(storedSettings.flowAccounts),
          socialAccounts: normalizeSocialAccounts(storedSettings.socialAccounts),
          updatedAt: storedSettings.updatedAt || "",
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
    if (!mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();

    const mediaQuery = window.matchMedia("(min-width: 761px)");
    function handleMediaChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setMobileNavOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileNavOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    mediaQuery.addEventListener("change", handleMediaChange);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      mediaQuery.removeEventListener("change", handleMediaChange);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [active]);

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

  function closeMobileNav() {
    setMobileNavOpen(false);
    menuButtonRef.current?.focus();
  }

  function navigate(page: AppSection, category?: ContentCategory) {
    if (category) setInitialCategory(category);
    setNotificationsOpen(false);
    setMobileNavOpen(false);
    setActive(page);
  }

  const initials = settings.displayName.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "GC";

  return <div className="shell">
    <div className={`mobile-drawer-backdrop ${mobileNavOpen ? "is-open" : ""}`} onClick={closeMobileNav} aria-hidden={!mobileNavOpen} />
    <aside id="workspace-nav-drawer" className={`sidebar ${mobileNavOpen ? "is-open" : ""}`} aria-label="Navegación principal">
      <div className="brand">
        <div className="brand-mark"><span>CM</span><i/></div>
        <div><b>CONTENT<span>MAXXER</span></b><small>IDEA → STORYBOARD</small></div>
        <button type="button" ref={drawerCloseRef} className="mobile-drawer-close" aria-label="Cerrar menú" onClick={closeMobileNav}><X size={20}/></button>
      </div>
      <div className="side-scroll"><nav className="nav-group" aria-label="Secciones principales"><label>WORKSPACE</label>{pages.map(({ label, icon: Icon }) => <button type="button" className={`nav-item ${active === label ? "selected" : ""}`} onClick={() => navigate(label)} key={label}><Icon size={18} strokeWidth={1.8}/><span>{label}</span>{label === "Secciones" && opportunities.length > 0 && <em>{opportunities.length}</em>}</button>)}</nav></div>
      <div className="sidebar-system"><div className="sidebar-system-mark"><Activity size={15}/><span>DAILY CONTENT ENGINE</span></div><b>{loaded ? `${opportunities.length} oportunidades listas` : "Preparando el panel"}</b><p>Tres secciones · dos idiomas · cinco ideas diarias.</p><div className="sidebar-system-bar"><i/></div><small>FIRESTORE / API READY</small></div>
    </aside>

    <main className="main">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            ref={menuButtonRef}
            className="mobile-menu-trigger"
            aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileNavOpen}
            aria-controls="workspace-nav-drawer"
            onClick={() => {
              setNotificationsOpen(false);
              setMobileNavOpen((open) => !open);
            }}
          >
            {mobileNavOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
          <div className="breadcrumbs"><span className="mobile-brand-badge" aria-hidden="true">CM</span><span>{settings.workspaceName.toUpperCase()}</span><b>/</b><strong>{active.toUpperCase()}</strong></div>
        </div>
        <div className="top-actions" ref={topActionsRef}>
          <button type="button" className="icon-button bell" aria-label="Notificaciones" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}><Bell size={18}/><i/></button>
          <button type="button" className="profile-trigger" onClick={() => navigate("Profile")} aria-label="Abrir perfil"><span className="top-avatar">{initials}</span><span className="profile-trigger-name">{settings.displayName}</span></button>
          {notificationsOpen && <div className="header-popover notifications-popover"><strong>Resumen de hoy</strong><button type="button" onClick={() => navigate("Secciones")}><b>{opportunities.length || "—"} oportunidades preparadas</b><span>Personal, Ciencia y Videojuegos · ES / EN.</span></button><button type="button" onClick={() => navigate("Estadísticas")}><b>Estado de APIs y evolución</b><span>Revisa qué conectores faltan y tutoriales.</span></button></div>}
        </div>
      </header>
      <div className="page-content">{!loaded ? <div className="loading-state"><span className="live-dot"/> Preparando tus secciones…</div> : active === "Dashboard" ? <DashboardPage opportunities={opportunities} flowAccounts={settings.flowAccounts} go={navigate}/> : active === "Secciones" ? <SectionsPage opportunities={opportunities} initialCategory={initialCategory} onSave={(updated) => setOpportunities((all) => all.map((item) => item.id === updated.id ? updated : item))} notify={notify}/> : active === "Estadísticas" ? <StatisticsPage opportunities={opportunities} settings={settings} go={navigate} notify={notify}/> : <ProfilePage settings={settings} onSave={setSettings} notify={notify}/>}</div>
      {toast && <div className="toast" role="status" aria-live="polite"><span className="toast-check">✓</span>{toast}</div>}
    </main>
  </div>;
}
