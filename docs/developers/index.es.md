# Instala tu propio Citizai

Citizai es de código abierto bajo la licencia MIT, así que cualquier medio o grupo cívico puede tener su propia copia. Estos pasos te llevan del código a Citizai funcionando en tu navegador. El [README](https://github.com/Pasquines/citizai#readme) (en inglés) tiene la referencia completa.

## Lo que necesitas

- **Node.js 24** y npm
- Tu propia base de datos **PostgreSQL**. El adaptador actual usa WebSockets, así que una base de datos en Neon funciona tal cual; un servidor PostgreSQL local necesita un proxy de WebSocket compatible u otro adaptador.
- Tu propia app de **Clerk** (inicio de sesión) y una clave de la API de **Google Gemini** (resúmenes y traducción)
- Opcional: una clave de la API de **Congress.gov** y una clave de **LIMS del Concilio de DC**, para legislación federal y de DC

Usa tus propios datos y claves de desarrollo. Los proveedores de hosting, base de datos, inicio de sesión e IA pueden cobrar por sus servicios.

## 1. Obtén el código

```sh
git clone https://github.com/Pasquines/citizai.git
cd citizai
npm ci
cp .env.example .env
```

## 2. Añade tu configuración

Llena `.env` con tus propios valores. `.env.example` explica cada variable. Nunca subas `.env` al repositorio.

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Tu base de datos PostgreSQL |
| `GEMINI_API_KEY` | Resúmenes, traducción y herramientas cívicas con IA |
| `GEMINI_DAILY_BUDGET_USD`, `GEMINI_DAILY_REQUEST_LIMIT` | Límites diarios para Gemini, con parada total (opcional; por defecto, $2 estimados y 2,000 solicitudes al día, en UTC). Al llegar a uno, la IA se detiene hasta el día siguiente y se abre un issue con la etiqueta "alert" |
| `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` | Inicio de sesión (las tres de la misma app de Clerk) |
| `CONGRESS_API_KEY` | Proyectos de ley federales de Congress.gov (opcional) |
| `DC_LIMS_API_KEY` | Legislación del Concilio de DC (opcional; sin ella, DC aparece como no disponible) |
| `GITHUB_ISSUES_TOKEN` | Abre un issue en GitHub por cada mensaje del formulario de comentarios, sin correos, teléfonos ni nombres (opcional; un token detallado con Issues: lectura y escritura en el repositorio) |

## 3. Prepara la base de datos y arranca

El servidor no carga `.env` por su cuenta, así que estos comandos se lo pasan:

```sh
# Escribe el esquema: úsalo solo en tu propia base de datos nueva o de desarrollo.
node --env-file=.env --run db:push

# Arranca la app web y la API en el puerto 5000.
node --env-file=.env --run dev
```

Abre `http://localhost:5000`. Deberías ver la página principal de Citizai.

Opcional: añade las fechas cívicas nacionales iniciales a tu base de datos.

```sh
node --env-file=.env --import tsx scripts/seed-civic-events.ts --confirm
```

## 4. Importaciones legislativas programadas (opcional)

La legislación de los territorios se recoge con un workflow de GitHub Actions (`.github/workflows/legislative-import.yml`) que corre cada seis horas y se puede iniciar a mano desde la pestaña Actions. Nunca corre dentro de la app.

En la configuración de GitHub de tu copia, añade el secret de Actions **`DATABASE_URL`**, apuntando a la misma base de datos que usa tu app. Usa una base de datos de prueba hasta que estés listo.

## Verificaciones antes de enviar cambios

```sh
npm test       # pruebas
npm run check  # TypeScript
npm run build  # build de producción
```

Sigue con: [Cómo está hecho](architecture.md) · [Cómo contribuir](contributing.md)
