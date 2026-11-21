"use client";
import { Clock3, MoreHorizontal, Play, Plus, ShieldCheck } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import type { DashboardPageProps } from "@/lib/types";
export function PublicationsPage(props: DashboardPageProps) {
 const { notify } = props;
 return <>
              <PageTitle
                kicker="PUBLISHING QUEUE"
                title="Publicaciones"
                description="Revisión humana antes de programar; la publicación automática se activa al conectar la API oficial."
                actions={
                  <button
                    className="button primary"
                    onClick={() =>
                      notify(
                        "Para programar, conecta Instagram Graph API y selecciona una cuenta autorizada.",
                      )
                    }
                  >
                    <Plus size={15} /> Preparar publicación
                  </button>
                }
              />
              <div className="publish-tabs">
                <button className="on">
                  En revisión <b>03</b>
                </button>
                <button>
                  Programadas <b>02</b>
                </button>
                <button>
                  Publicadas <b>18</b>
                </button>
              </div>
              <div className="publish-list">
                {[
                  [
                    "NPCs: GTA V vs VI",
                    "GTA Intel",
                    "Hoy · 18:30",
                    "Aprobación pendiente",
                    "blue",
                  ],
                  [
                    "POV: primera multa en Vice City",
                    "GTA Moments",
                    "Mañana · 12:00",
                    "Caption por revisar",
                    "orange",
                  ],
                  [
                    "El misterio del faro de Leonida",
                    "GTA Intel",
                    "Sin programar",
                    "Borrador",
                    "violet",
                  ],
                ].map(([t, a, time, status, c]) => (
                  <div className="publish-row" key={t}>
                    <div className={`publish-thumb ${c}`}>
                      <Play size={14} />
                    </div>
                    <div className="publish-copy">
                      <b>{t}</b>
                      <small>Solicitud vinculada · Reels 9:16 · 00:34</small>
                    </div>
                    <div className="publish-account">
                      <span className="account-mini">
                        {a === "GTA Intel" ? "GI" : "GM"}
                      </span>
                      <span>
                        {a}
                        <small>Instagram</small>
                      </span>
                    </div>
                    <div className="publish-time">
                      <Clock3 size={14} />
                      {time}
                    </div>
                    <span
                      className={`status-pill ${status === "Aprobación pendiente" ? "status-review" : "status-draft"}`}
                    >
                      {status}
                    </span>
                    <button
                      className="icon-button small"
                      onClick={() => notify("Abre revisión de publicación")}
                    >
                      <MoreHorizontal size={17} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="approval-note">
                <ShieldCheck size={15} /> Ninguna publicación sale sin revisión
                humana, derechos confirmados y consentimiento de la cuenta.
              </div>
            </>;
}
