# Caché compartido de IA y revisión de costos

## Qué cambió

- Los resultados validados que no dependen de cada usuario se guardan en la base de datos PostgreSQL existente. Los aciertos del caché sobreviven a los reinicios de la app y se comparten entre usuarios.
- La orientación cívica general se activa de forma explícita por tema. La identidad del caché incluye la jurisdicción, el tema, el idioma y los datos públicos de la consulta que importan. Las explicaciones generales vencen a los **3 días**; las elecciones, reuniones, alertas y búsquedas públicas, que dependen del momento, vencen a las **6 horas**.
- Los resúmenes y las verificaciones de los artículos se analizan una sola vez en el idioma original del artículo. Las peticiones en otros idiomas disponibles traducen el resultado compartido en lugar de analizarlo de nuevo. Las traducciones usan el contenido completo y el idioma de destino, con claves SHA-256 en lugar de prefijos recortados del texto.
- Los resultados de los artículos **no vencen con el tiempo**. Si cambian el título, el extracto o el contenido de la fuente, se crea una identidad de contenido nueva; cambiar solo la fecha de publicación no la crea.
- El endpoint `POST /api/articles/:articleId/ai`, que solo corre cuando se pide, acepta `kind` (`summary`, `translation`, `topics`, `digest-block`, `fact-check`) y opcionalmente `language` (`en`, `es`, `fr`, `de`, `pt`). Lee el contenido del artículo guardado, no versiones del artículo que mande quien llama.
- Los extractos del feed y las etiquetas de temas siguen con la implementación existente de RSS y reglas fijas. No se añadieron llamadas a Gemini en la lectura de RSS, la carga del feed, las tarjetas ni las tareas en segundo plano. Los bloques de temas y resúmenes en caché también usan ese texto existente sin generar IA adicional.
- La API de traducción existente usa el almacenamiento compartido. Los resúmenes semanales reutilizan los bloques de artículos en caché y solo hacen su llamada final de IA, que sí es personalizada; el caché del resumen final sigue siendo privado para el usuario autenticado y sus datos completos.
- El impacto personal, el chat, las situaciones de cada usuario, los borradores y otros consejos individuales no se guardan en el almacenamiento compartido. Se dejan de usar los antiguos cachés de IA en memoria de cada proceso, lo que evita choques por idiomas que faltaban o datos recortados. Se conserva el caché privado de resúmenes, que tiene las claves correctas.
- Las peticiones con la misma clave se agrupan dentro del proceso y se protegen con reservas atómicas de generación en la base de datos entre instancias. Solo se guardan resultados exitosos y validados con su esquema. El texto vacío, el JSON mal formado, las colecciones incompletas, los errores del proveedor y las respuestas de error siguen contando como fallos; las peticiones siguientes pueden reintentar.
- Los fallos del caché o del almacenamiento fallan de forma explícita en lugar de llamar a Gemini una y otra vez sin avisar. Las respuestas muestran `X-AI-Cache: hit|miss`, y los aciertos y fallos de las rutas compartidas se registran sin información del perfil.

## Qué generaba más llamadas antes del cambio (aproximado)

Es una **estimación a partir del código, no una clasificación medida con tráfico real**. No se registraron los conteos históricos de llamadas ni de tokens de Gemini.

1. **Orientación general sobre derechos, servicios y jurisdicciones:** el grupo con más llamadas repetidas posibles. El archivo de rutas anterior tenía unos **350 registros de manejadores de Gemini**, con duplicados, y más de **320 herramientas cívicas distintas que solo dependían del lugar y el idioma**. La mayoría usaba cachés en memoria de "24 horas" con `86400`, pero la función espera milisegundos: en realidad guardaban solo **86.4 segundos**. Un reinicio borraba todo.
2. **Búsquedas públicas repetidas y resúmenes o informes generados:** valores de seis horas como `21600` eran **21.6 segundos**; valores de doce horas como `43200` eran **43.2 segundos**. Las búsquedas públicas ahora se guardan; los resultados de verdad personalizados siguen aparte.
3. **Traducciones:** antes vivían en la memoria del proceso y se perdían al reiniciar. Las claves con prefijos recortados también podían chocar entre textos distintos. Ahora reutilizan de forma permanente el resultado del texto completo y el idioma.
4. **Impacto personal y chat:** una llamada de IA por interacción sigue siendo lo apropiado, porque la respuesta depende del usuario o de la conversación.

La pantalla de inicio simplificada del cambio anterior **no** pide automáticamente los widgets cívicos archivados. Su feed RSS normal y sus etiquetas de temas conservadoras no llaman a Gemini. Muchas herramientas opcionales usan botones explícitos para generar con un clic; que sigan en el código no significa que estén haciendo llamadas hoy.

## Verificación y esquema

La migración aditiva de la tabla se aplicó **solo en desarrollo**, con la conexión a la base de datos que ya usa la aplicación. No se modificaron las tablas de usuarios ni de artículos ni el catálogo de fuentes, y no se publicó nada.

En otro entorno que no aplique el esquema de Drizzle automáticamente al publicar, aplica `migrations/0002_shared_ai_outputs.sql` con su proceso de migración autorizado antes de correr esta versión. Si falta el almacenamiento del caché, se produce un error de servicio explícito, no una llamada al modelo sin caché.

Comandos:

```sh
npm test
npm run check
npm run build
node --import tsx scripts/verify-shared-ai-cache.ts
```

El último comando verifica la persistencia real en SQL, la deduplicación con reservas de generación, el vencimiento y la limpieza de resultados fallidos usando claves de verificación aisladas. Hace **cero llamadas a Gemini** y borra sus propias filas de prueba.
