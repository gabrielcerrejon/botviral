"use client";

import { useState } from "react";
import { ArrowRight, Lock, Mail, UserRound } from "lucide-react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from "firebase/auth";
import { firebaseAuth, googleAuthProvider } from "@/lib/firebase-client";

function formatAuthError(error: unknown): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Correo o contraseña incorrectos.";
    case "auth/email-already-in-use":
      return "Ya existe una cuenta registrada con ese correo.";
    case "auth/weak-password":
      return "La contraseña debe tener al menos 6 caracteres.";
    case "auth/invalid-email":
      return "Introduce un correo electrónico válido.";
    case "auth/popup-closed-by-user":
      return "Se cerró la ventana de Google antes de completar el acceso.";
    case "auth/unauthorized-domain":
      return "Dominio no autorizado en Firebase Auth (añádelo en Authentication → Settings → Authorized domains).";
    case "auth/operation-not-allowed":
      return "Activa Google o Correo/Contraseña en Firebase Console → Authentication → Sign-in method.";
    default:
      return error instanceof Error ? error.message : "No se pudo completar el inicio de sesión.";
  }
}

export function AuthScreen({ onContinueGuest }: { onContinueGuest: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleGoogleSignIn() {
    if (!firebaseAuth) return;
    setError("");
    setBusy(true);
    try {
      await signInWithPopup(firebaseAuth, googleAuthProvider);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!firebaseAuth) return;
    setError("");
    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setError("Introduce un correo válido y una contraseña de al menos 6 caracteres.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "register") {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
        const trimmedName = name.trim();
        if (trimmedName) {
          await updateProfile(cred.user, { displayName: trimmedName });
        }
      } else {
        await signInWithEmailAndPassword(firebaseAuth, trimmedEmail, password);
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-card" aria-label="Acceso a BotViral">
        <div className="auth-brand">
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
        </div>

        <div className="auth-heading">
          <span className="eyebrow">ACCESO MULTIUSUARIO</span>
          <h1>{mode === "login" ? "Inicia sesión." : "Crea tu cuenta."}</h1>
          <p>Cada usuario guarda de forma independiente sus canales, cuentas de Flow, ideas y estadísticas en Cloud Firestore.</p>
        </div>

        <button
          type="button"
          className="auth-google-btn"
          onClick={handleGoogleSignIn}
          disabled={busy}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.8-5H1.2v3.1A12 12 0 0 0 12 24Z" />
            <path fill="#FBBC05" d="M5.2 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.2a12 12 0 0 0 0 10.8l4-3.1Z" />
            <path fill="#EA4335" d="M12 4.7c1.8 0 3.3.6 4.6 1.8l3.4-3.4A11.9 11.9 0 0 0 12 0 12 12 0 0 0 1.2 6.6l4 3.1c1-2.9 3.7-5 6.8-5Z" />
          </svg>
          <span>Continuar con Google</span>
        </button>

        <div className="auth-divider"><span>O CON TU CORREO</span></div>

        <div className="auth-tabs" role="tablist" aria-label="Modo de acceso">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "active" : ""}
            onClick={() => { setMode("login"); setError(""); }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "active" : ""}
            onClick={() => { setMode("register"); setError(""); }}
          >
            Crear cuenta
          </button>
        </div>

        <form className="auth-form" onSubmit={handleEmailSubmit}>
          {mode === "register" && (
            <label>
              <span><UserRound size={12} /> Nombre visible</span>
              <input
                type="text"
                value={name}
                placeholder="Tu nombre"
                required
                onChange={(event) => { setName(event.target.value); setError(""); }}
              />
            </label>
          )}
          <label>
            <span><Mail size={12} /> Correo electrónico</span>
            <input
              type="email"
              value={email}
              placeholder="correo@ejemplo.com"
              required
              autoComplete="email"
              onChange={(event) => { setEmail(event.target.value); setError(""); }}
            />
          </label>
          <label>
            <span><Lock size={12} /> Contraseña</span>
            <input
              type="password"
              value={password}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              onChange={(event) => { setPassword(event.target.value); setError(""); }}
            />
          </label>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <button type="submit" className="button primary auth-submit-btn" disabled={busy}>
            <span>{busy ? "Conectando…" : mode === "login" ? "Entrar en mi workspace" : "Crear mi workspace"}</span>
            <ArrowRight size={15} />
          </button>
        </form>

        <button type="button" className="auth-guest-btn" onClick={onContinueGuest}>
          Continuar en modo demo local (sin cuenta)
        </button>
      </section>
    </div>
  );
}
