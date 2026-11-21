"use client";
import { ArrowRight, Check, Plus, Sparkles, Youtube } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import { Storyboard } from "@/components/creative/creative-widgets";
import type { DashboardPageProps } from "@/lib/types";
export function CreativeStudioPage(props: DashboardPageProps) {
 const { current, go, notify } = props;
 return <>
              <PageTitle
                kicker="VIRAL CREATIVE ENGINE"
                title="Creative studio"
                description="Pasa de una oportunidad con evidencias a un paquete creativo listo para producir."
                actions={
                  <button
                    className="button secondary"
                    onClick={() =>
                      notify("Se guardará al conectar la base de datos.")
                    }
                  >
                    <Check size={15} /> Guardar borrador
                  </button>
                }
              />
              <div className="studio-grid">
                <section className="panel studio-left">
                  <div className="eyebrow muted">01 · OPPORTUNITY</div>
                  <h2>{current?.title || "Selecciona una oportunidad"}</h2>
                  <p className="body-copy">
                    Basado en {current?.source || "ninguna señal seleccionada"}{" "}
                    · <span className="text-cyan">evidencia de ejemplo</span>
                  </p>
                  <div className="source-links">
                    <span className="source-pill">
                      {current?.icon} {current?.source}
                    </span>
                    <span className="source-pill">
                      <Youtube size={13} /> Referencia visual · pendiente
                    </span>
                    <button onClick={() => go("Radar")}>
                      Cambiar señal <ArrowRight size={13} />
                    </button>
                  </div>
                  <div className="divider" />
                  <div className="eyebrow muted">02 · STORYBOARD</div>
                  <Storyboard />
                  <button
                    className="outline-add"
                    onClick={() => notify("Escena añadida al borrador local")}
                  >
                    <Plus size={14} /> Añadir escena
                  </button>
                </section>
                <section className="studio-right">
                  <div className="panel visual-bible">
                    <div className="panel-head">
                      <div>
                        <div className="eyebrow muted">03 · VISUAL BIBLE</div>
                        <h2>Leonida after dark</h2>
                      </div>
                      <Sparkles size={16} className="sparkle" />
                    </div>
                    <div className="swatches">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="bible-meta">
                      <span>
                        ATMÓSFERA<b>Neón tropical / noir</b>
                      </span>
                      <span>
                        TIPOGRAFÍA<b>Condensada editorial</b>
                      </span>
                    </div>
                    <p className="micro-note">
                      Dirección visual original inspirada en Florida. Evita
                      logos, personajes, música y tipografía oficial sin
                      licencia.
                    </p>
                  </div>
                  <div className="panel prompt-panel">
                    <div className="eyebrow muted">
                      04 · GOOGLE FLOW HANDOFF
                    </div>
                    <h2>Prompt de escena</h2>
                    <div className="prompt-text">
                      Vertical 9:16 cinematic night drive through a fictional
                      coastal city, humid neon reflections, original vintage
                      coupe, handheld documentary camera, fast reveal in the
                      first second, editorial magenta and cyan light, no logos,
                      no recognizable characters, no text...
                    </div>
                    <div className="prompt-foot">
                      <span>
                        <Check size={13} /> Continuidad visual definida
                      </span>
                      <button onClick={() => notify("Prompt copiado (demo)")}>
                        Copiar prompt
                      </button>
                    </div>
                  </div>
                  <div className="panel caption-panel">
                    <div className="eyebrow muted">05 · PUBLISHING COPY</div>
                    <h2>Caption sugerido</h2>
                    <p>
                      ¿Tú también habrías pasado de largo? 👀 Hay detalles en
                      Leonida que igual cuentan más de lo que parece. ¿Easter
                      egg o pura teoría?
                    </p>
                    <div className="caption-foot">
                      <span>#GTA6 #ViceCity #Gaming</span>
                      <button onClick={() => notify("Caption copiado (demo)")}>
                        Copiar
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </>;
}
