# Revisión de credenciales antes del anuncio

Fecha de la auditoría: **2026-11-28**. Objetivo: `Pasquines/citizai`.

## Alcance y método

- Gitleaks **8.18.2**, instalado desde la colección de paquetes del entorno.
- Repositorio completo (no superficial); **399 commits alcanzables** en la auditoría inicial.
- Antes de la revisión ampliada, se trajeron todas las ramas, etiquetas y cabezas de pull requests disponibles en GitHub
  a referencias locales de revisión. Se revisaron **todas las referencias locales**, no
  solo la copia más reciente ni la rama principal.
- También se hizo una pasada explícita de diferencias de fusión con `--diff-merges=first-parent`, que cubrió
  400 commits alcanzables después del commit de preparación. Esto cambia las **diferencias** de las fusiones,
  no el recorrido de las revisiones: todos los commits de las ramas siguen dentro del alcance.
- Las reglas predeterminadas de Gitleaks, más las reglas de `.gitleaks.toml` del repositorio para
  URL de bases de datos con credenciales, claves secretas de Clerk y asignaciones explícitas de secretos
  en el entorno. Estas reglas añadidas detectan ejemplos de baja entropía que las reglas
  predeterminadas de entropía para claves de API podrían no marcar.
- No se confió en los comentarios `gitleaks:allow` dentro del código. Los valores secretos se ocultaron
  por completo, y en los resultados solo se usaron metadatos de archivo, commit, regla y línea.
- No se probó ninguna credencial con los proveedores. No se reescribió el historial y no
  se cambió ni rotó ninguna clave.

La revisión con las reglas predeterminadas tuvo **cero hallazgos**. La revisión ampliada sin filtros tuvo
**diez hallazgos**. La vista explícita de diferencias de fusión reportó **ocho ubicaciones** con
una atribución de commit distinta para el mismo material de ejemplo. Las **18 ubicaciones
de las dos vistas** se revisaron como textos de relleno históricos en la documentación;
no son 18 credenciales distintas.
La URL de base de datos usaba un usuario, una contraseña y un servidor de relleno;
las demás coincidencias eran asignaciones de plantilla, no credenciales emitidas por un proveedor.
Aquí no se reproduce ningún valor de credencial.

## Hallazgos revisados

| Archivo | Commit | Línea | Tipo | Evaluación |
| --- | --- | --- | --- | --- |
| `.env.example` | `8bc1e616cf0d0261a35e832a3ec9fe1c77161563` | 5 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `README.md` | `8bc1e616cf0d0261a35e832a3ec9fe1c77161563` | 79 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `.env.example` | `6d5cc8837e0de306afff42c5fe0ddc5c313f00d4` | 5 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `README.md` | `6d5cc8837e0de306afff42c5fe0ddc5c313f00d4` | 79 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `README.md` | `40e5c39d66793ad6262bfd219bfc6d7231e175d9` | 67 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `README.md` | `40e5c39d66793ad6262bfd219bfc6d7231e175d9` | 68 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 5 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 8 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 14 | Asignación de secreto en el entorno | Ejemplo de relleno |
| `.env.example` | `6c3aa4d16eeeff082c78f9b575cf562d5eb7c77d` | 2 | URL de base de datos con credenciales en línea | Ejemplo de relleno |
| `.env.example` | `606e107b2635d6b8dce1457e597f43ee8f862d6b` | 5 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `README.md` | `606e107b2635d6b8dce1457e597f43ee8f862d6b` | 79 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `README.md` | `c45c58d0964c4fa98bec2ed1ffcfc7f1e651d115` | 67 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `README.md` | `c45c58d0964c4fa98bec2ed1ffcfc7f1e651d115` | 68 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 5 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 8 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 14 | Asignación de secreto en el entorno, vista de diferencias de fusión | Ejemplo de relleno |
| `.env.example` | `02c2b47a9ded3ab37f23683f163189206374dc28` | 2 | URL de base de datos con credenciales en línea, vista de diferencias de fusión | Ejemplo de relleno |

