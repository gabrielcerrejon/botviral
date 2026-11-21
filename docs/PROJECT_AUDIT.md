# Auditoría del workspace de origen

## Resultado

El workspace contenía cuatro proyectos separados, todos sin seguimiento en Git al empezar esta tarea. La aplicación se consolidó en la raíz; las cuatro ramas ajenas se retiraron después de auditar su contenido. Se integró únicamente Lexend (SIL OFL) como recurso tipográfico local.

| Proyecto        | Qué contenía | Motivo para retirarlo |
| --------------- | ------------ | -------------------- |
| `CoreProject`   | Next.js 14 de e-commerce, Firebase, Stripe, checkout, catálogo y admin | Dominio comercial no relacionado; 81 archivos eran idénticos a `VAXUR AI`. |
| `VAXUR AI`      | Fork/extensión de la misma tienda, Electron y onboarding | Repetía rutas/servicios de tienda y añadía módulos de escritorio ajenos al flujo editorial. |
| `chatbot`       | Demo Groq y chatbot de FAQ de una tienda | No detectaba tendencias ni gestionaba oportunidades o publicaciones. |
| `ContentVideos` | Python/Manim con piezas de temática financiera | El pipeline/escenas no se conectaban con GTA ni con Google Flow; solo se conservó Lexend y la licencia SIL OFL. |

Durante la auditoría apareció `LEONIDA-INTELLIGENCE`, una entrega concurrente de Claude. Se mantuvo intacta y fuera del control de versiones de la app raíz mientras se revisa. A 18:21 del 12 de noviembre sus archivos no tenían una página principal y varias rutas importaban módulos ausentes (`reddit`, `twitch` y `scoring/opportunity-score`). El scanner además sustituye métricas ausentes por cero y su scoring ponderado no corresponde al producto A×B×C×D. No se portó código incompleto ni se borró ese trabajo pendiente.

La app canónica está en la raíz. `LEONIDA-INTELLIGENCE` es una carpeta local de staging excluida temporalmente por `.gitignore`; antes de retirarla hay que terminar la revisión con Claude e integrar solo adaptadores y contratos verificados.

## Elección técnica

Next.js App Router porque las bases originales ya lo usaban y el panel puede evolucionar con rutas API/server actions. La app no importa servicios de e-commerce ni configuración Firebase; los contratos de proveedores y el endpoint de estado forman la frontera para conectores futuros.
