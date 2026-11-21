"use client";
import { Clock3, Clapperboard, Globe2, Hash, Instagram, MessageCircle, Play, Settings2, ShieldCheck, Sparkles, Youtube } from "lucide-react";
import { PageTitle, Integration } from "@/components/ui/primitives";
import type { DashboardPageProps } from "@/lib/types";
export function IntegrationsPage(props: DashboardPageProps) {
 const { notify, integrationStatus } = props;
 return <>
              <PageTitle
                kicker="DATA & CONNECTORS"
                title="Integraciones"
                description="Conectores intercambiables. Añade credenciales solo en el servidor y respeta los límites de cada plataforma."
              />
              <div className="integration-notice">
                <ShieldCheck size={17} />
                <div>
                  <b>Privacidad por diseño</b>
                  <span>
                    Las claves viven en variables de entorno servidor. Los
                    conectores de lectura guardan URL original, timestamp y
                    métricas disponibles; si falta una métrica se registra como
                    no disponible.
                  </span>
                </div>
              </div>
              <div className="integration-group">
                <div className="eyebrow muted">DISCOVERY · LECTURA</div>
                <div className="integration-grid">
                  <Integration
                    name="YouTube Data API"
                    desc="Búsqueda y metadatos oficiales"
                    icon={<Youtube />}
                    color="red"
                    env="YOUTUBE_DATA_API_KEY"
                    ready={integrationStatus.youtube}
                  />
                  <Integration
                    name="Twitch Helix"
                    desc="Clips y metadatos disponibles"
                    icon={<Play />}
                    color="purple"
                    env="TWITCH_CLIENT_ID + TWITCH_CLIENT_SECRET"
                    ready={integrationStatus.twitch}
                  />
                  <Integration
                    name="Reddit API"
                    desc="Posts, subreddits y discusión"
                    icon={<MessageCircle />}
                    color="orange"
                    env="REDDIT_CLIENT_ID + REDDIT_CLIENT_SECRET"
                    ready={integrationStatus.reddit}
                  />
                  <Integration
                    name="X API"
                    desc="Conversaciones según acceso"
                    icon={<Hash />}
                    color="light"
                    env="X_BEARER_TOKEN"
                    ready={integrationStatus.x}
                  />
                  <Integration
                    name="Agent Reach"
                    desc="Puente opcional de investigación"
                    icon={<Globe2 />}
                    color="green"
                    env="AGENT_REACH_BASE_URL + AGENT_REACH_API_KEY"
                    ready={integrationStatus.agentReach}
                  />
                </div>
              </div>
              <div className="integration-group">
                <div className="eyebrow muted">PUBLISHING & CREATIVE</div>
                <div className="integration-grid">
                  <Integration
                    name="Instagram Graph API"
                    desc="Requiere cuenta profesional y permisos"
                    icon={<Instagram />}
                    color="pink"
                    env="META_APP_ID + META_APP_SECRET + INSTAGRAM_ACCESS_TOKEN"
                    ready={
                      integrationStatus.instagram && integrationStatus.meta
                    }
                  />
                  <Integration
                    name="Gemini"
                    desc="Análisis y guion bajo demanda"
                    icon={<Sparkles />}
                    color="blue"
                    env="GEMINI_API_KEY"
                    ready={integrationStatus.gemini}
                  />
                  <Integration
                    name="Google Flow"
                    desc="Handoff manual de storyboard / prompt"
                    icon={<Clapperboard />}
                    color="amber"
                    env="Flujo manual · sin API asumida"
                    ready={false}
                    manual
                  />
                </div>
              </div>
              <div className="panel schedule-panel">
                <div>
                  <div className="eyebrow muted">SCHEDULER</div>
                  <h2>Escaneo diario</h2>
                  <p>
                    La hora y zona horaria se configuran al desplegar el backend
                    programado.
                  </p>
                </div>
                <div className="schedule-time">
                  <Clock3 size={16} /> 09:00 <span>Europe/Madrid</span>
                </div>
                <button
                  className="button secondary compact"
                  onClick={() =>
                    notify(
                      "El scheduler se activa al configurar el worker y CRON_SECRET.",
                    )
                  }
                >
                  <Settings2 size={14} /> Configurar
                </button>
              </div>
              <div className="integration-foot">
                <i /> Estado consultado desde variables del servidor{" "}
                <span>Los datos de muestra no son resultados de APIs.</span>
              </div>
            </>;
}
