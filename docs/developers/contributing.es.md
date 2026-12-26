# Cómo contribuir

Las contribuciones pequeñas y concretas son bienvenidas: corrección de errores, mejoras de accesibilidad,
traducciones de la interfaz en inglés y español, documentación y fuentes de datos verificadas.
Lee el [README](https://github.com/Pasquines/citizai/blob/main/README.md) (en inglés) para conocer lo que hace hoy y cómo instalarlo; antes de empezar cambios grandes, conversa sobre ellos en un issue.

## Prepárate con seguridad

1. Haz un fork y clona el repositorio, y crea una rama desde `main`.
2. Sigue las instrucciones del README para instalar Node 24 y usar `.env.example`.
3. Usa tu propia base de datos de desarrollo y tu propia aplicación de Clerk. Nunca copies
   datos ni credenciales de usuarios de producción a un entorno de desarrollo.
4. Carga `.env` de forma explícita, por ejemplo `node --env-file=.env --run dev`.
   Corre los comandos que escriben el esquema solo contra una base de datos que quieras cambiar.

## Haz un cambio concreto

- Usa TypeScript y los patrones existentes de componentes, validación y almacenamiento.
- Conserva el comportamiento de la interfaz en inglés y español; no traduzcas automáticamente
  lo que escriben los usuarios, el periodismo, el texto de las medidas ni el contenido de los recursos.
- Mantén encabezados semánticos, foco de teclado visible, contraste legible, áreas táctiles de 44 px
  y el comportamiento de movimiento reducido.
- Reutiliza los tokens de movimiento compartidos en lugar de añadir animaciones que distraigan.
- Pon los recursos que usa la app en `client/public/` o en otra ubicación rastreada y en uso.
  Guarda los resultados de las pruebas en `generated-artifacts/`, que está ignorado.
- No hagas commit de `.env`, credenciales, sesiones del navegador, registros, capturas de pantalla ni compilaciones.
  Quita la información sensible de cualquier evidencia que compartas en un issue.

## Fuentes legislativas y de medios

Lee [docs/legislative-sources.md](../legislative-sources.md) antes de cambiar un
importador. Usa fuentes oficiales para los datos legislativos, conserva las URL de las fuentes y
las horas de obtención, y muestra "no disponible" o "desconocido" en lugar de inventar registros.
La IA solo puede resumir texto oficial que de verdad se obtuvo.

El scraping de HTML y las importaciones programadas van en GitHub Actions, no en temporizadores de la
aplicación. Respeta robots.txt, identifica al bot, limita la frecuencia de las peticiones, conserva los
registros anteriores cuando algo falla y añade pruebas con respuestas guardadas. No descargues documentos
bloqueados ni uses navegadores sin interfaz para saltarte las restricciones de una fuente.

Sugiere nuevas fuentes RSS o de datos con la plantilla de issue para fuentes de datos. Una
sugerencia no es una autorización para cambiar un catálogo de fuentes que mantiene otra persona.
Respeta los derechos de los editores y enlaza a su periodismo.

## Revisa y envía

```sh
npm run check
npm test
npm run build
node --test scripts/security/repository-readiness.test.mjs
```

Usa mocks y datos de prueba: las pruebas no pueden gastar dinero en llamadas reales a la IA ni cambiar datos
reales de usuarios. El entorno de pruebas con sesión iniciada es solo para desarrollo, usa un usuario de prueba
de Clerk dedicado y rechaza claves de producción y sitios publicados. Mira
[Pruebas con sesión iniciada](../development-test-access.md); nunca añadas una forma de saltarse
la autenticación para que una prueba pase.

Antes de abrir un pull request, revisa tu historial con Gitleaks usando los comandos
del [informe de detección de claves](../security/secret-scan.md). Guarda los informes en tu equipo y
con todo lo sensible oculto. No añadas archivos completos a la lista de permitidos para callar un hallazgo.

En tu pull request, explica el problema, el alcance, los resultados de las pruebas y los límites que queden.
Incluye evidencia de la interfaz sin datos sensibles cuando ayude, sin hacer commit de las capturas.

## Comunidad y seguridad

La participación sigue el [Contributor Covenant](https://github.com/Pasquines/citizai/blob/main/CODE_OF_CONDUCT.md).
Informa de vulnerabilidades en privado siguiendo [SECURITY.md](https://github.com/Pasquines/citizai/blob/main/SECURITY.md), no en issues
públicos. Las preguntas generales y las correcciones pueden ir a context@pasquines.us.

Las contribuciones se licencian bajo la [licencia MIT](https://github.com/Pasquines/citizai/blob/main/LICENSE) del proyecto.
