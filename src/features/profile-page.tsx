"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Database, ExternalLink, Save, UserRound } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logos";
import type { UserSettings } from "@/lib/app-types";
import { contentCategories, type ContentCategory } from "@/lib/content-opportunities";
import {
  buildFirestoreAccountPayload,
  firestorePaths,
  normalizeSocialAccounts,
  normalizeUserId,
} from "@/lib/firebase-schema";
import { findDuplicateFlowEmails, getFlowDashboardUrl, normalizeFlowAccounts } from "@/lib/flow-accounts";

export function ProfilePage({
  settings,
  onSave,
  notify,
}: {
  settings: UserSettings;
  onSave: (settings: UserSettings) => void;
  notify: (message: string) => void;
}) {
  const [draft, setDraft] = useState<UserSettings>(() => ({
    ...settings,
    flowAccounts: settings.flowAccounts.map((account) => ({ ...account })),
    socialAccounts: settings.socialAccounts.map((account) => ({ ...account })),
  }));
  const [socialSection, setSocialSection] = useState<ContentCategory>("Personal");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft({
      ...settings,
      flowAccounts: settings.flowAccounts.map((account) => ({ ...account })),
      socialAccounts: settings.socialAccounts.map((account) => ({ ...account })),
    });
  }, [settings]);

  const normalizedUid = normalizeUserId(draft.userId);
  const sectionSocialAccounts = draft.socialAccounts.filter((item) => item.section === socialSection);

  function updateSocialAccount(id: string, patch: { handle?: string; channelId?: string }) {
    setError("");
    setDraft((current) => ({
      ...current,
      socialAccounts: current.socialAccounts.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    }));
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = draft.displayName.trim();
    if (!trimmedName) {
      setError("Introduce un nombre visible para tu cuenta.");
      return;
    }

    const duplicates = findDuplicateFlowEmails(draft.flowAccounts);
    if (duplicates.length > 0) {
      setError("Cada acceso de Google Flow debe tener un correo distinto.");
      notify("No se guardó: hay correos repetidos en Google Flow.");
      return;
    }

    const normalized: UserSettings = {
      userId: normalizeUserId(draft.userId),
      displayName: trimmedName,
      workspaceName: draft.workspaceName.trim() || "BotViral Studio",
      email: draft.email.trim().toLowerCase(),
      flowAccounts: normalizeFlowAccounts(draft.flowAccounts),
      socialAccounts: normalizeSocialAccounts(draft.socialAccounts),
      updatedAt: new Date().toISOString(),
    };
    setError("");
    setDraft(normalized);
    onSave(normalized);
    notify("Cuenta y canales guardados (listos para Firestore).");
  }

  async function copyFirestoreSchema() {
    const payload = buildFirestoreAccountPayload(draft);
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      notify("Esquema de colecciones Firestore copiado.");
    } catch {
      notify("No se pudo copiar el JSON automáticamente.");
    }
  }

  return <>
    <section className="page-title new-page-title">
      <div>
        <span className="eyebrow">CUENTA REAL / FIRESTORE SCHEMA</span>
        <h1>Profile<span className="title-period">.</span></h1>
        <p className="subtitle">
          Configura tu cuenta principal, tus canales de YouTube/TikTok/Instagram por sección y las tres cuentas de Google Flow.
        </p>
      </div>
      <div className="date-stamp"><span>DOCUMENTO ID</span><b><UserRound size={18}/> <small>{normalizedUid}</small></b></div>
    </section>

    <form className="profile-settings-form" onSubmit={handleSubmit}>
      <section className="profile-settings-block">
        <div className="profile-block-head">
          <span className="eyebrow">01 / CUENTA PRINCIPAL</span>
          <h2>Datos de tu cuenta</h2>
          <p>Se mapeará al documento <code>{firestorePaths.userDoc(normalizedUid)}</code> en Cloud Firestore.</p>
        </div>
        <div className="profile-fields-grid">
          <label>
            Nombre del creador
            <input
              value={draft.displayName}
              required
              placeholder="Gabriel Cerrejón"
              onChange={(event) => {
                setError("");
                setDraft((current) => ({ ...current, displayName: event.target.value }));
              }}
            />
          </label>
          <label>
            Workspace / Marca
            <input
              value={draft.workspaceName}
              required
              placeholder="BotViral Studio"
              onChange={(event) => {
                setError("");
                setDraft((current) => ({ ...current, workspaceName: event.target.value }));
              }}
            />
          </label>
          <label>
            Correo principal de la cuenta
            <input
              type="email"
              value={draft.email}
              placeholder="tu-correo@gmail.com"
              onChange={(event) => {
                setError("");
                setDraft((current) => ({ ...current, email: event.target.value }));
              }}
            />
          </label>
          <label>
            ID de usuario Firebase (UID / slug)
            <input
              value={draft.userId}
              placeholder="gabriel-cerrejon"
              onChange={(event) => {
                setError("");
                setDraft((current) => ({ ...current, userId: event.target.value }));
              }}
            />
          </label>
        </div>
      </section>

      <section className="profile-settings-block">
        <div className="profile-block-head">
          <span className="eyebrow">02 / CANALES SOCIALES</span>
          <h2>Cuentas por sección</h2>
          <p>
            Asocia tus cuentas de YouTube, TikTok e Instagram en cada línea editorial para cruzar estadísticas reales en <code>{firestorePaths.socialAccounts(normalizedUid)}</code>.
          </p>
        </div>
        <div className="social-accounts-editor">
          <div className="social-section-tabs" role="tablist" aria-label="Sección de canales sociales">
            {contentCategories.map((cat) => (
              <button
                type="button"
                role="tab"
                aria-selected={socialSection === cat}
                className={socialSection === cat ? "active" : ""}
                key={cat}
                onClick={() => setSocialSection(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="social-channel-grid">
            {sectionSocialAccounts.map((acc) => (
              <div className="social-channel-card" key={acc.id}>
                <div className="social-channel-head">
                  <BrandLogo brand={acc.platform} size="sm" />
                  <div>
                    <b>{acc.label}</b>
                    <small>{firestorePaths.socialAccountDoc(normalizedUid, acc.id)}</small>
                  </div>
                </div>
                <label>
                  @Handle o usuario
                  <input
                    value={acc.handle}
                    placeholder={`@${socialSection.toLowerCase()}_${acc.platform}`}
                    onChange={(event) => updateSocialAccount(acc.id, { handle: event.target.value })}
                  />
                </label>
                {acc.platform === "youtube" && (
                  <label>
                    Channel ID (opcional, para YouTube API)
                    <input
                      value={acc.channelId}
                      placeholder="UC..."
                      onChange={(event) => updateSocialAccount(acc.id, { channelId: event.target.value })}
                    />
                  </label>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="profile-settings-block">
        <div className="profile-block-head">
          <span className="eyebrow">03 / GOOGLE FLOW</span>
          <h2>Cuentas asociadas</h2>
          <p>Cada acceso usa una cuenta Google distinta mediante AccountChooser / authuser y su sección asignada.</p>
        </div>
        <div className="flow-account-settings">
          {draft.flowAccounts.map((account, index) => {
            const label = account.name.trim() || `Cuenta Google ${index + 1}`;
            const flowUrl = getFlowDashboardUrl(account, index);
            return <div className="flow-account-setting" key={account.id ?? index}>
              <span className="flow-account-number">0{index + 1}</span>
              <span className="flow-account-mobile-label">{label}</span>
              <label>
                Nombre
                <input
                  value={account.name}
                  placeholder={`Cuenta ${index + 1}`}
                  onChange={(event) => {
                    setError("");
                    setDraft((current) => ({
                      ...current,
                      flowAccounts: current.flowAccounts.map((item, i) =>
                        i === index ? { ...item, name: event.target.value } : item,
                      ),
                    }));
                  }}
                />
              </label>
              <label>
                Correo Google
                <input
                  type="email"
                  value={account.email}
                  placeholder="nombre@gmail.com"
                  onChange={(event) => {
                    setError("");
                    setDraft((current) => ({
                      ...current,
                      flowAccounts: current.flowAccounts.map((item, i) =>
                        i === index ? { ...item, email: event.target.value } : item,
                      ),
                    }));
                  }}
                />
              </label>
              <label>
                Sección
                <select
                  value={account.assignedSection ?? contentCategories[index] ?? "Personal"}
                  onChange={(event) => {
                    setError("");
                    setDraft((current) => ({
                      ...current,
                      flowAccounts: current.flowAccounts.map((item, i) =>
                        i === index ? { ...item, assignedSection: event.target.value as ContentCategory } : item,
                      ),
                    }));
                  }}
                >
                  {contentCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </label>
              <a href={flowUrl} target="_blank" rel="noopener noreferrer" title={`Abrir Google Flow (${label})`} aria-label={`Abrir Google Flow (${label})`}><ExternalLink size={15}/></a>
            </div>;
          })}
          {error && <p className="profile-error" role="alert">{error}</p>}
          <div className="profile-flow-note"><span className="demo-dot"/> Cada acceso abre su propia cuenta. Google puede pedirte iniciar sesión si esa cuenta no está activa en el navegador.</div>
        </div>
      </section>

      <section className="profile-settings-block">
        <div className="profile-block-head">
          <span className="eyebrow">04 / COLECCIONES FIRESTORE</span>
          <h2>Estructura preparada</h2>
          <p>Colecciones listas para guardar tu perfil, canales, oportunidades del bot y snapshots diarios en Firebase.</p>
        </div>
        <div className="firestore-paths-box">
          <ul>
            <li><Database size={13}/> <code>{firestorePaths.userDoc(normalizedUid)}</code></li>
            <li><Database size={13}/> <code>{firestorePaths.socialAccounts(normalizedUid)}</code></li>
            <li><Database size={13}/> <code>{firestorePaths.flowAccounts(normalizedUid)}</code></li>
            <li><Database size={13}/> <code>{firestorePaths.dailyOpportunities(normalizedUid, "YYYY-MM-DD")}</code></li>
            <li><Database size={13}/> <code>{firestorePaths.analyticsSnapshots(normalizedUid)}</code></li>
          </ul>
          <button type="button" className="button secondary compact" onClick={copyFirestoreSchema}>
            <Copy size={13}/> Copiar esquema Firestore (JSON)
          </button>
        </div>
      </section>

      <div className="profile-save-row"><span><Check size={14}/> Se guarda en este navegador y coincide con el esquema Firestore</span><button className="button primary" type="submit"><Save size={14}/> Guardar perfil</button></div>
    </form>
  </>;
}
