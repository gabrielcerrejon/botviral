"use client";
import { Activity, ArrowRight, ChevronDown, Clapperboard, Flame, Link2, MessageCircle, MoreHorizontal, Plus, ShieldCheck, Sparkles, TrendingUp, Upload, Video, Zap } from "lucide-react";
import { Stat } from "@/components/ui/primitives";
import { OpportunityRow } from "@/components/opportunities/opportunity-cards";
import { PipelineStep, MomentumChart } from "@/components/dashboard/overview-widgets";
import { platforms } from "@/lib/demo-data";
import type { DashboardPageProps } from "@/lib/types";
export function OverviewPage(props: DashboardPageProps) {
 const { items, go, notify, addOpportunity, inputRef, setSelected } = props;
 return <>
              <div className="hero-heading">
                <div>
                  <div className="eyebrow">
                    <span className="live-dot" /> THURSDAY, NOV 12, 2026{" "}
                    <span className="eyebrow-sep">/</span> VICE CITY, 25°C
                  </div>
                  <h1>
                    El pulso de <span>Leonida.</span>
                  </h1>
                  <p className="subtitle">
                    Tu centro de inteligencia creativa para detectar, producir y
                    publicar a tiempo.
                  </p>
                </div>
                <div className="hero-buttons">
                  <button
                    className="button secondary"
                    onClick={() => go("Radar")}
                  >
                    <Activity size={15} /> Ver radar
                  </button>
                  <button className="button primary" onClick={addOpportunity}>
                    <Plus size={16} /> Nueva solicitud
                  </button>
                </div>
              </div>
              <div className="stat-grid">
                <Stat
                  icon={<Flame size={17} />}
                  label="Oportunidades activas"
                  value={String(items.length).padStart(2, "0")}
                  delta="4 nuevas hoy"
                  color="orange"
                />
                <Stat
                  icon={<Zap size={17} />}
                  label="Ventana de publicación"
                  value="03:42"
                  delta="2 señales urgentes"
                  color="blue"
                />
                <Stat
                  icon={<MessageCircle size={17} />}
                  label="Conversación detectada"
                  value="5.8k"
                  delta="+32% vs. ayer"
                  color="violet"
                />
                <Stat
                  icon={<Video size={17} />}
                  label="En producción"
                  value="04"
                  delta="2 listos para revisión"
                  color="green"
                />
              </div>
              <div className="dashboard-grid">
                <section className="panel opportunity-panel">
                  <div className="panel-head">
                    <div>
                      <div className="eyebrow muted">
                        INTELLIGENCE FEED <span className="mini-pulse" />
                      </div>
                      <h2>Señales que importan</h2>
                    </div>
                    <button
                      className="text-action"
                      onClick={() => go("Solicitudes")}
                    >
                      Ver todas <ArrowRight size={14} />
                    </button>
                  </div>
                  <div className="table-head">
                    <span>OPORTUNIDAD</span>
                    <span>SEÑAL</span>
                    <span>SCORE</span>
                    <span />
                  </div>
                  {items.slice(0, 4).map((item) => (
                    <OpportunityRow
                      key={item.id}
                      item={item}
                      onClick={() => {
                        setSelected(item.id);
                        go("Solicitudes");
                      }}
                    />
                  ))}
                  <button className="feed-footer" onClick={() => go("Radar")}>
                    <Activity size={14} /> Ver actividad del radar{" "}
                    <ArrowRight size={13} />
                  </button>
                </section>
                <section className="panel chart-panel">
                  <div className="panel-head">
                    <div>
                      <div className="eyebrow muted">
                        CROSS-PLATFORM MOMENTUM
                      </div>
                      <h2>Interés en GTA VI</h2>
                    </div>
                    <button
                      className="select-button"
                      onClick={() =>
                        notify("Rango seleccionado: últimas 24 horas")
                      }
                    >
                      Últimas 24 h <ChevronDown size={13} />
                    </button>
                  </div>
                  <div className="chart-stat">
                    <b>
                      84.2<span>k</span>
                    </b>
                    <span className="trend-up">
                      <TrendingUp size={14} /> 24.8%
                    </span>
                    <small>menciones detectadas</small>
                  </div>
                  <MomentumChart />
                  <div className="chart-legend">
                    <span>
                      <i className="legend-cyan" /> Conversación
                    </span>
                    <span>
                      <i className="legend-orange" /> Referencia habitual
                    </span>
                    <span className="chart-source">
                      Muestra demo · sin conectar
                    </span>
                  </div>
                  <div className="platform-row">
                    {platforms.map((p, i) => (
                      <span key={p}>
                        <i className={`platform-dot p${i}`} />
                        {p}
                        <b>{["+34%", "+28%", "+21%", "+18%", "+12%"][i]}</b>
                      </span>
                    ))}
                  </div>
                </section>
              </div>
              <div className="bottom-grid">
                <section className="panel activity-panel">
                  <div className="panel-head">
                    <div>
                      <div className="eyebrow muted">PIPELINE</div>
                      <h2>Actividad de producción</h2>
                    </div>
                    <button
                      className="icon-button small"
                      onClick={() => go("Creative studio")}
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                  <div className="pipeline">
                    <PipelineStep
                      n="01"
                      title="Research & discovery"
                      count="4 ideas"
                      status="active"
                    />
                    <PipelineStep
                      n="02"
                      title="Creative development"
                      count="4 en curso"
                      status="working"
                    />
                    <PipelineStep
                      n="03"
                      title="Review & approval"
                      count="2 pendientes"
                      status="waiting"
                    />
                    <PipelineStep
                      n="04"
                      title="Published"
                      count="Muestra de ejemplo"
                      status="done"
                      last
                    />
                  </div>
                </section>
                <section className="panel quick-panel">
                  <div className="panel-head">
                    <div>
                      <div className="eyebrow muted">QUICK ACTIONS</div>
                      <h2>De la señal al vídeo</h2>
                    </div>
                    <Sparkles size={17} className="sparkle" />
                  </div>
                  <button
                    className="quick-action"
                    onClick={() => go("Creative studio")}
                  >
                    <span className="quick-icon pink">
                      <Clapperboard size={17} />
                    </span>
                    <span>
                      <b>Crear storyboard</b>
                      <small>Transforma una señal en escenas</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                  <button
                    className="quick-action"
                    onClick={() => inputRef.current?.click()}
                  >
                    <span className="quick-icon cyan">
                      <Upload size={17} />
                    </span>
                    <span>
                      <b>Subir un clip</b>
                      <small>Clasifica y asigna a una cuenta</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                  <button
                    className="quick-action"
                    onClick={() => go("Integraciones")}
                  >
                    <span className="quick-icon amber">
                      <Link2 size={17} />
                    </span>
                    <span>
                      <b>Conectar una fuente</b>
                      <small>YouTube, Reddit, X y más</small>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                </section>
              </div>
              <footer className="dashboard-foot">
                <span>
                  <ShieldCheck size={13} /> Todas las señales conservan fuente y
                  fecha de captura
                </span>
                <span>
                  DEMO WORKSPACE <i /> Los datos visibles son de muestra
                </span>
              </footer>
            </>;
}
