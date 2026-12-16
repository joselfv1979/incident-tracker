# 🐞 Incident Tracker

[![CI](https://github.com/joselfv1979/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/joselfv1979/incident-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) | **Español**

Una aplicación web para **registrar, asignar, seguir y resolver incidencias** de un equipo de desarrollo o de soporte.

Cualquiera puede crear una cuenta (con verificación de correo) y reportar un problema. Los agentes lo asignan, lo hacen avanzar por un flujo de estados, lo comentan (con notas internas incluidas) y consultan estadísticas. Cada cambio queda registrado en un historial.

## Capturas de pantalla

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incidents-dark.png">
  <img alt="La lista de incidencias con filtros y etiquetas de estado y prioridad" src="docs/screenshots/incidents-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incident-detail-dark.png">
  <img alt="Una incidencia con sus datos, las acciones de estado y la línea de tiempo de actividad" src="docs/screenshots/incident-detail-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/statistics-dark.png">
  <img alt="La página de estadísticas" src="docs/screenshots/statistics-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/statistics-chart-dark.png">
  <img alt="El gráfico de tendencia con los valores de un día" src="docs/screenshots/statistics-chart-light.png" width="100%">
</picture>

<details>
<summary>Más capturas</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/users-dark.png">
  <img alt="La página de administración de usuarios" src="docs/screenshots/users-light.png" width="100%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/login-dark.png">
  <img alt="La página de acceso a la demo" src="docs/screenshots/login-light.png" width="50%">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/incidents-mobile-dark.png">
  <img alt="La lista de incidencias en un móvil" src="docs/screenshots/incidents-mobile-light.png" width="30%">
</picture>

</details>

## Características

- **Registro abierto con verificación de correo** y autenticación con JWT.
- **Roles**: `USER` reporta y sigue sus propias incidencias, `AGENT` trabaja en todas, y `ADMIN` además gestiona los roles desde la aplicación.
- **Incidencias** con flujo de estados (`OPEN → IN_PROGRESS → IN_REVIEW → RESOLVED → CLOSED`, con reapertura), prioridad, categoría y responsable.
- **Búsqueda y filtros** por texto, estado, prioridad, responsable y fechas, con paginación. Los filtros viven en la URL.
- **Comentarios**, incluidas las **notas internas** que solo ve el personal, con edición y borrado.
- **Historial de cambios**, mostrado junto a los comentarios en una única línea de tiempo.
- **Estadísticas** para el personal: totales, carga por responsable, creadas frente a resueltas por día (con un gráfico que se puede leer con el teclado) y tiempo medio de resolución.
- **Límite de peticiones** en el registro, el acceso y la verificación del correo.
- **Tema claro y oscuro** y una interfaz accesible: navegación por teclado, enlace para saltar al contenido y comprobaciones automáticas de accesibilidad en los tests.
- **Modo demostración** con datos de ejemplo y acceso en un clic, para probarla en segundos.
- **Documentación interactiva de la API** (OpenAPI y Swagger UI).

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Backend | Java 21, Spring Boot 4, Spring Data JPA, Spring Security (JWT), Bean Validation, Spring Mail |
| Base de datos | PostgreSQL 16, migraciones con Flyway |
| Frontend | Vue 3 (Composition API), TypeScript, Vite, Pinia, Vue Router, Tailwind CSS, pnpm |
| Tests | JUnit 5, Mockito, Testcontainers · Vitest, Vue Test Utils · Playwright con axe |
| Herramientas | Docker Compose, GitHub Actions, Dependabot, ESLint, Oxlint, Prettier |

## Inicio rápido

### Requisitos

- Java 21 o superior
- Node.js 20.19 o superior y [pnpm](https://pnpm.io) (la versión está fijada en `frontend/package.json`)
- Docker o Podman

### Ejecútala

```bash
git clone https://github.com/joselfv1979/incident-tracker.git
cd incident-tracker

# 1. Configuración: edita .env y define al menos JWT_SECRET (openssl rand -base64 48)
cp .env.example .env

# 2. PostgreSQL y un servidor de correo de desarrollo
docker compose up -d db mailpit

# 3. Backend, http://localhost:8080
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run
```

En otra terminal:

```bash
# 4. Frontend, http://localhost:5173
cd frontend
pnpm install
pnpm dev
```

| Qué | Dónde |
|-----|-------|
| Aplicación | http://localhost:5173 |
| Documentación de la API | http://localhost:8080/swagger-ui.html |
| Correos que envía la aplicación (Mailpit) | http://localhost:8025 |

Regístrate en la aplicación y abre el enlace de verificación desde Mailpit. El administrador definido por `ADMIN_EMAIL` y `ADMIN_PASSWORD` se crea al arrancar: entra con él, abre **Users** y asciende a agentes a quien corresponda.

Los servidores de desarrollo redirigen `/api` al backend, así que el navegador solo habla con un origen.

## Modo demostración

La demo está pensada para explorarla en pocos segundos, sin registrarse y sin crear datos. Ejecuta la misma aplicación en un modo en el que:

- Al arrancar con la base de datos vacía se crean seis usuarios inventados y quince incidencias repartidas en cuatro semanas: estados y prioridades variados, comentarios, una nota interna y estadísticas con actividad.
- La página de acceso ofrece entrar en un clic como administrador, agente o usuario. No hay contraseñas que compartir: ese acceso solo existe en modo demostración.
- El registro está desactivado (no hay servidor de correo y el contenido es público).
- Los datos se restablecen cada día a la hora de `DEMO_RESET_TIME` (`04:00` en `DEMO_ZONE`). Los identificadores se mantienen, así que una sesión abierta sigue funcionando tras el restablecimiento.
- Un aviso indica que es una demo y cuándo se restablece.

### Pruébala en local

La demo tiene su propia base de datos, en su propio contenedor, así que nunca toca tus datos de desarrollo:

```bash
# 1. La base de datos de la demo: puerto 5434, en memoria, vacía en cada arranque
docker compose -f docker-compose.demo.yml up -d --wait

# 2. El backend con el perfil "demo" (JWT_SECRET sigue viniendo de .env)
set -a; source .env; set +a
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=demo

# 3. El frontend, como siempre (en otra terminal)
cd frontend && pnpm dev
```

Detén antes el backend de desarrollo: los dos usan el puerto 8080. Cuando termines:

```bash
docker compose -f docker-compose.demo.yml down
```

La demo borra y vuelve a crear todo cada día, así que **se niega a arrancar, y a restablecerse, sobre una base de datos que tenga algo distinto de datos de demostración**. Si ves ese error, la estás apuntando a la base de datos equivocada. Tampoco definas `ADMIN_EMAIL` ni `ADMIN_PASSWORD` en la demo: el restablecimiento borraría a ese administrador.

| Base de datos | Puerto | La usa |
|---------------|--------|--------|
| `incidents` | 5432 | Desarrollo (`docker-compose.yml`) |
| `e2e` | 5433 | Tests de extremo a extremo (`e2e/docker-compose.yml`) |
| `incidents_demo` | 5434 | La demo (`docker-compose.demo.yml`) |

Las capturas de este README están hechas con la demo, así que muestran lo que ve un visitante.

## Configuración

El backend lee su configuración de variables de entorno. `.env.example` las lista con valores de desarrollo, y `.env` está ignorado por Git.

| Variable | Descripción | Por defecto |
|----------|-------------|-------------|
| `DB_URL` | URL JDBC de PostgreSQL | ninguno |
| `DB_USER`, `DB_PASSWORD` | Credenciales de la base de datos | ninguno |
| `DB_NAME` | Nombre de la base de datos que usa Docker Compose | `incidents` |
| `JWT_SECRET` | Clave que firma los tokens, de al menos 32 bytes | ninguno |
| `JWT_EXPIRATION` | Duración de un token | `1h` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Administrador que se crea al arrancar si no existe | ninguno |
| `MAIL_HOST`, `MAIL_PORT` | Servidor SMTP | `localhost`, `1025` |
| `MAIL_FROM` | Remitente de los correos | `no-reply@incident-tracker.local` |
| `APP_BASE_URL` | URL del frontend que se usa en los enlaces de los correos | `http://localhost:5173` |
| `VERIFICATION_TOKEN_TTL` | Duración de un enlace de verificación | `24h` |
| `VERIFICATION_RESEND_COOLDOWN` | Tiempo mínimo entre correos de verificación | `60s` |
| `RATE_LIMIT_ENABLED` | Activa o desactiva el límite de peticiones | `true` |
| `API_DOCS_ENABLED` | Sirve la especificación OpenAPI y Swagger UI | `true` |
| `DEMO_ENABLED` | Modo demostración (también lo activa el perfil `demo`) | `false` |
| `DEMO_RESET_TIME`, `DEMO_ZONE` | Cuándo se restablecen los datos de la demo | `04:00`, `Europe/Madrid` |
| `SERVER_PORT` | Puerto del backend | `8080` |

Los valores de `.env.example` son para desarrollo local. **Cualquier despliegue público debe usar su propio `JWT_SECRET` aleatorio, una contraseña de administrador fuerte y, si el registro está abierto, un servidor SMTP real.**

## Límite de peticiones

El registro, el acceso, el reenvío del correo de verificación y la verificación del correo se limitan por dirección del cliente, y los accesos fallidos se limitan además por cuenta:

| Qué | Límite |
|-----|--------|
| Acceso, por dirección | 20 cada 5 minutos |
| Accesos fallidos, por cuenta | 10 cada 15 minutos (la cuenta queda bloqueada ese tiempo) |
| Registro, por dirección | 5 por hora |
| Reenvío de verificación, por dirección | 5 por hora |
| Verificación del correo, por dirección | 20 por hora |

Las peticiones rechazadas reciben `429 Too Many Requests` con una cabecera `Retry-After`. Los límites están en `application.properties` (`app.rate-limit.*`). Los contadores viven en memoria: se reinician al reiniciar la aplicación y no se comparten entre instancias.

**Detrás de un proxy inverso**, todas las peticiones llegan desde la dirección del proxy salvo que se le diga a Spring que confíe en las cabeceras de reenvío, y entonces el límite se aplicaría a todos los usuarios juntos. Define `SERVER_FORWARD_HEADERS_STRATEGY=native`, asegúrate de que el proxy sobrescribe `X-Forwarded-For` (nunca añade a lo que envió el cliente) y de que la aplicación solo es accesible a través del proxy. Si no, un cliente podría inventar la cabecera y saltarse el límite.

## Estructura del proyecto

```
incident-tracker/
├── backend/             API REST con Spring Boot (auth, user, incident, comment, history, stats, demo...)
├── frontend/            Aplicación de una sola página con Vue 3
├── e2e/                 Tests de extremo a extremo con Playwright, con su propio entorno aislado
├── docs/                Documentación y capturas de pantalla
├── .github/             Workflow de CI, formularios de issues, plantilla de PR y Dependabot
├── docker-compose.yml        PostgreSQL y Mailpit para desarrollo
└── docker-compose.demo.yml   La base de datos de la demo
```

`docs/PROJECT_OVERVIEW.es.md` explica con más detalle el propósito, la estructura, las entidades y relaciones, los objetivos de aprendizaje y la hoja de ruta.

## Documentación de la API

Con el backend en marcha, la documentación interactiva está en http://localhost:8080/swagger-ui.html y la especificación OpenAPI en http://localhost:8080/v3/api-docs.

Para probar los endpoints protegidos, llama a `POST /api/auth/login`, copia el `accessToken`, pulsa **Authorize** y pégalo. En modo demostración, `POST /api/demo/login` te da un token sin contraseña. Define `API_DOCS_ENABLED=false` para desactivar la documentación.

## Ejecutar los tests

```bash
# Backend: necesita Docker o Podman. Arranca su propio PostgreSQL con Testcontainers,
# así que no hacen falta ni .env ni la base de datos de desarrollo.
cd backend && ./mvnw verify

# Frontend
cd frontend && pnpm lint && pnpm build && pnpm test:unit --run
```

### Tests de extremo a extremo

La carpeta `e2e/` contiene tests de Playwright que manejan un navegador real contra todo el sistema, incluidas comprobaciones automáticas de accesibilidad con axe en los temas claro y oscuro. Usan su propio entorno aislado (PostgreSQL en el 5433, Mailpit en el 8026, backend en el 8081 y frontend en el 5174), así que no tocan los datos de desarrollo. El límite de peticiones está desactivado ahí, porque los tests registran y dan acceso a muchos usuarios desde una sola dirección.

```bash
cd frontend && pnpm install        # una vez
cd ../e2e
pnpm install
pnpm exec playwright install chromium
pnpm services:up
pnpm test                          # la aplicación
pnpm test:demo                     # el modo demostración (reinicia antes los servicios)
pnpm report                        # informe HTML
pnpm services:down
```

### Capturas de pantalla

Las imágenes de `docs/screenshots/` se generan, no se hacen a mano: un script de Playwright arranca el modo demostración y fotografía la aplicación en los temas claro y oscuro. Vuelve a ejecutarlo cuando la interfaz cambie de forma visible:

```bash
cd e2e
pnpm screenshots
pnpm services:down
```

Necesita Docker (o Podman) y sustituye las imágenes de `docs/screenshots/`. Haz commit solo cuando hayan cambiado de verdad: cada versión queda en el historial.

## Estado

El producto está completo: autenticación y registro, gestión de incidencias, historial y comentarios, estadísticas, administración de usuarios, límite de peticiones, una interfaz rediseñada y accesible, un modo demostración y tests en todos los niveles (unitarios, de integración con Testcontainers y de extremo a extremo).

Los Dockerfiles, la configuración de producción y la guía de despliegue están listos; queda publicar la demo. La hoja de ruta completa está en [`docs/PROJECT_OVERVIEW.es.md`](docs/PROJECT_OVERVIEW.es.md).

## Despliegue

La demo se ejecuta en un servidor gratuito Ampere (ARM) de Oracle Cloud con Docker Compose y Caddy, que obtiene solo el certificado HTTPS. GitHub Actions construye las imágenes y las publica en el GitHub Container Registry. La guía paso a paso está en [`docs/DEPLOYMENT.es.md`](docs/DEPLOYMENT.es.md).

## Contribuir

Las contribuciones son bienvenidas. Lee antes [CONTRIBUTING.es.md](CONTRIBUTING.es.md): explica el flujo de trabajo (una rama y una pull request por tarea, Conventional Commits), las comprobaciones que deben pasar y las convenciones del proyecto.

## Licencia

Este proyecto se distribuye bajo la [licencia MIT](LICENSE).
