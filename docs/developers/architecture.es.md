# Cómo está hecho

## Panorama general

```mermaid
flowchart TB
  subgraph Fuentes
    F[Feeds RSS y Atom de los medios]
    L[Fuentes legislativas oficiales]
    G[API de Gemini]
  end
  subgraph GitHub Actions
    J[Importación legislativa programada<br>cada 6 horas]
    N[Actualización de noticias<br>cada 20 minutos]
  end
  subgraph App
    S[Servidor Express<br>server/]
    C[Cliente React<br>client/]
  end
  DB[(PostgreSQL)]
  F --> S
  F --> N --> DB
  L --> J --> DB
  S <--> DB
  S <--> G
  C <--> S
```

| Capa | Tecnología |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Wouter, TanStack Query |
| Backend | Express en Node.js |
| Base de datos | PostgreSQL con Drizzle ORM |
| Inicio de sesión | Clerk |
| IA | Google Gemini |
| Tareas programadas | GitHub Actions |

## Dónde está cada cosa

| Ruta | Qué hay |
|---|---|
| `client/src/pages/` | Páginas (panel, calendario, historias guardadas, ayuda, recursos) |
| `client/src/components/` | Componentes reutilizables y herramientas de la caja de herramientas cívica |
| `server/routes.ts` | La mayoría de los endpoints de la API |
| `server/legislation/` | Búsqueda de medidas, importaciones de Congress.gov y del Concejo de DC, estado de las sesiones |
| `server/news-feeds.ts` | Lectura y almacenamiento de los feeds de los medios |
| `server/public-pages.ts` | Páginas públicas de cada lugar (`/guam`, `/guam/meetings`, `/es/guam`…), generadas en el servidor para buscadores y vistas previas de enlaces, y el mapa del sitio |
| `server/storage.ts` | Acceso a la base de datos |
| `shared/schema.ts` | Tablas de la base de datos y tipos compartidos |
| `scripts/legislation/` | Importadores territoriales que corre GitHub Actions |
| `.github/workflows/` | Tareas programadas |

## Tablas de datos principales

`users`, `articles`, `saved_article_tags`, `notifications`, `civic_events`, `issue_reports`, `civic_positions`, `shared_ai_outputs` y las tablas legislativas `legislative_records`, `legislative_sessions` y `legislative_imports`.

## Reglas de diseño que importan

- **Primero las fuentes.** Los registros legislativos siempre conservan un enlace a la fuente oficial y la hora en que se obtuvieron. Lo desconocido se queda como desconocido; la IA no rellena nada. Mira [Fuentes de datos legislativos](../legislative-sources.md).
- **IA solo cuando se pide.** Leer los feeds y cargar la pantalla de inicio no llama a Gemini. Los resultados de IA compartidos se guardan en la base de datos para no pagar dos veces por la misma petición. Mira [Caché de IA y costos](../shared-ai-caching.md).
- **Recolección con cortesía.** Los feeds y las fuentes legislativas se consultan con un agente de usuario que identifica a Citizai, reintentos limitados y respeto por `robots.txt`. Mira [Verificación de fuentes de noticias](../news-source-validation.md).
