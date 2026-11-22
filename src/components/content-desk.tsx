"use client";

import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  Activity,
  Bell,
  ChartNoAxesColumnIncreasing,
  Clapperboard,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  UserRound,
  X,
} from "lucide-react";
import { AuthScreen } from "@/components/auth/auth-screen";
import { DashboardPage } from "@/features/dashboard-page";
import { ProfilePage } from "@/features/profile-page";
import { SectionsPage } from "@/features/sections-page";
import { StatisticsPage } from "@/features/statistics-page";
import type { AppSection, UserSettings } from "@/lib/app-types";
import {
  createDailyOpportunities,
  madridDateKey,
  type ContentCategory,
  type ContentOpportunity,
} from "@/lib/content-opportunities";
import { firebaseAuth, isFirebaseClientConfigured } from "@/lib/firebase-client";
import {
  defaultUserSettings,
  LOCAL_GUEST_UID,
  normalizeSocialAccounts,
  normalizeUserId,
} from "@/lib/firebase-schema";
import { normalizeFlowAccounts } from "@/lib/flow-accounts";
import {
  createDefaultDailyRadarDocument,
  opportunityRepository,
  syncUserWorkspaceToFirestore,
  userSettingsRepository,
} from "@/lib/opportunity-repository";
import type { SourceRecord } from "@/lib/provider-contracts";
import type { DailyRadarDocument } from "@/lib/science-radar";

const pages: { label: AppSection; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Secciones", icon: Clapperboard },
  { label: "Estadísticas", icon: ChartNoAxesColumnIncreasing },
  { label: "Profile", icon: UserRound },
];

