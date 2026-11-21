"use client";
import { ChevronDown, FileVideo2, Upload } from "lucide-react";
import { PageTitle } from "@/components/ui/primitives";
import type { DashboardPageProps } from "@/lib/types";
export function LibraryPage(props: DashboardPageProps) {
 const { notify, inputRef, file, onFile } = props;
 return <>
              <PageTitle
                kicker="ASSET LIBRARY"
                title="Biblioteca de medios"
                description="Vídeos, referencias, visuales y recursos con su procedencia y permisos."
                actions={
                  <button
                    className="button primary"
                    onClick={() => inputRef.current?.click()}
                  >
                    <Upload size={15} /> Subir vídeo
                  </button>
                }
              />
              <div
                className="upload-zone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  onFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => inputRef.current?.click()}
              >
                <div className="upload-icon">
                  <Upload size={20} />
                </div>
                <b>
                  {file
                    ? file.name
                    : "Arrastra archivos aquí o haz clic para subir"}
                </b>
                <span>
                  {file
                    ? `${(file.size / 1024 / 1024).toFixed(1)} MB · clasificación pendiente`
                    : "MP4, MOV, WEBM · Clasificación y asociación a cuentas tras la revisión"}
                </span>
                <button
                  className="button secondary compact"
                  onClick={(event) => {
                    event.stopPropagation();
                    inputRef.current?.click();
                  }}
                >
                  Seleccionar archivo
                </button>
              </div>
              <div className="library-toolbar">
                <h2>
                  Recursos recientes <span>08</span>
                </h2>
                <button
                  className="select-button"
                  onClick={() => notify("Ordenado por fecha reciente")}
                >
                  Más recientes <ChevronDown size={13} />
                </button>
              </div>
              <div className="asset-grid">
                {[
                  "Fuente · análisis del faro",
                  "Reference · neon drive",
                  "GTA VI clip · creator 04",
                  "Visual bible · Leonida",
                  "Thumbnail · NPC test",
                  "GTA V comparison",
                ].map((name, i) => (
                  <div className="asset-card" key={name}>
                    <div className={`asset-art art-${i}`}>
                      <FileVideo2 size={20} />
                      <span>
                        {["LINK", "IMAGE", "VIDEO", "DOC", "IMAGE", "VIDEO"][i]}
                      </span>
                    </div>
                    <b>{name}</b>
                    <small>
                      {i % 2
                        ? "Referencia visual · permiso pendiente"
                        : "Vinculado a OPP-024 · hace 2 h"}
                    </small>
                  </div>
                ))}
              </div>
            </>;
}
