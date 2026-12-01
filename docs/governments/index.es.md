# Para gobiernos y legislaturas

La gente se pierde reuniones y fechas límite cuando los avisos son difíciles de encontrar. Citizai puede llevarles la información oficial, siempre enlazando a tu oficina como fuente.

## Lo que más ayuda

Publica la información en formatos que las máquinas puedan leer con confiabilidad, además de tus páginas web y PDF:

| Información | Formatos útiles |
|---|---|
| Comunicados y avisos | Un feed RSS o Atom |
| Reuniones y vistas públicas | Un feed de calendario (.ics) con fecha, hora, lugar y enlace a la agenda |
| Legislación | Una lista pública o API con número de medida, título, autores, estatus, fechas y un enlace permanente a cada medida |
| Periodos de comentario público | Fechas de inicio y cierre, cómo comentar y un enlace permanente |

Los enlaces estables y permanentes son importantes: Citizai enlaza cada contenido a su página oficial.

## Cómo Citizai recoge información pública

- La recolección programada corre en GitHub Actions, no dentro de la app.
- Los recolectores se identifican como `CitizaiLegislativeBot`, siguen `robots.txt` y sus pausas, esperan entre solicitudes y solo siguen enlaces de dominios oficiales.
- Citizai no llena huecos adivinando. Los campos que faltan se quedan vacíos y los estatus desconocidos se muestran como desconocidos.

Mira [Fuentes de datos legislativos](../legislative-sources.md) (en inglés) para ver lo que se recoge hoy de cada legislatura.

## Trabaja con nosotros

Si tu oficina publica datos que deberíamos usar, o quiere que Citizai los lea de otra forma, escribe a [context@pasquines.us](mailto:context@pasquines.us?subject=Citizai%20alianza%3A%20gobierno).
