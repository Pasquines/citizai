# Formato del feed cívico

Un feed cívico permite que un medio o una oficina pública comparta reuniones, audiencias, periodos de comentarios, fechas límite, cierres y otras fechas cívicas de forma que Citizai pueda ponerlas en el calendario de los residentes. Es un [JSON Feed 1.1](https://jsonfeed.org/version/1.1) con un objeto adicional en cada elemento, `_citizai`. Cualquier app que lea JSON Feed puede seguir leyéndolo.

## Cómo lo usa Citizai

- Los lectores añaden el enlace del feed en el calendario cívico (**Importar**, luego **Enlace**), como harían con un enlace `.ics` o RSS. Los calendarios enlazados se actualizan cada seis horas, y los eventos importados solo los ve el lector que los añadió.
- Los elementos con tipo y fecha van al calendario. El `url` del elemento (tu historia) es el enlace; el registro oficial y la agencia se nombran en la descripción.
- Citizai guarda solo lo que dice el feed. La IA no reescribe nada.

## Revisa tu feed

Pega el enlace del feed en el revisor de [citiz.ai/partners/newsrooms](https://citiz.ai/partners/newsrooms). Indica cuántos elementos irían al calendario y explica cualquier problema. No guarda nada.

Quien programa puede usar la misma revisión: `POST https://citiz.ai/api/civic-feed/check` con `{"url": "https://…"}`. La respuesta trae `title`, `calendarEvents`, `items` y `problems`.

## Los calendarios cívicos de Citizai

Citizai publica su calendario cívico de cada lugar en este formato y como iCalendar: feriados, sesiones legislativas, elecciones y fechas límite, cada una con su fuente oficial. Están en [citiz.ai/feeds](https://citiz.ai/feeds), por ejemplo `https://citiz.ai/feeds/calendar/puerto-rico.json` y `https://citiz.ai/feeds/calendar/puerto-rico.ics`. Los medios pueden suscribirse, insertarlos o republicar las fechas, con un enlace a cada fuente.

## Campos

Feed: los campos habituales de JSON Feed. `version` debe ser `https://jsonfeed.org/version/1.1`, y `title` es obligatorio.

Cada elemento:

| Campo | Obligatorio | Qué es |
|---|---|---|
| `id` | Sí | Un identificador estable y único. Mantenlo igual cuando actualices el elemento. |
| `title` | Sí | Lo que verán los residentes en el calendario. |
| `url` | No | Tu historia sobre el tema. |
| `content_text` o `summary` | No | Una explicación corta en palabras sencillas. |
| `_citizai.kind` | Sí | Uno de `meeting` (reunión), `hearing` (audiencia), `comment_period` (periodo de comentarios), `deadline` (fecha límite), `closure` (cierre), `election` (elección), `notice` (aviso). |
| `_citizai.starts_at` | Uno de estos dos | Cuándo empieza: una fecha (`2027-01-12`) o una fecha y hora con su desfase (`2027-01-12T18:00:00-04:00`). |
| `_citizai.deadline` | Uno de estos dos | Cuándo vence algo, en los mismos formatos. Se muestra como "Due: …" cuando no hay inicio. |
| `_citizai.ends_at` | No | Cuándo termina. |
| `_citizai.location` | No | `{ "name": "…", "address": "…" }` |
| `_citizai.agency` | No | La oficina responsable. |
| `_citizai.official_url` | No | La página o el registro oficial del gobierno. |

Las horas conservan la hora que escribes: `18:00-04:00` se muestra como 6:00 PM, esté donde esté el lector.

## Ejemplo

[Descarga este ejemplo](civic-feed.example.json).

```json
{
  "version": "https://jsonfeed.org/version/1.1",
  "title": "Example Daily: civic calendar",
  "home_page_url": "https://news.example.org/",
  "feed_url": "https://news.example.org/civic.json",
  "items": [
    {
      "id": "https://news.example.org/civic/2027-01-12-council",
      "title": "City Council budget hearing",
      "url": "https://news.example.org/2027/01/council-budget-hearing",
      "content_text": "The council takes public testimony on next year's budget. Sign up to speak by noon the day before.",
      "_citizai": {
        "kind": "hearing",
        "starts_at": "2027-01-12T18:00:00-04:00",
        "ends_at": "2027-01-12T21:00:00-04:00",
        "location": { "name": "City Hall, Council Chamber", "address": "100 Main St." },
        "agency": "City Council",
        "official_url": "https://council.example.gov/hearings/2027-01-12"
      }
    },
    {
      "id": "https://news.example.org/civic/2027-02-01-zoning-comments",
      "title": "Comments on the zoning rewrite",
      "url": "https://news.example.org/2027/01/zoning-rewrite-explained",
      "_citizai": {
        "kind": "comment_period",
        "deadline": "2027-02-01",
        "agency": "Planning Department",
        "official_url": "https://planning.example.gov/zoning-rewrite"
      }
    }
  ]
}
```
