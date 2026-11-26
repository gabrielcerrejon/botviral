"use client";

import { useEffect, useRef, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  Activity,
  Bell,
  ChartNoAxesColumnIncreasing,
  Clapperboard,
  Download,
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
  syncUserWorkspaceToFirestore,
  userSettingsRepository,
} from "@/lib/opportunity-repository";
import {
  createStarterPromptLinks,
  promptLinksRepository,
  type PromptLinkCategory,
  type PromptLinkItem,
} from "@/lib/prompt-links";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const pages: { label: AppSection; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Secciones", icon: Clapperboard },
  { label: "Estadísticas", icon: ChartNoAxesColumnIncreasing },
  { label: "Profile", icon: UserRound },
];

export default function ContentDesk() {
  const [active, setActive] = useState<AppSection>("Dashboard");
  const [selectedDateKey] = useState<string>(() => madridDateKey());
  const [opportunities] = useState<ContentOpportunity[]>([]);
  const [promptLinks, setPromptLinks] = useState<PromptLinkItem[]>(() =>
    createStarterPromptLinks(),
  );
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
  const [initialCategory, setInitialCategory] = useState<PromptLinkCategory>("Todas");
  const [installPromptEvent, setInstallPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const topActionsRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  const activeUid = authUser ? authUser.uid : LOCAL_GUEST_UID;
  const loaded = loadedForUid === activeUid;

  // Register PWA service worker and listen for install prompt
  useEffect(() => {
    if (typeof window === "undefined") return;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    function handleBeforeInstallPrompt(event: Event) {
      event.preventDefault();
      setInstallPromptEvent(event as BeforeInstallPromptEvent);
    }

    function handleAppInstalled() {
      setInstallPromptEvent(null);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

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
      const [linksList, settingsResult] = await Promise.all([
        promptLinksRepository.loadLinks(activeUid),
        userSettingsRepository.loadSettings(
          activeUid,
          authUser ? { displayName: authUser.displayName, email: authUser.email } : undefined,
        ),
      ]);
      if (cancelled) return;

      setPromptLinks(linksList);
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
  }, [authReady, authUser, guestMode, activeUid]);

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
    if (category) {
      setInitialCategory(category);
    } else if (page === "Secciones") {
      setInitialCategory("Todas");
    }
    setNotificationsOpen(false);
    setMobileNavOpen(false);
    setActive(page);
  }

  function handleSavePromptLinks(nextLinks: PromptLinkItem[]) {
    setPromptLinks(nextLinks);
    void promptLinksRepository.saveLinks(activeUid, nextLinks);
  }

  async function handleInstallApp() {
    if (!installPromptEvent) return;
    try {
      await installPromptEvent.prompt();
      const choice = await installPromptEvent.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPromptEvent(null);
        notify("BotViral instalada como Web App.");
      }
    } catch {
      notify("Puedes instalar la app desde el menú del navegador («Instalar aplicación» o «Añadir a pantalla de inicio»).");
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
    const [res] = await Promise.all([
      syncUserWorkspaceToFirestore(
        activeUid,
        settings,
        selectedDateKey,
        opportunities,
      ),
      promptLinksRepository.saveLinks(activeUid, promptLinks),
    ]);
    setFirestoreSynced(res.ok);
    setFirestoreError(res.ok ? "" : res.error ?? "error");
    notify(res.ok ? "Colecciones y botones sincronizados en Firestore." : res.error ?? "Error al sincronizar.");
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
    : "GUARDADO LOCAL";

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
                {label === "Secciones" && promptLinks.length > 0 && <em>{promptLinks.length}</em>}
              </button>
            ))}
          </nav>
        </div>
        <div className="sidebar-system">
          <div className="sidebar-system-mark">
            <Activity size={15} />
            <span>PROMPT SYSTEMS HUB</span>
          </div>
          <b>
            {loaded
              ? `${promptLinks.length} ${promptLinks.length === 1 ? "enlace configurado" : "enlaces configurados"}`
              : "Preparando el panel"}
          </b>
          <p>Accesos directos con tus propios logos a ChatGPT, Flow y sistemas de prompts.</p>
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
            {installPromptEvent && (
              <button
                type="button"
                className="topbar-auth-btn"
                onClick={handleInstallApp}
                title="Instalar BotViral como Web App"
              >
                <Download size={14} />
                <span>Instalar App</span>
              </button>
            )}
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
                <strong>Accesos rápidos ({selectedDateKey})</strong>
                <button type="button" onClick={() => navigate("Secciones")}>
                  <b>Botones de sistemas de prompts ({promptLinks.length})</b>
                  <span>Añade o edita enlaces directos y logos en Secciones.</span>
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
            <DashboardPage
              promptLinks={promptLinks}
              flowAccounts={settings.flowAccounts}
              go={navigate}
            />
          ) : active === "Secciones" ? (
            <SectionsPage
              promptLinks={promptLinks}
              initialCategory={initialCategory}
              onSaveLinks={handleSavePromptLinks}
              notify={notify}
            />
          ) : active === "Estadísticas" ? (
            <StatisticsPage
              opportunities={opportunities}
              settings={settings}
              go={navigate}
              notify={notify}
            />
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
