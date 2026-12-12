# Contribuir a Incident Tracker

[English](CONTRIBUTING.md) | **Español**

Gracias por tu interés en el proyecto. Esta guía explica cómo preparar el entorno, cómo se hacen los cambios y cómo es una buena pull request.

## Contenido

1. [Preparar el entorno](#preparar-el-entorno)
2. [Flujo de trabajo](#flujo-de-trabajo)
3. [Commits y pull requests](#commits-y-pull-requests)
4. [Estilo de código](#estilo-de-código)
5. [Tests](#tests)
6. [Cambios en la base de datos](#cambios-en-la-base-de-datos)
7. [Cambios en la API](#cambios-en-la-api)
8. [Dependencias](#dependencias)
9. [Seguridad](#seguridad)
10. [Documentación](#documentación)
11. [Reportar problemas y proponer funcionalidades](#reportar-problemas-y-proponer-funcionalidades)

## Preparar el entorno

Requisitos:

- Java 21 o superior
- Node.js 20.19 o superior (el CI usa la 24) y [pnpm](https://pnpm.io); la versión exacta está en `frontend/package.json` (`packageManager`)
- Docker o Podman, para los servicios de desarrollo y para los tests

```bash
git clone https://github.com/joselfv1979/incident-tracker.git
cd incident-tracker
cp .env.example .env          # luego edítalo: al menos JWT_SECRET
docker compose up -d db mailpit
```

Ejecuta el backend y el frontend en dos terminales:

```bash
# Terminal 1: backend (http://localhost:8080)
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run

# Terminal 2: frontend (http://localhost:5173)
cd frontend && pnpm install && pnpm dev
```

Los correos que envía la aplicación (como el enlace de verificación) no salen de tu máquina: abre Mailpit en http://localhost:8025 para leerlos. La documentación interactiva de la API está en http://localhost:8080/swagger-ui.html. Para probar el modo demostración, que tiene su propia base de datos, mira el README.

No pongas nunca credenciales reales en `.env.example`. El archivo `.env` está ignorado por Git.

## Flujo de trabajo

- `main` siempre se puede publicar y está protegida: los cambios solo llegan mediante una pull request cuyas comprobaciones pasan.
- **Una rama por tarea**, creada desde un `main` actualizado, con el nombre `<tipo>/<descripción-corta>`:

  | Tipo | Se usa para |
  |------|-------------|
  | `feat/` | Una funcionalidad nueva |
  | `fix/` | Corregir un error |
  | `docs/` | Solo documentación |
  | `test/` | Solo tests |
  | `chore/` | Herramientas, configuración, dependencias |
  | `ci/` | Integración continua |
  | `refactor/` | Cambios que no alteran el comportamiento |

- Mantén las ramas pequeñas y centradas. Una rama que mezcla cosas sin relación es difícil de revisar.
- Las pull requests se fusionan con **squash and merge**, así que cada pull request se convierte en un único commit en `main`.

```bash
git switch main && git pull --prune
git switch -c feat/mi-cambio
# ... trabaja, haz commit, sube ...
git push -u origin feat/mi-cambio
```

Después del merge, borra tu rama local. Git puede decir que "no está completamente fusionada" por el squash: es lo esperado, y `git branch -D` es seguro una vez que la pull request aparece como fusionada.

## Commits y pull requests

Los mensajes de commit y los títulos de las pull requests siguen [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(backend): add incident comments
fix(frontend): keep the session when the server is unavailable
docs: update the contributing guide
```

El título de la pull request se convierte en el mensaje del commit en `main`, así que escríbelo con cuidado.

Rellena la plantilla de la pull request: qué cambia, por qué, cómo probarlo y la lista de comprobación. Si el cambio se ve, añade una captura. Enlaza la issue relacionada con `Closes #<número>`.

Antes de abrir una pull request, ejecuta las comprobaciones de la parte que has cambiado (mira [Tests](#tests)). Las mismas comprobaciones se ejecutan en el CI, y todas deben pasar.

## Estilo de código

- **EditorConfig** (`.editorconfig`) define la sangría, los saltos de línea y la codificación de todos los archivos. Instala el plugin de tu editor si no lo soporta de forma nativa.
- **Backend (Java)**: sangría de 4 espacios, inyección por constructor, DTOs como records, y las reglas de negocio en los servicios, no en los controladores. No devuelvas entidades desde la API.
- **Frontend (TypeScript y Vue)**: Composition API con `<script setup lang="ts">`. ESLint, Oxlint y Prettier están configurados, y `pnpm lint` corrige lo que puede: revisa `git diff` después. Muestra el texto de los usuarios como texto, nunca con `v-html`.
- **Estilos**: utilidades de Tailwind con los tokens de diseño (`bg-surface`, `text-fg`, `border-line`...), no reglas nuevas en `main.css`. Los colores deben funcionar en el tema claro y en el oscuro. `pnpm css:audit` lista las clases definidas en la hoja de estilos que nadie usa.
- Cada `vi.fn()` de los tests necesita su parámetro de tipo, por ejemplo `vi.fn<() => void>()`.
- Escribe el código, los comentarios, los mensajes de commit y la documentación en **inglés**. Las versiones en español de los documentos son traducciones (mira [Documentación](#documentación)).

## Tests

| Parte | Comando | Notas |
|-------|---------|-------|
| Backend | `cd backend && ./mvnw verify` | Necesita Docker o Podman: los tests de integración arrancan un PostgreSQL desechable con Testcontainers. No necesitan `.env` ni la base de datos de desarrollo |
| Frontend | `cd frontend && pnpm lint && pnpm build && pnpm test:unit --run` | `pnpm build` también comprueba los tipos |
| Extremo a extremo | `cd e2e && pnpm services:up && pnpm test && pnpm services:down` | Usa su propio entorno aislado, con el límite de peticiones desactivado (los tests registran y dan acceso a muchos usuarios desde una dirección). Mira el README |
| Demo | `cd e2e && pnpm test:demo && pnpm services:down` | El mismo entorno con el backend en modo demostración |

Qué probar:

- Una regla o comportamiento nuevo viene con un test que falla sin él.
- Las reglas sobre quién puede hacer qué (permisos y visibilidad) merecen un test para el caso permitido **y** para el prohibido.
- La corrección de un error empieza por un test que lo reproduce.
- Añade un test de extremo a extremo solo para un flujo que importe a los usuarios y que atraviese el navegador, el frontend y el backend. Son lentos, así que mantenlos pocos. Los tests de extremo a extremo también ejecutan comprobaciones automáticas de accesibilidad (axe) en las páginas principales de los dos temas.

Un build en verde no demuestra que algo se vea en pantalla. Abre la aplicación y prueba tu cambio.

## Cambios en la base de datos

El esquema lo gestiona Flyway, en `backend/src/main/resources/db/migration/`.

- **No edites nunca una migración que ya esté fusionada.** Flyway guarda un checksum de cada una y falla si cambia. Añade en su lugar una nueva `V<siguiente>__descripcion.sql`.
- Usa `V<número>__descripcion_corta.sql`, con dos guiones bajos.
- Mantén las migraciones pequeñas y, cuando una añada una restricción a datos existentes, explica en la pull request cómo se tratan las filas que ya hay.
- Hibernate solo valida el esquema (`ddl-auto=validate`): actualiza la entidad y la migración a la vez.
- Los tests de migraciones aplican todas las migraciones a una base de datos vacía, así que una migración rota hace fallar el build.

## Cambios en la API

- Documenta cada endpoint con `@Operation` (un resumen, y una descripción cuando haya reglas) y las respuestas de error relevantes con `@ApiResponse`. Marca los endpoints públicos con `@SecurityRequirements`.
- Un endpoint nuevo debe añadirse a la lista de `OpenApiDocumentationTest`, que falla cuando un endpoint no tiene resumen.
- Aplica los permisos en el backend. La interfaz oculta lo que un usuario no puede hacer, pero quien debe rechazarlo es el backend.
- Cuando un usuario pide algo que no debe ver, responde `404` en lugar de `403`, para que la respuesta no revele que existe.
- No expongas más de lo que el cliente necesita: los datos de usuario en las respuestas se limitan a id, nombre y rol.

## Dependencias

Cada dependencia es código en el que tienes que confiar, así que añádelas con moderación.

- Prefiere la plataforma y las librerías que ya están en el proyecto antes de añadir una nueva.
- **pnpm** está configurado con una cuarentena de versiones (`minimumReleaseAge`) y bloquea los scripts de instalación de las dependencias salvo que estén en `allowBuilds`. No relajes esos ajustes para instalar algo: elige una versión lo bastante antigua y explica cualquier excepción en la pull request.
- Sube el lockfile (`pnpm-lock.yaml`). El CI instala con `--frozen-lockfile`.
- Las dependencias de Maven que no gestiona Spring Boot (por ejemplo springdoc) tienen su versión fijada en `pom.xml`.
- Dependabot abre pull requests para Maven, pnpm, GitHub Actions y Docker Compose. Lee las notas de las versiones mayores antes de fusionar, y deja que el CI decida en el resto.

## Seguridad

- **No subas nunca secretos**: contraseñas, tokens, claves o archivos `.env`. Los valores de tests, CI y demo deben ser claramente desechables.
- Si encuentras una vulnerabilidad, **no** abras una issue pública. Repórtala en privado desde la pestaña *Security* del repositorio (*Report a vulnerability*).
- Piensa en el abuso cuando añadas un endpoint público: quién puede llamarlo, con qué frecuencia y qué revela. Un endpoint público del que se puede abusar (crea datos, envía correo o comprueba credenciales) debe estar cubierto por el limitador de peticiones: mira `RateLimitConfig`.
- Todo lo que borre datos de forma automática debe comprobar que actúa sobre lo que cree. La demo se niega a ejecutarse sobre una base de datos que tenga algo distinto de datos de demostración.

## Documentación

- Actualiza el README y `docs/` cuando un cambio afecte a cómo se prepara, ejecuta o usa el proyecto.
- `docs/PROJECT_OVERVIEW.es.md` describe el propósito, la estructura, las entidades y la hoja de ruta. Mantenlo sincronizado cuando cambien.
- **Los documentos en inglés son la fuente, y cada uno tiene una traducción al español** a su lado: `README.es.md`, `CONTRIBUTING.es.md` y `docs/PROJECT_OVERVIEW.es.md`. Cuando cambies un documento, actualiza su traducción en la misma pull request. Mantén las mismas secciones, bloques de código y enlaces, y deja el enlace de idioma en las primeras líneas.
- `node docs/check-translations.mjs` comprueba que cada traducción conserva la estructura de su original. No juzga la traducción, pero detecta una sección que se añadió solo en un lado. El CI lo ejecuta.
- Cuando cambies la interfaz de forma visible, regenera las capturas con `pnpm screenshots` (mira el README) en la misma pull request.
- Los datos de la demo viven en `DemoData.java`, y las capturas y los tests de extremo a extremo de la demo dependen de ellos (`e2e/support/demo.ts`). Si los cambias, ejecuta `pnpm test:demo` y regenera las capturas.

## Reportar problemas y proponer funcionalidades

Usa los formularios de issues:

- **Bug report**: qué pasó, los pasos para reproducirlo, qué esperabas y el entorno. Quita cualquier secreto de los logs antes de pegarlos.
- **Feature request**: el problema, la solución propuesta y cómo saber que está terminada.

Para un cambio grande, abre antes una issue para poder hablarlo antes de dedicarle tiempo.
