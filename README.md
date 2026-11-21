# CONTENT MAXXER · Daily content system

Workspace editorial para preparar ideas de contenido en tres secciones —Personal, Ciencia y Videojuegos— en español e inglés. La interfaz mantiene su estética brutalista minimalista y separa el panel diario de las futuras integraciones de búsqueda, análisis y persistencia.

## Arranque

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abrir `http://localhost:3001`.

## Interfaz actual

- **Dashboard:** métricas de las oportunidades del día y accesos directos a ChatGPT, tres perfiles de Google Flow, YouTube, Instagram y TikTok.
- **Secciones:** cinco ideas por idioma para cada categoría, captions editables y storyboards con un prompt por cada tramo de hasta 15 segundos.
- **Estadísticas:** resumen del contenido de demostración y espacios para métricas de rendimiento todavía no conectadas.
- **Profile:** nombre visible y asociación de hasta tres correos de Google para los accesos de Flow.
- Las 30 oportunidades son datos locales de demostración. Los porcentajes de viralidad no proceden de publicaciones o métricas reales.
- Los cambios se guardan en el navegador actual; aún no hay sincronización entre dispositivos ni APIs de descubrimiento/generación/publicación.

## Estructura de evolución

- Modelo de oportunidad y cálculo de etapas en [src/lib/content-opportunities.ts](src/lib/content-opportunities.ts).
- Contrato y adaptador de persistencia local en [src/lib/opportunity-repository.ts](src/lib/opportunity-repository.ts). Se puede sustituir por una implementación Firestore sin cambiar las pantallas.
- Contratos de búsqueda y publicación en [src/lib/provider-contracts.ts](src/lib/provider-contracts.ts).
- Registro de proveedores y variables servidor en [src/lib/integrations.ts](src/lib/integrations.ts) y `.env.example`.
- Inventario de estado de integraciones en `GET /api/integrations`; no devuelve secretos ni hace búsquedas.

## Siguiente fase de producción

1. Implementar autenticación y un adaptador Firestore para oportunidades, fuentes, evidencias, versiones y estado editorial.
2. Añadir adaptadores server-side a las fuentes permitidas y una tarea diaria que recoja señales de forma programada.
3. Calcular el potencial viral con métricas observadas, cobertura y confianza; retirar las probabilidades de demostración.
4. Conectar el modelo de generación para proponer ideas y prompts desde las señales guardadas.
5. Mantener la aprobación humana antes de publicar y añadir la integración de publicación cuando estén listas las cuentas y permisos.
6. Guardar resultados de publicaciones para que Estadísticas represente alcance, visualizaciones, comentarios y crecimiento reales.

La guía operativa y el análisis arquitectónico están en [docs/PRODUCTION_IMPLEMENTATION_GUIDE.md](docs/PRODUCTION_IMPLEMENTATION_GUIDE.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) y [docs/SCORING_AND_RIGHTS.md](docs/SCORING_AND_RIGHTS.md).
