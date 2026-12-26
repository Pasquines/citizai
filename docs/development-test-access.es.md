# Acceso de prueba con sesión iniciada, solo para desarrollo

El entorno de pruebas en el navegador usa el SDK de pruebas que Clerk ofrece y usuarios de desarrollo
reales y dedicados. No añade una ruta al sitio, una forma de saltarse el inicio de sesión ni un modo de
autenticación propio.

## Requisitos y protecciones

- La app ya está corriendo contra tu propia base de datos de desarrollo aislada.
- `NODE_ENV` es exactamente `development`.
- `CLERK_SECRET_KEY` es una clave de desarrollo de Clerk y la clave publicable correspondiente
  (`CLERK_PUBLISHABLE_KEY` o `VITE_CLERK_PUBLISHABLE_KEY`) es una clave de desarrollo.
- `REPLIT_DEPLOYMENT` no está definido.
- El destino es el servidor HTTP local en el puerto 5000 o el `REPLIT_DEV_DOMAIN` HTTPS exacto
  de este espacio de trabajo, sin credenciales, otro puerto, ruta ni consulta.

La protección en `e2e/dev-only.ts` corre antes de las peticiones del SDK. Rechaza claves de
producción y sitios publicados. Nunca debilites estas comprobaciones ni copies cookies,
datos o credenciales de usuarios reales en las pruebas.

`e2e/clerk-session.ts` crea o reutiliza una identidad de prueba aislada cuya marca privada
de propiedad debe coincidir con este entorno. Usa tokens de prueba de Clerk para
crear una sesión real con la sesión iniciada. No tiene ninguna contraseña en el repositorio y no
cambia el flujo normal de inicio de sesión de la aplicación.

Las claves de Clerk van en los secretos del entorno local. El entorno actual no requiere
otra contraseña de prueba ni un secreto con el correo de un usuario de prueba. Usa solo tu propio
tenant de desarrollo si instalas tu propia copia.

## Aviso sobre costos y datos

El archivo existente `e2e/sidebar.spec.ts` es una auditoría completa histórica, **no una prueba
unitaria barata**. Crea y borra registros de prueba e incluye una petición real al chat cívico
que puede gastar créditos de Gemini. Puede usar también otros proveedores externos.

No corras esa suite como revisión rutinaria de documentación o traducciones. Prefiere
datos de prueba, mocks y revisiones concretas. Corre los casos con proveedores pagados solo con aprobación
explícita, o después de añadir mocks adecuados para esas peticiones; nunca reintentes automáticamente un
fallo que cuesta dinero. La preparación de este repositorio no corrió esa suite.

Cuando una auditoría completa aprobada tenga sentido:

```sh
# Primero inicia la app por separado con tu .env privado de desarrollo.
NODE_ENV=development node --env-file=.env --run test:sidebar
```

La configuración de Playwright desactiva las trazas, los videos, las capturas de pantalla y el estado de
autenticación guardado. La salida normal va al directorio ignorado
`generated-artifacts/sidebar-tests/`. No hagas commit de sesiones, tokens,
registros ni capturas; quita lo sensible de cualquier evidencia que compartas en un issue.
