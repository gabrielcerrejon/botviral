import { ArrowRight, Link2, MessageCircle, MoreHorizontal, Pencil, Sparkles } from "lucide-react";
import { Urgency } from "@/components/ui/primitives";
import type { Opportunity } from "@/lib/types";

export function OpportunityRow({
  item,
  onClick,
  active = false,
}: {
  item: Opportunity;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      className={`opportunity-row ${active ? "row-active" : ""}`}
      onClick={onClick}
    >
      <div className="opp-main">
        <span
          className={`source-icon icon-${item.icon === "R" ? "reddit" : item.icon === "▶" ? "youtube" : "x"}`}
        >
          {item.icon}
        </span>
        <span>
          <b>{item.title}</b>
          <small>
            {item.source} <i /> {item.when}
          </small>
        </span>
      </div>
      <div className="signal-cell">
        <span className="signal-line">
          <i
            style={{
              height: item.score ? `${Math.max(25, item.score * 210)}%` : "25%",
            }}
          />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span>{item.signal}</span>
      </div>
      <div className="score-cell">
        <b>{item.score === null ? "—" : item.score.toFixed(2)}</b>
        <small>ABCD</small>
      </div>
      <Urgency score={item.score} />
    </button>
  );
}


export function OpportunityDetail({
  item,
  onCreate,
  onEdit,
}: {
  item?: Opportunity;
  onCreate: () => void;
  onEdit: () => void;
}) {
  if (!item)
    return (
      <aside className="panel detail-card">
        Selecciona una señal para ver sus evidencias.
      </aside>
    );
  return (
    <aside className="panel detail-card">
      <div className="detail-top">
        <span className="eyebrow muted">OPPORTUNITY DETAIL</span>
        <button className="icon-button small" onClick={onEdit} aria-label="Editar solicitud">
          <Pencil size={14} />
        </button>
      </div>
      <span className="kind-label">{item.kind}</span>
      <h2>{item.title}</h2>
      <p className="detail-origin">
        {item.source} · {item.when}
      </p>
      <div className="detail-score">
        <div>
          <span>VIRALITY SCORE</span>
          <b>{item.score === null ? "—" : item.score.toFixed(2)}</b>
        </div>
        <Urgency score={item.score} />
      </div>
      <div className="formula">
        <b>PRODUCTO A × B × C × D</b>
        <div>
          {[item.a, item.b, item.c, item.d].map((v, i) => (
            <span key={i}>
              <small>{["A", "B", "C", "D"][i]}</small>
              {v}
            </span>
          ))}
        </div>
      </div>
      <div className="detail-section">
        <b>
          <Link2 size={14} /> Evidencias de origen
        </b>
        <a href="#sources" onClick={(e) => e.preventDefault()}>
          {item.source} <ArrowRight size={12} />
        </a>
        <small>
          URL verificable y timestamp: pendiente de conectar fuentes reales.
        </small>
      </div>
      <div className="detail-section">
        <b>
          <MessageCircle size={14} /> Conversación
        </b>
        <p>
          {item.comments} comentarios · dato de muestra, sujeto a validación.
        </p>
      </div>
      <div className="confidence">
        <span>CONFIANZA</span>
        <b>
          {item.score === null
            ? "Baja · datos incompletos"
            : "Media · mock data"}
        </b>
        <div>
          <i
            style={{
              width:
                item.score === null
                  ? "16%"
                  : `${Math.round(item.score * 240 + 25)}%`,
            }}
          />
        </div>
      </div>
      <button className="button primary full" onClick={onCreate}>
        <Sparkles size={14} /> Crear paquete creativo
      </button>
    </aside>
  );
}

export function RequestCard({
  item,
  onOpen,
  onEdit,
}: {
  item: Opportunity;
  onOpen: () => void;
  onEdit: () => void;
}) {
  return (
    <article className="panel request-card">
      <button className="request-card-main" onClick={onOpen}>
      <div className="request-card-top">
        <span className="kind-label">{item.kind}</span>
        <Urgency score={item.score} />
      </div>
      <h2>{item.title}</h2>
      <p>
        {item.source} <i /> {item.when}
      </p>
      <div className="request-score">
        <span>
          VIRALITY SCORE{" "}
          <b>{item.score === null ? "—" : item.score.toFixed(2)}</b>
        </span>
        <span>{item.comments} comentarios</span>
      </div>
      <div className="request-card-foot">
        <span className="account-mini">
          {item.account === "GTA Intel"
            ? "GI"
            : item.account === "GTA Moments"
              ? "GM"
              : "—"}
        </span>
        <span>{item.account}</span>
        <em>{item.status}</em>
        <ArrowRight size={14} />
      </div>
      </button>
      <button className="request-card-edit" onClick={onEdit}><Pencil size={12} /> Editar</button>
    </article>
  );
}

