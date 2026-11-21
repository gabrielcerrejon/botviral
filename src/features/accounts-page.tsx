"use client";
import { ArrowRight, Plus, Settings2 } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import { AccountCard } from "@/components/creative/creative-widgets";
import type { DashboardPageProps } from "@/lib/types";
export function AccountsPage(props: DashboardPageProps) {
 const { go, notify } = props;
 return <>
              <PageTitle
                kicker="CHANNELS & DESTINATIONS"
                title="Cuentas conectadas"
                description="Asigna contenido por línea editorial. La conexión y permisos se completan en integraciones."
                actions={
                  <button
                    className="button primary"
                    onClick={() => go("Integraciones")}
                  >
                    <Plus size={15} /> Conectar cuenta
                  </button>
                }
              />
              <div className="accounts-grid">
                <AccountCard
                  initials="GI"
                  name="GTA Intel"
                  desc="Teorías · Easter eggs · Comparativas"
                  color="account-purple"
                />
                <AccountCard
                  initials="GM"
                  name="GTA Moments"
                  desc="Clips autorizados · Reacciones · Memes"
                  color="account-orange"
                />
                <div
                  className="account-add"
                  onClick={() => go("Integraciones")}
                >
                  <Plus size={19} />
                  <b>Añadir cuenta social</b>
                  <span>Instagram, YouTube Shorts...</span>
                </div>
              </div>
              <div className="panel assignment-panel">
                <div className="panel-head">
                  <div>
                    <div className="eyebrow muted">ROUTING RULES</div>
                    <h2>Reglas de asignación editorial</h2>
                  </div>
                  <button
                    className="button secondary compact"
                    onClick={() =>
                      notify("Editor de reglas pendiente de persistencia")
                    }
                  >
                    <Settings2 size={14} /> Editar reglas
                  </button>
                </div>
                <div className="rule-row">
                  <span className="rule-kind theory">
                    Teorías / Easter eggs / comparativas
                  </span>
                  <ArrowRight size={15} />
                  <b>GTA Intel</b>
                  <span className="rule-why">Debate e investigación</span>
                </div>
                <div className="rule-row">
                  <span className="rule-kind meme">
                    Memes / reacciones / clips
                  </span>
                  <ArrowRight size={15} />
                  <b>GTA Moments</b>
                  <span className="rule-why">Entretenimiento y comunidad</span>
                </div>
              </div>
            </>;
}
