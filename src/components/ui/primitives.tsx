import { ArrowDownRight, ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { urgencyFor } from "@/lib/virality";

export function Stat({
  icon,
  label,
  value,
  delta,
  color,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  delta: string;
  color: string;
}) {
  return (
    <div className="panel stat-card">
      <div className={`stat-icon ${color}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-delta">
        <ArrowDownRight size={13} />
        {delta}
      </div>
      <div className="stat-decoration" />
    </div>
  );
}


export function PageTitle({
  kicker,
  title,
  description,
  actions,
}: {
  kicker: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <div className="eyebrow muted">{kicker}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions && <div className="page-title-actions">{actions}</div>}
    </div>
  );
}


export function Urgency({ score }: { score: number | null }) {
  const { label, tone } = urgencyFor(score);
  return (
    <span className={`urgency ${tone}`}>
      <i />
      {label}
    </span>
  );
}


export function Integration({
  name,
  desc,
  icon,
  color,
  env,
  ready = false,
  manual = false,
}: {
  name: string;
  desc: string;
  icon: ReactNode;
  color: string;
  env: string;
  ready?: boolean;
  manual?: boolean;
}) {
  return (
    <div className="panel integration-card">
      <div className="integration-card-top">
        <span className={`integration-icon ${color}`}>{icon}</span>
        <span className={`connect-state ${ready ? "is-ready" : ""}`}>
          <i />{" "}
          {manual
            ? "Handoff manual"
            : ready
              ? "Variables detectadas"
              : "No conectado"}
        </span>
      </div>
      <h3>{name}</h3>
      <p>{desc}</p>
      <div className="integration-env">
        <code>{env}</code>
        <span>{manual ? "MANUAL" : "ENV"}</span>
      </div>
      <button
        onClick={() => {
          navigator.clipboard?.writeText(env);
        }}
      >
        Copiar configuración <ArrowRight size={13} />
      </button>
    </div>
  );
}