Algunas coincidencias vienen de líneas de fusiones o líneas borradas; revisa las diferencias con el commit padre
cuando la línea citada ya no aparezca en el archivo resultante de ese commit.

**Lista de rotación: estos hallazgos no indican ninguna.** Esto no afirma
que todas las credenciales que el proyecto haya usado sean seguras. Rota cualquier credencial
real que se sepa, por otra vía, que quedó expuesta.
Si un valor de ejemplo se llegó a usar como credencial en un despliegue, reemplázalo;
que aparezca en una plantilla no hace seguro ese uso.

`.gitleaksignore` registra solo estas 18 huellas inmutables de commit, archivo, regla y línea.
No excluye rutas completas, los archivos `.env` actuales ni hallazgos futuros.
Una revisión que use esa lista revisada no debería tener hallazgos sin revisar.
El nuevo `.env.example` solo contiene nombres y comentarios, con valores vacíos.

## Repetir la revisión

Primero trae las ramas y etiquetas del repositorio; no uses un clon superficial.
Gitleaks 8.18 usa `detect`:

```sh
# Los informes pueden ser sensibles aun con los valores ocultos: guárdalos en tu equipo e ignorados.
gitleaks detect --source=. --config=.gitleaks.toml \
  --ignore-gitleaks-allow --redact=100 \
  --log-opts="--all --full-history --diff-merges=first-parent"
```

Las versiones recientes de Gitleaks ofrecen el comando equivalente `gitleaks git .`; consulta
la ayuda de la versión instalada. Para revisar los ejemplos ya reconocidos sin la lista revisada,
añade `--gitleaks-ignore-path=/dev/null` en un sistema POSIX. Esa revisión sin filtros
devuelve a propósito un código de salida de hallazgo por los ejemplos de arriba. Repítela también
sin `--diff-merges=first-parent` para reproducir la vista de diferencias normal; los
dos modos pueden atribuir el mismo material de ejemplo a commits distintos.

Cualquier hallazgo nuevo o sin explicación impide hacer público el repositorio
hasta que se revise y, si es real, se revoque o rote. No añadas una lista amplia de permitidos solo
para obtener un código de salida cero.

## Qué no cubre

- Reconocimiento de texto en capturas de pantalla, otro contenido binario ni revisión de información personal.
- Referencias remotas que no se trajeron o no eran accesibles, objetos inalcanzables, registros y artefactos de GitHub Actions,
  issues, versiones publicadas, forks, cuentas de proveedores ni sistemas desplegados.
- Una auditoría de dependencias, una prueba de penetración de la aplicación ni una prueba de seguridad.

Las 25 capturas de pantalla de prueba se quitaron del árbol rastreado actual, **no de los
commits anteriores**. Revisa las imágenes antiguas y otro material histórico en busca de información privada
antes de cambiar la visibilidad. Quitarlas del historial requeriría una aprobación aparte
de los dueños; esta preparación no reescribió el historial.

## Limpieza del repositorio

| Elemento | Antes | Árbol preparado |
| --- | --- | --- |
| Capturas de prueba rastreadas en la raíz | 25, con un total de 2,906,830 bytes | 0; las copias locales se conservan e ignoran |
| Carpetas rastreadas de resultados de pruebas o compilación | 0 | 0; se mantienen las exclusiones existentes |
| Logotipo original requerido de Citizai | Sin rastrear | Rastreado para que los clones limpios puedan compilar |
| URL de paquetes npm internas de Replit | 119 | Reemplazadas por URL del registro público, con las mismas versiones y hashes de integridad |
| Línea de copyright MIT existente | Presente | Sin cambios |

El directorio inicial del historial guardado ocupaba unos 6 MB. No se espera que se reduzca
por dejar de rastrear archivos, porque los commits anteriores se conservan a propósito. No
se afirma ninguna mejora en la velocidad de los puntos de control.
