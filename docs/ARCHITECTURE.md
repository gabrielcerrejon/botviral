# Arquitectura de CONTENT MAXXER

```text
Fuentes autorizadas ─┐
Agent Reach opcional ├─> adaptadores server-side ─> normalizador/evidencias ─> base histórica
RSS / fuentes oficiales┘                                                    │
                                                                             v
                                                               métricas A/B/C/D + confianza
                                                                             │
                                                                             v
                                                              cola editorial / solicitudes
                                                                             │
                                  ┌──────────────────────────────────────────┴────────┐
                                  v                                                   v
                         creative package                                   revisión humana
                  storyboard, Flow handoff, caption                                  │
                                  │                                                   v
                                  └────────────────────────────> assets/licencias -> publicación oficial
                                                                                     │
                                                                                     v
                                                               métricas propias y aprendizaje por formato
```

## Límites de responsabilidad

- **Collectors:** conectores reemplazables. Solo lectura para descubrimiento, políticas y cuota por fuente. No descargar o republicar material ajeno por defecto.
- **Normalizer:** registro canónico con `platform`, `sourceUrl`, `capturedAt`, `publishedAt`, `metrics`, `metricAvailability`, `author`, `formatFingerprint` y evidencia de consulta.
- **Virality analyst:** cálculos reproducibles en código; el modelo de lenguaje interpreta similitud/formato y explica, pero no inventa métricas.
- **Creative producer:** prepara concepto, referencias enlazadas, storyboard, visual bible, prompts por escena, caption y cuenta sugerida.
- **Publication gate:** revisión humana, derechos documentados, cuenta elegible, OAuth y API oficial antes de programar.
- **Learning loop:** un post publicado enlaza a solicitud, formato, cuenta y snapshots de resultados.

## Integraciones

Los nombres de variables están en `.env.example`; ninguna se expone al cliente. Implementar cada adaptador como interfaz propia (`search`, `fetchItem`, `normalize`, `health`) y devolver `unavailable` cuando la API/permiso no alcance. Agent Reach es opcional y no se considera medición exhaustiva; Instagram no debe tratarse como búsqueda global de tendencias. La disponibilidad real de X/Reddit depende de permisos y cambios de proveedor.

Google Flow está representado como transferencia manual de prompts. No se presupone API automatizable que no esté confirmada.

## Backend recomendado para primera iteración

- Un scheduler administrado (Cloudflare Cron/Workers o GitHub Actions para prototipo) activa lotes; tareas cortas coordinan llamadas, sin transcodificación pesada dentro del worker.
- PostgreSQL/Supabase o Firestore con colección/tabla `opportunities`, `observations`, `evidence`, `creative_packages`, `assets`, `rights_grants`, `social_accounts`, `publications`, `performance_snapshots`, `source_runs`.
- Almacenamiento de objetos privado para archivos; URLs firmadas y límite/tipo/tamaño de archivo en servidor.
- Cola de publicación separada y bloqueada hasta permisos/meta OAuth, con idempotencia y registro de auditoría.
- El proveedor puede ser intercambiable; el panel no depende de que Agent Reach o un LLM sean la fuente de verdad.
