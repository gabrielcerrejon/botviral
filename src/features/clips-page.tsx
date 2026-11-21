"use client";
import { ArrowRight, Play, ShieldCheck, Upload } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import type { DashboardPageProps } from "@/lib/types";
export function ClipsPage(props: DashboardPageProps) {
 const { current, go, notify, inputRef } = props;
 return <>
              <PageTitle
                kicker="CREATOR MOMENTS"
                title="Clip desk"
                description="Momentos de creadores autorizados, listos para revisión y edición."
                actions={
                  <button
                    className="button primary"
                    onClick={() => inputRef.current?.click()}
                  >
                    <Upload size={15} /> Importar clip
                  </button>
                }
              />
              <div className="rights-banner">
                <ShieldCheck size={17} />
                <span>
                  <b>Permiso y atribución primero.</b> Solo procesa clips con
                  autorización documentada del creador y uso permitido. Una
                  atribución por sí sola no concede licencia.
                </span>
                <button onClick={() => go("Integraciones")}>
                  Ver flujo de derechos <ArrowRight size={13} />
                </button>
              </div>
              <div className="clip-grid">
                {[
                  "Reacción al primer vistazo del mapa",
                  "El streamer que descubre el detalle del coche",
                  "Fails imposibles en Vice City",
                ].map((t, i) => (
                  <div className="panel clip-card" key={t}>
                    <div className={`clip-thumb thumb-${i}`}>
                      <button onClick={() => notify("Preview de muestra")}>
                        <Play size={18} fill="currentColor" />
                      </button>
                      <span>00:{["18", "32", "24"][i]}</span>
                      <div className="clip-label">CLIP DE EJEMPLO</div>
                    </div>
                    <div className="clip-info">
                      <div>
                        <b>{t}</b>
                        <small>
                          {
                            [
                              "Creator autorizado · permiso vigente",
                              "Pendiente de confirmar derechos",
                              "Creator autorizado · permiso vigente",
                            ][i]
                          }
                        </small>
                      </div>
                      <span
                        className={`permission ${i === 1 ? "pending" : ""}`}
                      >
                        {i === 1 ? "Revisar" : "Autorizado"}
                      </span>
                    </div>
                    <div className="clip-actions">
                      <button
                        onClick={() =>
                          notify("Abre la ficha de derechos del clip")
                        }
                      >
                        Ver permiso
                      </button>
                      <button onClick={() => go("Creative studio")}>
                        Preparar edición <ArrowRight size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>;
}
