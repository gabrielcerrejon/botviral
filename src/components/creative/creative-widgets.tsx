import { MoreHorizontal, Play } from "lucide-react";

export function Storyboard() {
  return (
    <div className="storyboard">
      {[
        [
          "00:00–00:02",
          "THE HOOK",
          "Un coche frena en seco; reflejo rojo cruza el parabrisas.",
        ],
        [
          "00:02–00:07",
          "THE CLUE",
          "Un destello distante en el faro. Zoom rápido al símbolo.",
        ],
        [
          "00:07–00:15",
          "THE THEORY",
          "Dos detalles conectan; una pausa para dejar que se vea.",
        ],
        [
          "00:15–00:22",
          "THE DEBATE",
          "Corte a negro. “¿Easter egg o coincidencia?”",
        ],
      ].map((s, i) => (
        <div className="scene" key={s[0]}>
          <span className="scene-time">{s[0]}</span>
          <div className={`scene-thumb scene-${i}`}>
            <span>{String(i + 1).padStart(2, "0")}</span>
            <Play size={12} />
          </div>
          <div>
            <b>{s[1]}</b>
            <p>{s[2]}</p>
          </div>
          <button className="icon-button small">
            <MoreHorizontal size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function AccountCard({
  initials,
  name,
  desc,
  color,
}: {
  initials: string;
  name: string;
  desc: string;
  color: string;
}) {
  return (
    <div className="panel account-card">
      <div className={`account-avatar ${color}`}>{initials}</div>
      <div className="account-card-title">
        <b>{name}</b>
        <span>
          <i /> Cuenta no conectada
        </span>
      </div>
      <p>{desc}</p>
      <div className="account-card-foot">
        <div>
          <span>CONTENIDO</span>
          <b>
            {name === "GTA Intel" ? "Teorías · Easter eggs" : "Clips · Memes"}
          </b>
        </div>
        <button className="button secondary compact">Configurar</button>
      </div>
    </div>
  );
}

