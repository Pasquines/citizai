# Datos legislativos oficiales

La interfaz lee registros legislativos validados de la base de datos, nunca sugerencias de medidas hechas por IA.
Las peticiones a API oficiales pueden importar registros cuando se piden; el scraping de HTML y todas
las importaciones programadas van exclusivamente en GitHub Actions. Ningún temporizador de Replit ni
rastreador al iniciar la aplicación corre estos scripts.

## Importaciones federales

La API v3 de Congress.gov da los identificadores, los títulos oficiales, los autores, las últimas
acciones y los resúmenes oficiales. `CONGRESS_API_KEY` es un secreto de Replit. Los resultados
se guardan antes de leerlos de nuevo. Las importaciones de listas se reutilizan durante seis horas.
Las peticiones fallidas no actualizan la marca de la última importación exitosa.

La API documentada tiene endpoints de listas de medidas y de número exacto, no una búsqueda libre
por palabras clave. Por eso la búsqueda por palabras clave cubre la base de datos importada (al principio,
250 registros del Congreso actual actualizados hace poco); no debe describirse como una
búsqueda completa en Congress.gov. Las peticiones por número exacto de medida obtienen el registro oficial
del Congreso actual. Los filtros por delegado obtienen el miembro oficial actual
y su lista de legislación presentada para DC, PR, GU, VI, MP y AS. Son
medidas federales, no las medidas de la legislatura local. Las importaciones de legislación presentada
cubren hoy hasta 250 registros y excluyen las medidas en las que el delegado solo es coautor.
Congress.gov puede incluir enmiendas en una respuesta de legislación presentada; esas
se excluyen en lugar de asignarles un tipo o número de medida inventado.
Las respuestas de búsqueda muestran hasta seis registros. Los detalles y resúmenes oficiales
se piden para esos resultados y se reutilizan mientras estén frescos;
no se calculan de antemano en segundo plano.

Fuentes: https://api.congress.gov/ y la documentación de la API de la Biblioteca del Congreso.
Estas funciones no hacen llamadas a Gemini. Puede que no haya resúmenes oficiales.

## Concejo de DC

Documentación de LIMS v2: https://lims.dccouncil.gov/api/APIDocument
y https://lims.dccouncil.gov/api/help/index.html .

La API requiere un token de desarrollador que se obtiene al registrarse en LIMS.
Usa el secreto de Replit `DC_LIMS_API_KEY` para las importaciones bajo pedido. Nunca pongas la clave
en una URL ni en el repositorio. No hace falta en GitHub porque las importaciones de DC solo corren
cuando se piden en la app.

`SearchLegislation` usa los campos documentados `keyword`, `rowLimit` y `offSet` en la
petición. La navegación local sin búsqueda usa `LatestLaws/100`. Los títulos, el estado,
los proponentes y las fechas de presentación vienen de la API; las descripciones, las
fechas de modificación en la fuente y las acciones que faltan se quedan sin llenar. Los enlaces de procedencia usan el
número oficial de la legislación, no un identificador numérico adivinado. Cada búsqueda importa como
máximo 100 coincidencias, y la interfaz indica claramente que la cobertura es parcial.

Una validación en vivo obtuvo legislación de vivienda, su estado oficial y sus proponentes
con el token de desarrollo configurado. Sin `DC_LIMS_API_KEY`, la legislación de DC
aparece claramente como no disponible, aunque existan registros importados antes. Si la fuente
falla con una clave configurada, los registros anteriores conservan sus fechas de obtención originales
y la interfaz informa de que la actualización falló.

## Importaciones territoriales programadas y sesiones

`.github/workflows/legislative-import.yml` corre cuatro veces al día (en el minuto 23
cada seis horas, UTC), o a mano desde GitHub Actions. Ejecuta la migración legislativa
aditiva y `scripts/import-legislation.ts`. No publica
la app ni corre dentro del proceso de la app. Si una fuente falla en parte, se conservan los
registros anteriores, se registran advertencias explícitas y se guarda un error en `legislative_imports`;
nunca se convierte en una importación vacía exitosa.

El workflow usa Node 24 y checkout/setup-node v7. Antes de instalar, su
copia desechable convierte las URL de paquetes del caché interno de Replit al
registro público de npm, conservando las versiones fijadas y los hashes de
integridad. El lockfile guardado en el repositorio ya usa URL públicas de npm para que sea portátil; el
normalizador sigue ahí como protección ante futuras URL del caché local de Replit.
No se cambió ninguna versión fijada ni hash de integridad. Se mantiene una instalación completa
según el lockfile porque los importadores también cargan las dependencias compartidas de
esquema y base de datos de la app; las dependencias de desarrollo se incluyen a propósito por `tsx`.

