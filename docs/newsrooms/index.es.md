# Para medios

Citizai pone el periodismo local junto a la información cívica oficial que la gente necesita. Envía lectores a tu sitio y no sustituye tu reportaje ni tu criterio editorial.

## Cómo Citizai lee tus historias

- Citizai sigue a los medios a través de sus **feeds RSS o Atom**. La lista de fuentes es un catálogo público que mantiene Pasquines.
- En cada actualización toma **como máximo cinco historias nuevas por fuente**, con el titular, un extracto corto, la hora de publicación y un enlace a tu sitio.
- Quien quiera la historia completa va a tu sitio. Citizai no republica artículos completos.
- Los resúmenes y traducciones se hacen solo cuando un lector los pide, y cada tarjeta enlaza a tu historia.

## Reuniones y fechas límite: el feed cívico

Las reuniones, audiencias, periodos de comentarios y fechas límite pueden llegar a Citizai en un [feed cívico](civic-feed.md): un JSON Feed con algunos campos más que los lectores añaden a su calendario cívico. Puedes revisar el tuyo antes de compartirlo.

## Cómo se verifican los feeds

Citizai consulta los feeds con cortesía: se identifica, espera hasta 10 segundos por intento, reintenta los errores temporales un máximo de tres veces con pausas crecientes y respeta `Retry-After`. Un feed que falla nunca borra las historias guardadas ni detiene a las demás fuentes. La página de [verificación de fuentes de noticias](../news-source-validation.md) tiene los detalles (en inglés).

## Cómo incluir tu medio en Citizai

Escribe a [context@pasquines.us](mailto:context@pasquines.us?subject=Citizai%20alianza%3A%20medio) con:

1. El nombre y el sitio web de tu medio
2. La dirección de tu feed RSS o Atom
3. El idioma de tu cobertura
4. Los lugares que cubres

Si no tienes feed, cuéntanos cómo publicas y buscamos juntos una opción confiable.

## Reutilizar Citizai

Citizai es de código abierto. Un medio puede tener su propia copia para su comunidad. Mira [Instala tu propio Citizai](../developers/index.md).
