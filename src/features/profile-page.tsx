"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, Save, UserRound } from "lucide-react";
import type { UserSettings } from "@/lib/app-types";
import { findDuplicateFlowEmails, getFlowDashboardUrl, normalizeFlowAccounts } from "@/lib/flow-accounts";

export function ProfilePage({ settings, onSave, notify }: { settings: UserSettings; onSave: (settings: UserSettings) => void; notify: (message: string) => void }) {
  const [draft, setDraft] = useState<UserSettings>(() => ({
    displayName: settings.displayName,
    flowAccounts: settings.flowAccounts.map((account) => ({ ...account })),
  }));
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft({
      displayName: settings.displayName,
      flowAccounts: settings.flowAccounts.map((account) => ({ ...account })),
    });
  }, [settings]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = draft.displayName.trim();
    if (!trimmedName) {
      setError("Introduce un nombre visible.");
      return;
    }

    const duplicates = findDuplicateFlowEmails(draft.flowAccounts);
    if (duplicates.length > 0) {
      setError("Cada acceso de Google Flow debe tener un correo distinto.");
      notify("No se guardó: hay correos repetidos en Google Flow.");
      return;
    }

    const normalized: UserSettings = {
      displayName: trimmedName,
      flowAccounts: normalizeFlowAccounts(draft.flowAccounts),
    };
    setError("");
    setDraft(normalized);
    onSave(normalized);
    notify("Perfil guardado en este navegador.");
  }

  return <>
    <section className="page-title new-page-title"><div><span className="eyebrow">PREFERENCIAS / CUENTAS</span><h1>Profile<span className="title-period">.</span></h1><p className="subtitle">Configura tu nombre y las tres cuentas que abrirán Google Flow.</p></div><div className="date-stamp"><span>PERFIL</span><b><UserRound size={19}/></b></div></section>
    <form className="profile-settings-form" onSubmit={handleSubmit}>
      <section className="profile-settings-block"><div className="profile-block-head"><span className="eyebrow">01 / USUARIO</span><h2>Tu perfil</h2><p>El nombre aparecerá en la cabecera de la aplicación.</p></div><label>Nombre visible<input value={draft.displayName} required onChange={(event) => { setError(""); setDraft((current) => ({ ...current, displayName: event.target.value })); }}/></label></section>
      <section className="profile-settings-block">
        <div className="profile-block-head"><span className="eyebrow">02 / GOOGLE FLOW</span><h2>Cuentas asociadas</h2><p>Guarda el correo de cada cuenta. Flow se abrirá con ese correo seleccionado si ya has iniciado sesión en el navegador.</p></div>
        <div className="flow-account-settings">
          {draft.flowAccounts.map((account, index) => {
            const label = account.name.trim() || `Cuenta Google ${index + 1}`;
            const flowUrl = getFlowDashboardUrl(account, index);
            return <div className="flow-account-setting" key={account.id ?? index}>
              <span className="flow-account-number">0{index + 1}</span>
              <label>Nombre<input value={account.name} placeholder={`Cuenta ${index + 1}`} onChange={(event) => { setError(""); setDraft((current) => ({ ...current, flowAccounts: current.flowAccounts.map((item, i) => i === index ? { ...item, name: event.target.value } : item) })); }}/></label>
              <label>Correo Google<input type="email" value={account.email} placeholder="nombre@gmail.com" onChange={(event) => { setError(""); setDraft((current) => ({ ...current, flowAccounts: current.flowAccounts.map((item, i) => i === index ? { ...item, email: event.target.value } : item) })); }}/></label>
              <a href={flowUrl} target="_blank" rel="noopener noreferrer" title={`Abrir Google Flow (${label})`} aria-label={`Abrir Google Flow (${label})`}><ExternalLink size={15}/></a>
            </div>;
          })}
          {error && <p className="profile-error" role="alert">{error}</p>}
        </div>
        <div className="profile-flow-note"><span className="demo-dot"/> Cada acceso usa una cuenta distinta mediante AccountChooser / authuser. Google puede pedirte iniciar sesión si esa cuenta no está activa en el navegador.</div>
      </section>
      <div className="profile-save-row"><span><Check size={14}/> Se guarda en este navegador</span><button className="button primary" type="submit"><Save size={14}/> Guardar perfil</button></div>
    </form>
  </>;
}
