"use client";
import { Plus } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import { RequestCard } from "@/components/opportunities/opportunity-cards";
import type { DashboardPageProps } from "@/lib/types";
import { urgencyFor } from "@/lib/virality";
export function RequestsPage(props: DashboardPageProps) {
 const { filtered, go, addOpportunity, setSelected, editOpportunity } = props;
 return <>
              <PageTitle
                kicker="CONTENT REQUESTS"
                title="Solicitudes de publicación"
                description="Prioriza las ideas por potencial, evidencia y tiempo de oportunidad."
                actions={
                  <button className="button primary" onClick={addOpportunity}>
                    <Plus size={15} /> Crear solicitud
                  </button>
                }
              />
              <div className="request-summary">
                <div>
                  <span className="urgency-dot urgent-dot" />{" "}
                  <b>{filtered.filter((item) => urgencyFor(item.score).tone === "urgent").length}</b>{" "}
                  urgentes
                </div>
                <div>
                  <span className="urgency-dot high-dot" />{" "}
                  <b>{filtered.filter((item) => urgencyFor(item.score).tone === "high").length}</b>{" "}
                  alta oportunidad
                </div>
                <div>
                  <span className="urgency-dot low-dot" />{" "}
                  <b>{filtered.filter((item) => ["low", "unknown"].includes(urgencyFor(item.score).tone)).length}</b>{" "}
                  en observación
                </div>
                <span className="disclaimer">
                  Puntuaciones de muestra · faltan conectar fuentes
                </span>
              </div>
              <div className="request-grid">
                {filtered.map((item) => (
                  <RequestCard
                    key={item.id}
                    item={item}
                    onEdit={() => editOpportunity(item)}
                    onOpen={() => {
                      setSelected(item.id);
                      go("Creative studio");
                    }}
                  />
                ))}
                <button className="new-request-card" onClick={addOpportunity}>
                  <Plus size={20} />
                  <b>Crear solicitud manual</b>
                  <span>Añade una señal que hayas encontrado</span>
                </button>
              </div>
            </>;
}
