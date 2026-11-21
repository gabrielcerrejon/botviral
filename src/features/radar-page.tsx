"use client";
import { Filter, Zap } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import { OpportunityRow, OpportunityDetail } from "@/components/opportunities/opportunity-cards";
import type { DashboardPageProps } from "@/lib/types";
export function RadarPage(props: DashboardPageProps) {
 const { filtered, current, go, notify, filter, setFilter, selected, setSelected } = props;
 return <>
              <PageTitle
                kicker="TREND SCANNER"
                title="Radar de tendencias"
                description="Señales multiplataforma, con evidencias, frescura y huecos de datos visibles."
                actions={
                  <button
                    className="button primary"
                    onClick={() =>
                      notify("Radar pendiente de conectar fuentes autorizadas.")
                    }
                  >
                    <Zap size={15} /> Ejecutar escaneo
                  </button>
                }
              />
              <div className="filter-bar">
                <div className="filter-tabs">
                  {[
                    "Todas",
                    "Easter eggs",
                    "Meme",
                    "Teoría",
                    "Comparativa",
                  ].map((f) => (
                    <button
                      className={filter === f ? "on" : ""}
                      key={f}
                      onClick={() => setFilter(f)}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <button
                  className="button secondary compact"
                  onClick={() =>
                    notify("Filtros avanzados listos para ampliar")
                  }
                >
                  <Filter size={14} /> Filtros
                </button>
              </div>
              <div className="radar-layout">
                <section className="panel radar-list">
                  <div className="table-head">
                    <span>OPORTUNIDAD / ORIGEN</span>
                    <span>VELOCIDAD</span>
                    <span>VIRALITY SCORE</span>
                    <span>URGENCIA</span>
                  </div>
                  {filtered.map((item) => (
                    <OpportunityRow
                      key={item.id}
                      item={item}
                      onClick={() => setSelected(item.id)}
                      active={selected === item.id}
                    />
                  ))}
                </section>
                <OpportunityDetail
                  item={current}
                  onCreate={() => go("Creative studio")}
                  onEdit={() => props.editOpportunity(current)}
                />
              </div>
            </>;
}