La instalación falla si npm termina con un código distinto de cero, si muestra errores o se cae aunque termine con
cero, si falta el `tsx` local o si falla una prueba de importación del árbol real de
dependencias de TypeScript. Los pasos siguientes llaman directamente al ejecutable local verificado,
no a `npx` con su posible descarga implícita. Estas comprobaciones previas
no hacen scraping de fuentes ni cambian la base de datos.

Añade **un secreto de Actions en el repositorio de GitHub, `DATABASE_URL`**, con la
cadena de conexión de PostgreSQL de **la misma base de datos que usa la app**.
No la sustituyas por otra base de datos solo porque exista otro secreto de Neon.
Usa la base de datos elegida para las pruebas de vista previa hasta que estés listo para cargar datos en
la base de datos de la app publicada. El workflow solo crea sus tres tablas legislativas
aditivas; no hace un cambio general del esquema ni modifica registros de usuarios.
Las claves de Congress y de DC se quedan en Replit porque esas importaciones son bajo pedido.

El cliente independiente se identifica como `CitizaiLegislativeBot`, revisa robots.txt,
respeta las exclusiones y las pausas de rastreo (Guam pide hoy 20 segundos), espera al
menos 1.5 segundos entre peticiones al mismo sitio, limita el tamaño y el número de peticiones, y
solo sigue redirecciones validadas a dominios oficiales. Si no se puede obtener la política de robots,
esa fuente se detiene; un archivo robots que da 404 significa que no hay exclusiones publicadas.

| Jurisdicción | Fuente oficial | Cobertura implementada y límites |
| --- | --- | --- |
| Puerto Rico | https://sutra.oslpr.org/medidas | Actual: primera y última página del listado de PC y PS. Títulos, autores, fechas de presentación y enlaces a la fuente. Excluye nombramientos. Las etiquetas de progreso no se tratan como estados de aprobada o vigente. Nunca se consultan las rutas de documentos excluidas por robots.txt. No hay votaciones ni una fuente en vivo verificada de las cámaras: los dos indicadores del encabezado quedan como desconocidos. Planificado: importación principal con Open States v3, con enlaces oficiales de SUTRA y el listado como respaldo; no está implementado en este código. |
| Guam | https://guamlegislature.gov/bills/ | Páginas actuales del listado de medidas, títulos, autores, fechas de presentación y documentos originales de las medidas. Los historiales de estado en PDF se quedan como enlaces; los nombres de archivo de las imágenes no establecen un estado. |
| CNMI | https://cnmileg.net/house.asp y https://cnmileg.net/senate.asp | Descubre la legislatura actual y los filtros por tipo de medida en los formularios oficiales. Importa hasta 100 medidas por cámara y lee tal cual la acción, la ubicación y las fechas de actualización de la página de detalle. No es un archivo histórico completo. |
| USVI | https://billtracking.legvi.org/ (a través de Open States v3) | Importa de Open States, que hace scraping del sistema oficial, las 100 medidas de la Legislatura actual actualizadas más recientemente. Títulos, autores, fechas de presentación y de la última acción. Cada registro enlaza al sistema oficial; Open States no da páginas oficiales por medida. Necesita el secreto del repositorio `OPENSTATES_API_KEY`. |
| Samoa Americana | https://www.asfono.gov/ | Solo una prueba de la fuente. El sitio de la Cámara dice que está en construcción. Todavía no hay un índice ni un lector de medidas verificado; encontrar los documentos del Senado requeriría más trabajo. |

El importador de la Cámara lee el XML del pleno del Secretario (Clerk) para la fecha actual del Este.
Usa las horas reales de las acciones, **no** la hora de la petición HTTP ni la de creación del XML.
El importador del Senado solo acepta evidencia fechada y explícita de que la sesión se levantó, de la
página oficial de los procedimientos del pleno; una convocatoria programada o un enlace a la transmisión no
confirma que haya sesión. La evidencia vence a los 30 minutos, así que una tarea que corre cuatro veces al día
mostrará a menudo, correctamente, **desconocido** entre observaciones verificadas. Esto
no es un monitor continuo ni en vivo de las sesiones. Los indicadores de sesión de PR siguen como desconocidos
hasta que se implemente una fuente autorizada sobre las sesiones en curso.

Los registros de medidas guardados siempre tienen una hora de obtención y una URL de la fuente oficial.
Las horas de modificación en la fuente solo se muestran cuando la fuente las da. Los estados
desconocidos y los resúmenes que faltan son intencionales, no campos que rellene la IA.
