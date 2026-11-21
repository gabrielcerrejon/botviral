# Guía de implementación para producción

Guía para convertir CONTENT MAXXER de interfaz de demostración en un sistema de escucha, análisis editorial y publicación revisada. Parte de la app Next.js existente; no crea un segundo frontend ni presupone que los scrapers sean fuentes estables.

## 1. Qué hay hoy y qué falta

La aplicación actual ya contiene el panel, los contratos de conectores, el cálculo de score y una ruta que informa si hay variables de integración. Los datos de oportunidades son de demostración y el estado del formulario vive en memoria del navegador. Aún no hay base de datos, colectores conectados, scheduler ni notificaciones persistentes.

El objetivo de la primera versión operativa no es publicar automáticamente. Es completar este circuito:

```text
fuente autorizada → captura con evidencia → normalización → score y confianza
                 → solicitud guardada → revisión humana → paquete creativo
```

## 2. Correcciones importantes al análisis recibido

- **Agent-Reach** existe bajo licencia MIT y puede ayudar a un agente a buscar/leer plataformas bajo demanda. Es una capa CLI de herramientas, no un servicio de monitorización que mantenga un feed de tendencias o garantice métricas. En esta app debe ser un adaptador opcional de investigación, después de auditar sus comandos y dependencias; no la fuente de verdad del scheduler. [Repositorio y licencia](https://github.com/Panniantong/Agent-Reach)
- No se asume que `yt-dlp`, `twscrape`, `instagrapi`, `TikTok-Api` o rotación de cuentas sean una vía apta para análisis masivo en producción. Los endpoints privados, el scraping que esquiva límites y las sesiones personales son frágiles y pueden bloquear cuentas. El MVP usará APIs, feeds o fuentes que permitan explícitamente el acceso.
- La API de Reddit requiere OAuth, límites y cumplimiento de sus términos. Reddit indica que el uso comercial necesita permiso, que se deben retirar datos borrados, y que el contenido no se puede usar para entrenar modelos sin consentimiento expreso. No conectes Reddit a un producto monetizado sin resolver primero esa autorización. [Acceso a datos y uso comercial](https://support.reddithelp.com/hc/en-us/articles/14945211791892-Developer-Platform-Accessing-Reddit-Data), [Data API Wiki](https://support.reddithelp.com/hc/en-us/articles/16160319875092-Reddit-Data-API-Wiki)
- Los umbrales `0.035`, `0.012`, `0.003`, los rangos “históricos” y el suelo `epsilon=0.10` del análisis no están demostrados por un dataset de la app. No se deben presentar como probabilidades calibradas. A×B×C×D se mostrará como **score experimental** hasta tener una muestra etiquetada y validación temporal.
- Los límites y permisos de las APIs cambian. Cada conector debe exponer salud, cuota, timestamp, disponibilidad de cada métrica y el enlace original. Una métrica ausente se guarda como `null`, nunca como cero.

## 3. Arquitectura objetivo

```text
Next.js (panel + rutas API) ───────┐
                                  ├─ PostgreSQL ─ evidencia, solicitudes, análisis, auditoría
Worker programado → conectores ───┘
                         ↓
                  normalizador/deduplicador
                         ↓
             scoring determinista en TypeScript
                         ↓
        Ollama local: clasificación/síntesis opcional
        Groq: proveedor remoto opcional/fallback
                         ↓
           solicitudes y avisos con revisión humana
                         ↓
             Flow manual / publicación Meta oficial
```

Reglas de separación:

1. El frontend nunca llama directamente a plataformas ni recibe secretos.
2. Cada integración implementa el contrato en `src/lib/provider-contracts.ts`.
3. Los colectores solo leen y guardan URL, hora, plataforma, datos observados, disponibilidad, estado y errores.
4. El código calcula A×B×C×D. El LLM etiqueta, resume y propone; no inventa vistas, seguidores, fechas ni probabilidades.
5. El texto de redes se trata como entrada no confiable: se limita y limpia antes de incluirlo en prompts; el modelo no obtiene herramientas de publicación.
6. Ningún clip o publicación se descarga/republica sin autorización y registro de derechos.

## 4. Stack inicial

| Componente | Primera elección | Motivo / límite |
|---|---|---|
| Web/API | Next.js que ya está en el repo | Mantener un solo panel y usar Route Handlers como frontera server-side. |
| Datos | PostgreSQL gestionado; Supabase como opción inicial | SQL encaja con evidencias, snapshots y relaciones. El plan gratuito puede pausarse por inactividad y no debe tratarse como SLA de producción. [Planes](https://supabase.com/pricing) |
| IA de texto | Ollama local, bajo demanda | Gratis por inferencia en el equipo local; el equipo debe estar encendido y disponer de memoria suficiente. El modelo exacto se elige tras medir el equipo. |
| Fallback remoto | Groq opcional | Mantener apagado por defecto y controlar cuota/coste; no es colector de redes. |
| Primer colector | YouTube Data API o una fuente RSS oficial | Una fuente verificable para probar el ciclo completo antes de abrir más plataformas. No prometer acceso a datos que la API no entrega. |
| Scheduler | Script local primero; scheduler administrado después | La tarea debe llamar una ruta protegida o un worker, tener idempotencia y guardar sus ejecuciones. |
| Publicación | Revisión manual primero; Meta Graph API cuando haya OAuth | No activar autopublicación hasta probar elegibilidad, permisos, subida de medios y aprobación. |

## 5. Instalación desde cero en Windows

### 5.1 Requisitos locales

1. Instala una versión LTS actual de Node.js y Git desde sus sitios oficiales.
2. Instala Ollama desde [ollama.com/download](https://ollama.com/download). No instales ni descargues modelos sin revisar el espacio disponible.
3. Abre PowerShell en la raíz del proyecto:

```powershell
cd "C:\Users\University\OneDrive - Universidad Rey Juan Carlos\Documentos\Antigravity\CONTENT-MAXXER"
node --version
npm --version
npm ci
Copy-Item .env.example .env.local -ErrorAction SilentlyContinue
```

Si `.env.local` ya existe, no lo sobrescribas. Asegúrate de que `.env.local` y las carpetas de salida Next están ignoradas por Git.

### 5.2 Arrancar y comprobar Ollama local

Instala Ollama, inicia la aplicación de escritorio y luego, en PowerShell:

```powershell
ollama --version
ollama pull qwen3:8b
ollama list
Invoke-RestMethod http://localhost:11434/api/tags
```

`qwen3:8b` es una opción inicial de texto; si no cabe o responde demasiado lento en este equipo, elige una variante menor. No descargues vídeo para esta primera prueba. El acceso local suele estar en `http://localhost:11434`; no lo expongas directamente a Internet. La app debe llamar a Ollama solo desde el servidor y manejar que el servicio esté apagado.

Variables previstas para la integración que se implemente después:

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:8b
GROQ_API_KEY=
```

`GROQ_API_KEY` queda vacío si no se activa el fallback. No uses un prefijo `NEXT_PUBLIC_` para claves privadas.

### 5.3 Base de datos

1. Crea un proyecto PostgreSQL para desarrollo. Supabase puede servir para prototipar; revisa pausa por inactividad, retención, ubicación y condiciones antes de guardar contenido de usuarios.
2. Usa un usuario de base de datos de mínimo privilegio y una cadena TLS. No compartas la cadena en chat ni la guardes en Git.
3. Copia la cadena a `DATABASE_URL` en `.env.local`.
4. La implementación debe añadir migraciones SQL versionadas bajo `db/migrations/`; no crear tablas manualmente solo en producción.
5. Cuando la base de datos esté lista, implementar el repositorio server-side y reemplazar `seed` por `/api/opportunities`. Mantener datos demo solo en modo demo explícito.

### 5.4 Conectores

Configura una sola fuente cada vez. Para YouTube, crea un proyecto de Google Cloud, habilita YouTube Data API, crea una clave restringida y ponla en `YOUTUBE_DATA_API_KEY`. Revisa cuota y restricciones en la consola antes de activar búsquedas periódicas.

Reddit: solicita acceso OAuth y documenta el propósito. Si la operación es monetizada/comercial, obtén permiso de Reddit antes de integrar sus datos. Elimina de la base el contenido que la plataforma indique como borrado y conserva solo lo permitido.

X, TikTok e Instagram: deja el conector desactivado hasta contar con acceso, permisos y términos que cubran expresamente el caso de uso. No uses cookies personales, endpoints privados ni rotación para evadir límites.

### 5.5 Arrancar la web

```powershell
npm run dev
```

Abrir `http://localhost:3001`. En Integraciones, “configurado” solo significa que existen variables; no confirma que OAuth, cuota o llamadas reales funcionen.

## 6. Modelo de datos mínimo

Crear migraciones para estas entidades antes del scheduler:

- `source_runs`: proveedor, inicio/fin, estado, cursor, contadores, error y coste/cuota estimada.
- `observations`: plataforma, ID externo, URL canónica, autor si está permitido, fecha publicada/capturada, texto corto, métricas nullable, disponibilidad, hash y ventana de captura.
- `opportunities`: categoría, título, estado editorial, cuenta sugerida, score nullable, confianza/cobertura y timestamps.
- `opportunity_observations`: relación N:M entre señal y observaciones de apoyo.
- `analysis_runs`: proveedor/modelo/prompt versionado, salida JSON validada, status y tokens/cuota.
- `creative_packages`: guion, escenas, caption y referencias enlazadas.
- `assets` + `rights_grants`: almacenamiento, propietario, alcance de permiso, expiración y evidencia.
- `social_accounts`, `approvals`, `publications`, `performance_snapshots`: posponer hasta que exista flujo de autorización.

Índices mínimos: `observations(platform, external_id)` único; `observations(captured_at)`; `opportunities(status, score)`; `source_runs(provider, started_at)`. La deduplicación debe evitar crear una observación nueva por cada escaneo si solo cambió un contador: usar snapshots por hora o intervalo configurado.

## 7. Orden de construcción y criterios de salida

### Fase 1 — Persistencia de solicitudes

- Añadir SQL inicial y repositorio.
- Añadir `GET/POST /api/opportunities` y `GET/PATCH /api/opportunities/[id]`.
- Validar payloads en servidor, asignar IDs en servidor y guardar factores nulos correctamente.
- Conectar crear/editar del panel a estas rutas.
- **Terminado cuando:** reiniciar Next no pierde cambios; inválidos producen 400; secretos nunca aparecen en respuesta.

### Fase 2 — Un colector real y trazable

- Implementar primero `youtube` (o RSS oficial de bajo volumen), con límites conservadores, paginación, timeout y backoff para 429/5xx.
- Normalizar una respuesta al `SourceRecord` existente.
- Guardar cada ejecución en `source_runs`, observaciones deduplicadas y métricas faltantes como `null`.
- Añadir botón “Escanear ahora” solo para administradores y mostrar última ejecución, cobertura y error.
- **Terminado cuando:** se puede abrir una solicitud desde una observación y llegar a la URL original.

### Fase 3 — Análisis Ollama

- Implementar `POST /api/analysis/opportunities/[id]` server-side.
- Enviar al modelo solo el texto y señales públicas mínimas de esa solicitud; no secretos, cookies, tokens ni grandes historiales.
- Exigir salida JSON con esquema (`category`, `summary`, `pattern`, `counterpoints`, `creative_angles`, `confidence`, `evidence_ids`). Rechazar IDs de evidencia inventados y guardar `analysis_runs`.
- Mostrar “Análisis local no disponible” si Ollama está apagado; no bloquear el panel.
- **Terminado cuando:** el análisis cita evidencia existente, puede regenerarse, y el score sigue viniendo del código.

### Fase 4 — Score y alertas

- Calibrar A/B/C/D sobre observaciones comparables por red, duración, tamaño de cuenta y antigüedad; guardar denominador y ventana.
- Mostrar por separado score, cobertura, tamaño de muestra, antigüedad y confianza.
- Sin suficiente muestra, clasificar como “señal temprana” con velocidad de crecimiento explícita; no fabricar un suelo estadístico para hacerla parecer urgente.
- Programar una tarea cada hora al inicio. La ruta de cron requiere `CRON_SECRET`, registro de ejecuciones, exclusión mutua, idempotencia y límite por proveedor.
- Añadir alerta web/Telegram solo al generar solicitud nueva o al cruzar un umbral configurado; deduplicar alertas.
- **Terminado cuando:** repetir un cron no duplica solicitudes ni avisos y queda una traza auditable.

### Fase 5 — Producción creativa y publicación

- Ollama propone storyboard/caption; Google Flow sigue como transferencia manual, salvo que Google documente y habilite una API apropiada.
- Para clips, exigir permiso explícito del creador y alcance de licencia guardado antes de editar o publicar.
- Integrar Instagram solo mediante Meta Graph API, OAuth y cuenta elegible. Mantener un paso de aprobación humana, cola idempotente, logs y botón para cancelar.
- Medir resultados propios y compararlos con baseline de la misma cuenta/formato.

## 8. Métricas, score y avisos

No tratar el producto de cuatro tasas como probabilidad calibrada automáticamente. Las tasas necesitan denominadores elegibles, misma ventana y datos no faltantes. Guardar `a`, `b`, `c`, `d`, denominadores, fuente de cada factor y versión de cálculo.

Primero ejecutar en modo observación durante varias semanas. Etiquetar manualmente una muestra (oportunidad útil/no útil; publicada/no publicada; resultado a 1/6/24/72 h), luego ajustar umbrales por plataforma y categoría. El nivel azul debe ser un percentil de la distribución medida y revisada, no una cifra copiada del análisis. Cambiar umbrales con una versión de calibración para poder reproducir scores antiguos.

## 9. Seguridad y operación

- Mantener `.env.local` fuera de Git. Rotar cualquier secreto que haya sido publicado accidentalmente.
- No exponer Ollama en la red pública; restringir el servicio a loopback o red privada.
- Aplicar límites de tamaño y tipos MIME a archivos; almacenar medios en bucket privado, no en disco temporal de Next.
- Validar entradas, aplicar rate limiting a rutas manuales, proteger cron, sanear prompts y registrar errores sin guardar claves ni texto personal innecesario.
- Añadir retención por fuente y rutina de borrado para datos retirados por la plataforma.
- Usar datos demo claramente marcados en desarrollo; no mezclar métricas ficticias en score de datos reales.
- Antes de despliegue: `npm ci`, comprobación de tipos, pruebas de rutas/migraciones, `npm run build`, revisar `.env`, límites de API, copias de seguridad y política de privacidad.

## 10. Checklist de la primera sesión de implementación

1. Crear proyecto Postgres de desarrollo y poner `DATABASE_URL` solo en `.env.local`.
2. Instalar/iniciar Ollama y verificar `/api/tags` localmente.
3. Implementar migración de `source_runs`, `observations`, `opportunities` y `analysis_runs`.
4. Conectar formularios de oportunidades al CRUD server-side.
5. Crear un adaptador YouTube de lectura y probarlo con una búsqueda pequeña.
6. Ejecutar análisis Ollama de una observación guardada y validar JSON.
7. Solo después activar scheduler/avisos.

No introducir publicación automática, clipping de contenido ajeno, scraping con cuentas personales, ni conectores no aprobados en esta primera sesión.