export default function ContentDesk() {
  const [active, setActive] = useState<AppSection>("Dashboard");
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => madridDateKey());
  const [availableDates, setAvailableDates] = useState<string[]>(() => [madridDateKey()]);
  const [dailyRadarDoc, setDailyRadarDoc] = useState<DailyRadarDocument | null>(null);
  const [radarRunning, setRadarRunning] = useState(false);
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [settings, setSettings] = useState<UserSettings>(defaultUserSettings);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseClientConfigured || !firebaseAuth);
  const [guestMode, setGuestMode] = useState(false);
  const [loadedForUid, setLoadedForUid] = useState<string | null>(null);
  const [firestoreSynced, setFirestoreSynced] = useState(false);
  const [firestoreError, setFirestoreError] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [initialCategory, setInitialCategory] = useState<ContentCategory>("Personal");
  const topActionsRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const activeUid = authUser ? authUser.uid : LOCAL_GUEST_UID;
  const loaded = loadedForUid === activeUid;

  useEffect(() => {
    if (!firebaseAuth) {
      setAuthReady(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      setAuthUser(user);
      if (user) setGuestMode(false);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (isFirebaseClientConfigured && !authUser && !guestMode) return;

    let cancelled = false;
    setLoadedForUid(null);

    async function hydrateUserWorkspace() {
      const dateKey = selectedDateKey || madridDateKey();
      const [dailyDoc, datesList, settingsResult] = await Promise.all([
        opportunityRepository.loadDailyDocument(dateKey, activeUid),
        opportunityRepository.listAvailableDates(activeUid),
        userSettingsRepository.loadSettings(
          activeUid,
          authUser ? { displayName: authUser.displayName, email: authUser.email } : undefined,
        ),
      ]);
      if (cancelled) return;

      setDailyRadarDoc(dailyDoc);
      setOpportunities(dailyDoc.items ?? createDailyOpportunities(dateKey));
      setAvailableDates(datesList);
      setSettings({
        ...settingsResult.settings,
        userId: normalizeUserId(activeUid),
        flowAccounts: normalizeFlowAccounts(settingsResult.settings.flowAccounts),
        socialAccounts: normalizeSocialAccounts(settingsResult.settings.socialAccounts),
      });
      setFirestoreSynced(settingsResult.syncedWithFirestore);
      setFirestoreError(settingsResult.firestoreError ?? "");
      setLoadedForUid(activeUid);
    }

    void hydrateUserWorkspace();
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, guestMode, activeUid, selectedDateKey]);

  useEffect(() => {
    if (!loaded || !opportunities.length) return;
    void opportunityRepository.saveDaily(selectedDateKey, opportunities, activeUid);
  }, [opportunities, loaded, activeUid, selectedDateKey]);

  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    void userSettingsRepository.saveSettings(activeUid, settings).then((result) => {
      if (cancelled) return;
      setFirestoreSynced(result.syncedWithFirestore);
      setFirestoreError(result.firestoreError ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [settings, loaded, activeUid]);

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
    }, 3000);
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

  async function handleSelectDate(nextDateKey: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDateKey)) return;
    setSelectedDateKey(nextDateKey);
  }

  async function handleRunScienceRadar(targetDateKey = selectedDateKey) {
    if (radarRunning) return;
    setRadarRunning(true);
    setDailyRadarDoc((prev) =>
      prev
        ? {
            ...prev,
            status: "en_ejecucion",
            languageStatus: { es: "en_ejecucion", en: "en_ejecucion" },
          }
        : createDefaultDailyRadarDocument(targetDateKey, activeUid, opportunities),
    );

    try {
      const res = await fetch("/api/cron/science-radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: activeUid,
          dateKey: targetDateKey,
          existingDoc: dailyRadarDoc,
          existingItems: opportunities,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        document?: DailyRadarDocument;
        observations?: SourceRecord[];
        serverFirestoreSynced?: boolean;
        serverFirestoreError?: string | null;
      };

      if (!res.ok || !data.ok || !data.document) {
        throw new Error(data.error || `Error HTTP ${res.status} al ejecutar el radar científico.`);
      }

      const saveRes = await opportunityRepository.saveDailyDocument(
        data.document,
        activeUid,
        data.observations ?? [],
      );
      const datesList = await opportunityRepository.listAvailableDates(activeUid);

      setDailyRadarDoc(data.document);
      setOpportunities(data.document.items);
      setAvailableDates(datesList);
      const isSynced = Boolean(saveRes.syncedWithFirestore || data.serverFirestoreSynced);
      setFirestoreSynced(isSynced);
      if (!isSynced && authUser) {
        setFirestoreError(saveRes.firestoreError || data.serverFirestoreError || "");
      }

      notify(
        `Radar científico (${targetDateKey}): ${data.document.savedIdeasCount.es} ES + ${data.document.savedIdeasCount.en} EN · Estado: ${data.document.status.toUpperCase()}`,
      );
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Fallo ejecutando el radar científico.";
      setDailyRadarDoc((prev) =>
        prev
          ? {
              ...prev,
              status: "fallida",
              errors: [...prev.errors, errMsg],
            }
          : null,
      );
      notify(errMsg);
    } finally {
      setRadarRunning(false);
    }
  }

  async function handleSignOut() {
    if (!firebaseAuth) return;
    try {
      await signOut(firebaseAuth);
      setGuestMode(false);
      setFirestoreSynced(false);
      setActive("Dashboard");
      notify("Sesión cerrada.");
    } catch {
      notify("No se pudo cerrar la sesión.");
    }
  }

  async function handleSyncFirestore() {
    const res = await syncUserWorkspaceToFirestore(
      activeUid,
      settings,
      selectedDateKey,
      opportunities,
      dailyRadarDoc ?? undefined,
    );
    setFirestoreSynced(res.ok);
    setFirestoreError(res.ok ? "" : res.error ?? "error");
    notify(res.ok ? "Colecciones sincronizadas en Firestore." : res.error ?? "Error al sincronizar.");
  }

  if (isFirebaseClientConfigured && !authReady) {
    return (
      <div className="auth-screen">
        <div className="loading-state">
          <span className="live-dot" /> Verificando sesión de Firebase…
        </div>
      </div>
    );
  }

  if (isFirebaseClientConfigured && authReady && !authUser && !guestMode) {
    return <AuthScreen onContinueGuest={() => setGuestMode(true)} />;
  }

  const initials =
    settings.displayName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "BV";
  const storageLabel = authUser
    ? firestoreSynced
      ? "FIRESTORE · ACTIVO"
      : "FIRESTORE · PENDIENTE"
    : "MODO DEMO LOCAL";

  return (
    <div className="shell">
      <div
        className={`mobile-drawer-backdrop ${mobileNavOpen ? "is-open" : ""}`}
        onClick={closeMobileNav}
        aria-hidden={!mobileNavOpen}
      />
      <aside
        id="workspace-nav-drawer"
        className={`sidebar ${mobileNavOpen ? "is-open" : ""}`}
        aria-label="Navegación principal"
      >
        <div className="brand">
          <div className="botviral-logo" aria-label="BotViral">
            <span className="botviral-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                <path d="M6.5 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
              </svg>
              <i />
            </span>
            <span className="botviral-wordmark">
              Bot<span>Viral</span>
              <em>.</em>
            </span>
          </div>
          <button
            type="button"
            ref={drawerCloseRef}
            className="mobile-drawer-close"
            aria-label="Cerrar menú"
            onClick={closeMobileNav}
          >
            <X size={20} />
          </button>
        </div>
        <div className="side-scroll">
          <nav className="nav-group" aria-label="Secciones principales">
            <label>WORKSPACE</label>
            {pages.map(({ label, icon: Icon }) => (
              <button
                type="button"
                className={`nav-item ${active === label ? "selected" : ""}`}
                onClick={() => navigate(label)}
                key={label}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
                {label === "Secciones" && opportunities.length > 0 && <em>{opportunities.length}</em>}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-system">
          <div className="sidebar-system-mark">
            <Activity size={15} />
            <span>DAILY CONTENT ENGINE</span>
          </div>
          <b>{loaded ? `${opportunities.length} oportunidades (${selectedDateKey})` : "Preparando el panel"}</b>
          <p>Tres secciones · dos idiomas · cinco ideas diarias.</p>
          <div className="sidebar-system-bar">
            <i />
          </div>
          <small>{storageLabel}</small>
        </div>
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
              {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="breadcrumbs">
              <span className="mobile-brand-badge" aria-hidden="true">
                BV
              </span>
              <span>{settings.workspaceName.toUpperCase()}</span>
              <b>/</b>
              <strong>{active.toUpperCase()}</strong>
            </div>
          </div>
          <div className="top-actions" ref={topActionsRef}>
            <button
              type="button"
              className="icon-button bell"
              aria-label="Notificaciones"
              aria-expanded={notificationsOpen}
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Bell size={18} />
              <i />
            </button>
            <button
              type="button"
              className="profile-trigger"
              onClick={() => navigate("Profile")}
              aria-label="Abrir perfil"
            >
              <span className="top-avatar">{initials}</span>
              <span className="profile-trigger-name">{settings.displayName}</span>
            </button>
            {authUser ? (
              <button
                type="button"
                className="topbar-auth-btn"
                onClick={handleSignOut}
                title="Cerrar sesión"
                aria-label="Cerrar sesión"
              >
                <LogOut size={14} />
                <span>Salir</span>
              </button>
            ) : isFirebaseClientConfigured ? (
              <button
                type="button"
                className="topbar-auth-btn"
                onClick={() => setGuestMode(false)}
                title="Iniciar sesión"
                aria-label="Iniciar sesión"
              >
                <LogIn size={14} />
                <span>Entrar</span>
              </button>
            ) : null}
            {notificationsOpen && (
              <div className="header-popover notifications-popover">
                <strong>Resumen de hoy ({selectedDateKey})</strong>
                <button type="button" onClick={() => navigate("Secciones", "Ciencia")}>
                  <b>Radar Científico · ES / EN</b>
                  <span>Cosas de listos / Smart Things to Say on a First Date.</span>
                </button>
                <button type="button" onClick={() => navigate("Estadísticas")}>
                  <b>Estado de APIs y evolución</b>
                  <span>Revisa qué conectores faltan y tutoriales.</span>
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="page-content">
          {!loaded ? (
            <div className="loading-state">
              <span className="live-dot" /> Preparando tus secciones…
            </div>
          ) : active === "Dashboard" ? (
            <DashboardPage opportunities={opportunities} flowAccounts={settings.flowAccounts} go={navigate} />
          ) : active === "Secciones" ? (
            <SectionsPage
              opportunities={opportunities}
              initialCategory={initialCategory}
              selectedDateKey={selectedDateKey}
              availableDates={availableDates}
              dailyRadarDoc={dailyRadarDoc}
              radarRunning={radarRunning}
              onSelectDate={handleSelectDate}
              onRunScienceRadar={handleRunScienceRadar}
              onSave={(updated) => {
                setOpportunities((all) => all.map((item) => (item.id === updated.id ? updated : item)));
                setDailyRadarDoc((prev) =>
                  prev
                    ? {
                        ...prev,
                        items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
                        updatedAt: new Date().toISOString(),
                      }
                    : prev,
                );
                void opportunityRepository.saveOpportunityItem(activeUid, updated);
              }}
              notify={notify}
            />
          ) : active === "Estadísticas" ? (
            <StatisticsPage opportunities={opportunities} settings={settings} go={navigate} notify={notify} />
          ) : (
            <ProfilePage
              settings={settings}
              authUser={authUser ? { uid: authUser.uid, email: authUser.email } : null}
              isFirebaseConfigured={isFirebaseClientConfigured}
              firestoreSynced={firestoreSynced}
              firestoreError={firestoreError}
              onSyncFirestore={handleSyncFirestore}
              onSignOut={handleSignOut}
              onOpenAuth={() => setGuestMode(false)}
              onSave={setSettings}
              notify={notify}
            />
          )}
        </div>
        {toast && (
          <div className="toast" role="status" aria-live="polite">
            <span className="toast-check">✓</span>
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
