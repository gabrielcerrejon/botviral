# Scoring, urgencia y derechos

## A × B × C × D

El producto de factores acotados en [0,1] conserva la idea original, pero cada dimensión necesita un denominador definido y una ventana temporal comparable. El score es nulo si falta una dimensión; nunca se rellena un dato ausente con cero.

- **A · breakout de cuentas pequeñas:** videos que superan el umbral de vistas y velocidad con una razón baja `views / followers` frente al conjunto comparable, dividido por el total de observaciones elegibles del formato. Definir cuenta pequeña y ventana de publicación por adelantado; excluir métricas faltantes.
- **B · replicabilidad del patrón:** tasa de éxito de piezas que comparten el patrón narrativo (hook, giro, payoff y duración), corregida por tamaño mínimo de muestra y ventana. No usar formato amplio como “meme” a secas.
- **C · difusión multiplataforma:** plataformas con evidencia independiente de la misma conversación/formato dividido por plataformas en las que el colector tiene cobertura utilizable. “No pude buscar” no es plataforma sin tendencia.
- **D · conversación:** fracción de piezas elegibles que superan un umbral de comentarios/views por encima del mínimo de 500 comentarios. El criterio de “tasa muy alta” se aprende del percentil de un benchmark comparable y se guarda el denominador.

## Calibración

No hay un “máximo histórico” universal sin un dataset, acceso comparable y definición estable de viralidad. Antes del azul intenso, recopilar una muestra etiquetada de formatos históricos (por fuente/plataforma/fecha) y calibrar percentiles por categoría y plataforma. Arrancar con bandas operativas de configuración, revisarlas con resultados propios y mostrar score, cobertura de datos, tamaño de muestra y confianza por separado. Los umbrales 0.22/0.10/0.04 de la UI actual son solo valores demo y no han sido calibrados con datos reales.

## Derechos y publicación

- El permiso del streamer y los derechos del gameplay/música son asuntos distintos; guardar consentimiento, ámbito, redes, territorio, monetización, vigencia y atribución.
- Referencias solo enlazadas para analizar estructura; no descargar/copiar ni republicar sin permiso.
- Las recreaciones deben ser originales; no asumir que estética de fan-made elimina derechos sobre logos, personajes, música, tipografías o material oficial.
- Publicar solo con API oficial, cuenta elegible, token renovable, contenido aprobado y registro de quién aprobó.
