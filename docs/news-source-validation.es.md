# Verificación de fuentes de noticias

Revisado el 5 de octubre de 2026 contra el catálogo publicado de solo lectura en Google Sheets.
No se hicieron cambios en el catálogo.

| Fuente | Resultado del feed configurado | Solución |
| --- | --- | --- |
| Pasquines | HTTP 200, RSS, 10 elementos | Se mantiene la URL configurada |
| Google News - U.S. Civic Info | HTTP 200, Atom, 20 elementos | Se mantiene la URL configurada |
| Diálogo UPR | HTTP 200, RSS, 10 elementos | Se mantiene la URL configurada |
| Las Noticias TeleOnce | HTTP 200, RSS, 10 elementos | Se mantiene la URL configurada |
| Sin Comillas | HTTP 200, RSS, 3 elementos | Se mantiene la URL configurada |
| Noticentro WAPA | HTTP 429 intermitente; también HTTP 200 con RSS válido | Se mantiene la URL oficial; se reintentan los fallos temporales |
| Centro de Periodismo Investigativo | HTTP 200, RSS, 8 elementos | Se mantiene la URL configurada |
| Municipio de San Juan | Redirige de `/noticias/feed/` a `/noticias/feed`, HTTP 404 | Adaptador local exacto para el endpoint público oficial de noticias |

## San Juan

La página oficial `https://sanjuan.pr/noticias` ahora es un portal en JavaScript, ya no
WordPress. Su componente de noticias pide `https://sanjuan.pr/noticias/data`;
ese endpoint respondió HTTP 200 con una lista JSON paginada en `data`. Sus entradas
traen títulos en español, resúmenes, fechas de publicación e identificadores que usan los
enlaces oficiales de detalle. Se verificó que un enlace de detalle devuelto respondía HTTP 200.

No se encontró un RSS de reemplazo que funcionara: `/feed/` respondió 404, `/?feed=rss2` y
`/noticias?format=feed&type=rss` respondieron HTML, y el antiguo
`sanjuanciudadpatria.com/feed/` respondió 404.

El adaptador solo se aplica a la fuente con ID `san_juan` y la URL exacta del feed
obsoleto (con o sin barra final). Los reemplazos futuros en el catálogo tienen prioridad.
Valida la respuesta JSON y falla de forma explícita si el formato cambia.
Las horas de Puerto Rico se interpretan como UTC-04:00.

## Límites de frecuencia y conservación

Los feeds siguen redirecciones, usan un User-Agent que identifica a Citizai y tienen un límite de
10 segundos por intento. Los errores HTTP 408/429/500/502/503/504 y los fallos de red tienen como máximo
tres intentos con pausas exponenciales. Retry-After acepta segundos y fechas HTTP.
La pausa total tiene un tope de 10 segundos; si el editor pide una pausa más larga, se dejan
de hacer reintentos en lugar de reintentar antes de tiempo. Los errores permanentes y los
feeds mal formados no se reintentan.

Los fallos de una fuente no borran artículos guardados ni impiden procesar las demás
fuentes. Los identificadores nuevos de los artículos usan un hash del identificador completo en lugar de recortar su
codificación base64. Las filas antiguas exactas se reconocen y se conservan, incluidas las
referencias desde artículos guardados. Cada fuente sigue aportando como máximo cinco
artículos por actualización.

## Verificación

- `npm run check`: pasó.
- `npm test`: pasó; las pruebas de feeds también cubren límites de tiempo al leer la respuesta.
- `/api/sources` en desarrollo: se conservaron los ocho identificadores, nombres y URL originales,
  con la columna de idioma compartida con la ingesta.
- `POST /api/fetch-articles` en desarrollo: HTTP 200, ocho fuentes procesadas,
  28 artículos creados, sin errores. Se confirmaron artículos de San Juan y de WAPA
  en `/api/feed/discover`.
- Los 158 artículos devueltos antes siguieron en la respuesta siguiente del feed.
- Una segunda actualización inmediata devolvió la respuesta existente del caché y la pausa.
- Las pruebas automáticas cubren la deduplicación en ingestas repetidas, choques de identificadores antiguos,
  fallos parciales de fuentes, errores de almacenamiento, reintentos limitados, Retry-After,
  respuestas mal formadas y la prioridad de los reemplazos del catálogo.
- Se reinició la app de desarrollo y la página pública de inicio se mostró con normalidad.

No se hicieron cambios en el frontend, ni se añadieron widgets, ni comportamientos de notificación, ni se publicó nada.
El comportamiento existente de las notificaciones no cambió.
