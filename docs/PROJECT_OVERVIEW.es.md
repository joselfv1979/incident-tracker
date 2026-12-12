# Incident Tracker — Visión general del proyecto

[English](PROJECT_OVERVIEW.md) | **Español**

Un proyecto de aprendizaje construido paso a paso: una aplicación web para **registrar, asignar, seguir y resolver incidencias** de un equipo de desarrollo o de soporte.

> Estado a diciembre de 2026. El producto está completo y probado. Lo que queda es publicarlo.

## Contenido

1. [Propósito](#1-propósito)
2. [Estructura](#2-estructura)
3. [Entidades y relaciones](#3-entidades-y-relaciones)
4. [Objetivos de aprendizaje por etapas](#4-objetivos-de-aprendizaje-por-etapas)
5. [Lo que se ha hecho hasta ahora](#5-lo-que-se-ha-hecho-hasta-ahora)
6. [Lo que queda por hacer](#6-lo-que-queda-por-hacer)

## 1. Propósito

### El producto

Incident Tracker centraliza la gestión de incidencias en un solo lugar:

- Cualquier usuario registrado puede **reportar** un problema.
- Los agentes lo **asignan** a un responsable, lo hacen avanzar por un **flujo de estados** y lo comentan en **comentarios**, incluidas notas internas que quien reportó no ve.
- Cada cambio queda en un **historial**, que se muestra junto a los comentarios en una línea de tiempo.
- Los agentes y los administradores consultan **estadísticas**: carga de trabajo, tendencias y tiempos de resolución.
- Los administradores gestionan los **roles** de los usuarios desde la aplicación.

### Los roles

| Rol | Quién es | Qué hace |
|-----|----------|----------|
| `USER` | Quien reporta los problemas | Crea incidencias, sigue y comenta las suyas, reabre las suyas resueltas |
| `AGENT` | Miembro del equipo de desarrollo o de soporte | Ve todas las incidencias, cambia el estado y la prioridad, asigna, escribe notas internas, ve las estadísticas |
| `ADMIN` | Un agente que además administra el sistema | Todo lo que hace un agente, más gestionar roles y moderar comentarios |

El registro es **abierto**, con **verificación de correo**: todos empiezan como `USER`, y un administrador asciende a quienes se incorporan al equipo. Un **modo demostración** con datos de ejemplo y acceso en un clic permite que cualquiera explore la aplicación en segundos.

### El objetivo detrás del producto

El proyecto es también un **vehículo de portfolio y de aprendizaje**. Se construye como trabajaría un equipo profesional: una rama y una pull request por tarea, comprobaciones automáticas en cada cambio, la seguridad presente desde el principio y decisiones que se pueden explicar y defender.

## 2. Estructura

### Tecnologías

| Capa | Tecnología |
|------|------------|
| Backend | Java 21, Spring Boot 4, Spring Web, Spring Data JPA, Spring Security (servidor de recursos OAuth2, JWT con HS256), Bean Validation, Lombok, Spring Mail |
| Base de datos | PostgreSQL 16, migraciones con Flyway |
| Frontend | Vue 3 (Composition API), TypeScript, Vite, Pinia, Vue Router, Tailwind CSS, pnpm |
| Calidad | JUnit 5, Mockito, Testcontainers · Vitest, Vue Test Utils · Playwright con axe · ESLint, Oxlint, Prettier |
| Herramientas | Docker Compose, GitHub Actions, Dependabot |

### Estructura del repositorio

```
incident-tracker/
├── backend/                         API REST con Spring Boot
│   ├── src/main/java/com/jose/backend/
│   │   ├── auth/                    Acceso, registro, verificación de correo, JWT
│   │   ├── comment/                 Comentarios de las incidencias, notas internas
│   │   ├── common/                  Gestión de errores, paginación
│   │   ├── config/                  Configuración de seguridad, JWT y OpenAPI
│   │   ├── demo/                    Modo demostración: datos de ejemplo, acceso en un clic, reinicio diario
│   │   ├── health/                  Comprobación de salud
│   │   ├── history/                 Historial de cambios (lo escribe un listener de eventos)
│   │   ├── incident/                Incidencias, flujo de estados, filtros
│   │   ├── ratelimit/               Límite de peticiones
│   │   ├── stats/                   Consultas de estadísticas
│   │   └── user/                    Usuarios, roles, usuario actual
│   ├── src/main/resources/          Configuración, perfil "demo" y migraciones de Flyway (V1 a V5)
│   └── src/test/                    Tests unitarios y de integración
├── frontend/                        Aplicación de una sola página con Vue 3
│   └── src/                         api, components, composables, router, stores, styles, utils, views
├── e2e/                             Tests de Playwright (aplicación, demo, accesibilidad) y capturas
├── docs/                            Documentación, capturas y la comprobación de las traducciones
├── .github/                         Workflow de CI, formularios de issues, plantilla de PR, Dependabot
├── docker-compose.yml               PostgreSQL y Mailpit para desarrollo
├── docker-compose.demo.yml          La base de datos de la demo
├── .env.example                     Variables que necesita la aplicación
└── README.md  CONTRIBUTING.md  LICENSE
```

### La API de un vistazo

| Área | Endpoints |
|------|-----------|
| Salud | `GET /api/health` |
| Autenticación | `POST /api/auth/login` · `POST /api/auth/register` · `POST /api/auth/verify-email` · `POST /api/auth/resend-verification` · `GET /api/auth/me` |
| Usuarios | `GET /api/users` (admin) · `GET /api/users/assignable` (personal) · `PATCH /api/users/{id}/role` (admin) |
| Incidencias | `POST /api/incidents` · `GET /api/incidents` (filtros, orden, paginación) · `GET /api/incidents/{id}` · `PUT /api/incidents/{id}` · `PATCH /api/incidents/{id}/status` · `PATCH /api/incidents/{id}/assignee` |
| Historial | `GET /api/incidents/{id}/history` |
| Comentarios | `GET` y `POST /api/incidents/{id}/comments` · `PUT` y `DELETE /api/incidents/{id}/comments/{commentId}` |
| Estadísticas (personal) | `GET /api/stats/summary` · `GET /api/stats/trend` · `GET /api/stats/resolution-time` |
| Demo | `GET /api/demo/status` · `POST /api/demo/login` (solo en modo demostración) |

### Rutas del frontend

`/login` · `/register` · `/verify-email` · `/incidents` · `/incidents/new` · `/incidents/:id` · `/incidents/:id/edit` · `/stats` (personal) · `/admin/users` (administradores) · una página "Page not found" para cualquier otra dirección.

### Decisiones de diseño clave

- **API sin estado**: JWT en la cabecera `Authorization`, sin sesiones ni cookies, así que no hay CSRF.
- **Los roles se leen de la base de datos en cada petición**, no del token, de modo que un cambio de rol o una cuenta borrada surten efecto al instante.
- **Las reglas de visibilidad viven en el backend.** Un usuario que pide la incidencia de otro recibe `404`, como si no existiera. La interfaz solo oculta lo que el backend rechazaría.
- **Historial mediante eventos**: `IncidentService` publica un evento `IncidentChanged` y un listener del paquete `history` lo guarda en la misma transacción.
- **Los correos de verificación se envían después de confirmar la transacción**, y solo se guarda un hash del token.
- **Límite de peticiones** por dirección en el registro, el acceso y la verificación, y por cuenta en los accesos fallidos, con una ventana deslizante en memoria. Los clientes IPv6 se agrupan por su prefijo /64, y las cabeceras de reenvío nunca se leen a mano.
- **Modo demostración** en una base de datos propia, con datos de ejemplo creados a través de los servicios reales, un reinicio diario que conserva los identificadores (para que las sesiones abiertas sobrevivan) y una protección que se niega a ejecutarse sobre una base de datos que contenga otra cosa.
- **Las estadísticas se agregan en la base de datos**, en UTC, y se dibujan sin librería de gráficos: el gráfico se puede leer con el teclado y tiene una tabla de datos.
- **Sistema de diseño**: tokens de color para un tema claro y uno oscuro, contraste accesible y foco visible. La accesibilidad forma parte de los tests: los tests de extremo a extremo ejecutan axe en las páginas principales de los dos temas.
- **Los tests usan un PostgreSQL desechable** que arranca Testcontainers.

### Convenciones de trabajo

- Una rama por tarea: `feat/…`, `fix/…`, `docs/…`, `test/…`, `chore/…`, `ci/…`, `refactor/…`.
- Los commits y los títulos de las pull requests siguen Conventional Commits.
- Cada pull request usa la plantilla, pasa las comprobaciones del CI y se fusiona con **squash and merge** en `main`.
- Los documentos en inglés son la fuente y cada uno tiene una traducción al español a su lado.

## 3. Entidades y relaciones

### Diagrama

```mermaid
erDiagram
    USERS ||--o{ INCIDENTS : "reports (reporter_id)"
    USERS |o--o{ INCIDENTS : "is assigned (assignee_id)"
    INCIDENTS ||--o{ COMMENTS : has
    USERS ||--o{ COMMENTS : writes
    INCIDENTS ||--o{ INCIDENT_HISTORY : "changes recorded in"
    USERS ||--o{ INCIDENT_HISTORY : "performs (actor_id)"
    USERS ||--o{ EMAIL_VERIFICATION_TOKENS : owns

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role
        boolean email_verified
        timestamptz created_at
    }
    INCIDENTS {
        bigint id PK
        varchar title
        text description
        varchar status
        varchar priority
        varchar category
        bigint reporter_id FK
        bigint assignee_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz resolved_at
    }
    COMMENTS {
        bigint id PK
        bigint incident_id FK
        bigint author_id FK
        text body
        boolean internal
        timestamptz created_at
        timestamptz edited_at
    }
    INCIDENT_HISTORY {
        bigint id PK
        bigint incident_id FK
        bigint actor_id FK
        varchar field
        varchar old_value
        varchar new_value
        timestamptz created_at
    }
    EMAIL_VERIFICATION_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        timestamptz expires_at
        timestamptz used_at
        timestamptz created_at
    }
```

### Las entidades

| Entidad | Tabla | Qué representa |
|---------|-------|----------------|
| `User` | `users` | Una persona con cuenta. La tabla está en plural porque `user` es una palabra reservada en PostgreSQL |
| `Incident` | `incidents` | Un problema reportado, con un estado, una prioridad, quien lo reportó y un responsable opcional |
| `Comment` | `comments` | Un mensaje en una incidencia. Puede ser una nota interna, visible solo para el personal |
| `IncidentHistory` | `incident_history` | Un cambio registrado de una incidencia: qué cambió, de qué a qué y quién lo hizo |
| `EmailVerificationToken` | `email_verification_tokens` | Un token de un solo uso y con caducidad para confirmar una dirección de correo. Solo se guarda su hash SHA-256 |

### Las relaciones

| Relación | Significado | Al borrar |
|----------|-------------|-----------|
| `users` 1 — N `incidents` (quien reporta) | Cada incidencia tiene exactamente un autor | No se permite: un usuario con incidencias no se puede borrar |
| `users` 0..1 — N `incidents` (responsable) | Una incidencia puede tener responsable, que debe ser agente o administrador | No se permite |
| `incidents` 1 — N `comments` | Un hilo por incidencia | Los comentarios se borran con la incidencia |
| `users` 1 — N `comments` (autor) | Quién lo escribió | No se permite |
| `incidents` 1 — N `incident_history` | El rastro de auditoría de una incidencia | El historial se borra con la incidencia |
| `users` 1 — N `incident_history` (actor) | Quién hizo el cambio | No se permite |
| `users` 1 — N `email_verification_tokens` | Un usuario puede tener varios tokens, solo vale el último | Los tokens se borran con el usuario |

### Enumeraciones

Se guardan como cadenas con restricciones `CHECK`, así que añadir un valor es una migración de una línea.

| Enumeración | Valores |
|-------------|---------|
| `Role` | `USER`, `AGENT`, `ADMIN` |
| `IncidentStatus` | `OPEN`, `IN_PROGRESS`, `IN_REVIEW`, `RESOLVED`, `CLOSED` |
| `IncidentPriority` | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` |
| `ChangedField` (historial) | `CREATED`, `STATUS`, `PRIORITY`, `ASSIGNEE`, `TITLE`, `DESCRIPTION`, `CATEGORY` |

### Flujo de estados

| Desde | Hacia |
|-------|-------|
| `OPEN` | `IN_PROGRESS` |
| `IN_PROGRESS` | `IN_REVIEW`, `OPEN` |
| `IN_REVIEW` | `RESOLVED`, `IN_PROGRESS` |
| `RESOLVED` | `CLOSED`, `OPEN` (reabrir) |
| `CLOSED` | `OPEN` (reabrir) |

Cualquier otra transición devuelve `409`. `resolved_at` se rellena al resolver una incidencia y se borra al reabrirla. Quien reporta solo puede reabrir sus propias incidencias resueltas.

### Permisos

| Acción | USER | AGENT | ADMIN |
|--------|:----:|:-----:|:-----:|
| Crear una incidencia | ✅ | ✅ | ✅ |
| Ver incidencias | solo las suyas | todas | todas |
| Editar título, descripción y categoría | las suyas, mientras estén abiertas | todas | todas |
| Cambiar la prioridad | ❌ | ✅ | ✅ |
| Cambiar el estado | reabrir las suyas resueltas | ✅ | ✅ |
| Asignar una incidencia | ❌ | ✅ | ✅ |
| Comentar | en las incidencias que ve | ✅ | ✅ |
| Escribir o ver notas internas | ❌ | ✅ | ✅ |
| Editar un comentario | el suyo | el suyo | el suyo |
| Borrar un comentario | el suyo | el suyo | cualquiera |
| Ver estadísticas | ❌ | ✅ | ✅ |
| Listar usuarios y cambiar roles | ❌ | ❌ | ✅ (no su propio rol) |

### Migraciones

| Versión | Contenido |
|---------|-----------|
| `V1__init` | Usuarios, incidencias, comentarios e historial, con restricciones e índices |
| `V2__email_verification` | `users.email_verified` y la tabla de tokens de verificación |
| `V3__backfill_incident_history` | Una entrada "creada" para las incidencias que existían antes del historial |
| `V4__comment_internal_and_edited` | `comments.internal` y `comments.edited_at` |
| `V5__stats_indexes` | Índices sobre `created_at` y `resolved_at` |

## 4. Objetivos de aprendizaje por etapas

Para cada etapa: qué se practica, y una pregunta para comprobar que puedes explicarlo sin mirar.

### Etapa 0 — Repositorio, flujo de trabajo y bases de seguridad

**Objetivos**

- Trabajar con ramas, pull requests y squash merge, y escribir Conventional Commits.
- Configurar el repositorio: `.gitignore`, `.editorconfig`, `.gitattributes`, licencia y plantillas.
- Montar la integración continua con GitHub Actions y proteger `main` con comprobaciones obligatorias.
- Reducir el riesgo de la cadena de suministro: pnpm con cuarentena de versiones y scripts de instalación bloqueados, Dependabot con espera, permisos mínimos en los workflows.
- Mantener un proyecto personal aislado de un entorno de trabajo.

**Autocomprobación:** ¿por qué el squash merge hace que `git branch -d` se queje, y por qué es seguro?

### Etapa 1 — Modelado relacional y persistencia

**Objetivos**

- Diseñar tablas, claves, restricciones e índices.
- Evolucionar un esquema con migraciones versionadas de Flyway, y no editar nunca una ya aplicada.
- Mapear tablas a entidades JPA con relaciones perezosas, y entender por qué `ddl-auto=validate` acompaña a Flyway.

**Autocomprobación:** ¿qué pasa si modificas `V1__init.sql` después de haberlo aplicado?

### Etapa 2 — Autenticación y autorización

**Objetivos**

- Cifrar contraseñas con BCrypt, y emitir y validar JWT con Spring Security.
- Autorizar por rol, leyendo los roles de la base de datos en lugar del token.
- Construir un registro abierto con verificación de correo: tokens aleatorios de un solo uso guardados como hash, caducidad, espera entre reenvíos y respuestas que no revelan qué correos existen.
- En el frontend: un almacén de autenticación con Pinia, guardas de ruta, un cliente HTTP que reacciona al `401` y evitar redirecciones abiertas.

**Autocomprobación:** ¿por qué el acceso responde igual ante un correo desconocido y ante una contraseña incorrecta?

### Etapa 3 — API REST y máquina de estados

**Objetivos**

- Diseñar endpoints, DTOs y validación, y gestionar los errores de forma coherente con `ProblemDetail`.
- Modelar un flujo de trabajo como una máquina de estados explícita, con las reglas en un único sitio comprobable.
- Aplicar la visibilidad por rol, respondiendo `404` en lugar de `403` para no revelar que algo existe.
- Construir filtros dinámicos con JPA Specifications, escapar el texto de búsqueda y limitar los campos de orden a una lista cerrada.

**Autocomprobación:** ¿por qué el campo de orden se restringe a una lista cerrada?

### Etapa 4 — Eventos de dominio y rastros de auditoría

**Objetivos**

- Desacoplar módulos con eventos de Spring, eligiendo entre un listener normal y uno que actúa tras confirmar la transacción.
- Registrar un rastro de auditoría de forma atómica con el cambio que describe.
- Combinar dos fuentes de datos en una única línea de tiempo cronológica, y gestionar los fallos parciales en la interfaz.

**Autocomprobación:** ¿por qué el historial se escribe dentro de la transacción mientras que el correo de verificación se envía después?

### Etapa 5 — Agregación y visualización de datos

**Objetivos**

- Agregar en la base de datos con JPQL, consultas nativas y proyecciones, y gestionar las zonas horarias de forma deliberada.
- Dibujar gráficos sin librería y hacerlos accesibles: sin depender solo del color, con una tabla de datos y lectura con el teclado.

**Autocomprobación:** ¿por qué es mejor contar en SQL que cargar todas las incidencias en Java?

### Etapa 6 — Calidad: tests y documentación

**Objetivos**

- Probar contra una base de datos real con Testcontainers, compartiendo un contenedor en toda la ejecución.
- Documentar la API con OpenAPI y escribir tests de extremo a extremo de los flujos principales que también se ejecutan en el CI.
- Escribir guías de contribución y mantener sincronizada la documentación en dos idiomas.

**Autocomprobación:** ¿por qué un PostgreSQL real es mejor que una base de datos en memoria para estos tests?

### Etapa 7 — Diseño de la interfaz y accesibilidad

**Objetivos**

- Construir un sistema de diseño con Tailwind: tokens de color, temas claro y oscuro, componentes reutilizables y nada de CSS muerto.
- Hacer la interfaz accesible: contraste, foco visible, enlace para saltar al contenido, foco movido al título tras una navegación, nombres accesibles y comprobaciones automáticas con axe.
- Gestionar todos los estados de una pantalla: carga, vacío, error y reintento.

**Autocomprobación:** ¿por qué el foco se mueve al título cuando cambia la página en una aplicación de una sola página?

### Etapa 8 — Endurecimiento y la demo

**Objetivos**

- Limitar las peticiones a los endpoints de los que se puede abusar, y entender los compromisos: un bloqueo por cuenta permite molestar a un usuario, y los contadores en memoria no escalan a varias instancias.
- Diseñar una demo pública: datos de ejemplo, acceso en un clic sin contraseñas compartidas, un reinicio diario y sin registro.
- Proteger las operaciones que borran datos: la demo se niega a ejecutarse sobre una base de datos que tenga otra cosa.

**Autocomprobación:** ¿qué podría pasar si el reinicio de la demo se ejecutara contra la base de datos de desarrollo?

### Etapa 9 — Despliegue

**Objetivos**

- Empaquetar la aplicación con Docker y elegir dónde alojarla.
- Gestionar los secretos fuera del repositorio, servirla por HTTPS detrás de un proxy inverso y configurar las cabeceras de reenvío de forma segura.

**Autocomprobación:** ¿qué ajustes deben ser distintos entre desarrollo y producción, y de dónde sale cada uno?

## 5. Lo que se ha hecho hasta ahora

### Fase 0 — Cimientos del repositorio ✅

- Configuración del repositorio, licencia MIT, proyectos de Spring Boot y de Vue con pnpm y sus ajustes de seguridad, Docker Compose, CI con comprobaciones obligatorias en `main`, plantillas de issues y de pull requests, y Dependabot.
- Un entorno de desarrollo dedicado, separado del de trabajo.

### Fase 1 — Base de datos y dominio ✅

- Migración `V1`, enumeraciones, entidades JPA y repositorios, y una comprobación de salud que validó toda la cadena desde el navegador hasta la base de datos.

### Fase 2 — Autenticación ✅

- Acceso con BCrypt y JWT, seguridad por roles, registro abierto con verificación de correo y Mailpit para desarrollo.
- La API de usuarios y el frontend: acceso, registro y verificación, almacén de autenticación, guardas de ruta y gestión de la caducidad de la sesión.

### Fase 3 — Gestión de incidencias ✅

- La API de incidencias con filtros, reglas del flujo de estados, asignación y visibilidad por rol, y sus pantallas: lista, detalle y formulario.

### Fase 4 — Historial y comentarios ✅

- Historial de cambios mediante eventos, comentarios con notas internas y la línea de tiempo en el detalle de la incidencia.

### Fase 5 — Estadísticas ✅

- La API de estadísticas y el panel, con un gráfico que se puede leer con el teclado, y resistencia cuando el servidor no está disponible.

### Fase 6 — Calidad ✅

- Tests de integración sobre un PostgreSQL desechable con Testcontainers, documentación OpenAPI con Swagger UI y tests de extremo a extremo con Playwright, incluidas comprobaciones de accesibilidad.

### Rediseño de la interfaz ✅

- Tailwind, un sistema de diseño con tema claro y oscuro, componentes base, páginas rediseñadas, un enlace para saltar al contenido, gestión del foco y títulos de página, una página "Page not found" y la eliminación del CSS heredado.

### Endurecimiento y demo ✅

- Límite de peticiones con métricas, la página de administración de usuarios y el modo demostración en su propia base de datos con datos de ejemplo, acceso en un clic y reinicio diario.

### Documentación ✅

- README, guía de contribución y esta visión general, capturas generadas desde la demo y traducciones al español de los tres documentos con una comprobación que las mantiene sincronizadas.

### Problemas resueltos por el camino

| Problema | Lección |
|----------|---------|
| Una cuenta empresarial gestionada no podía crear pull requests | Una cuenta gestionada está ligada a su empresa; usa la cuenta personal para los proyectos personales |
| Maven no podía descargar dependencias (errores TLS) | Distingue los problemas de red de los del build; una red corporativa puede interferir |
| `Failed to resolve component` sin error de compilación | Un import que falta en una plantilla no es un error de compilación; los tests que montan la vista real lo detectan |
| Errores de CORS en desarrollo | El proxy de Vite mantiene un único origen; un `VITE_API_URL` antiguo lo saltaba |
| Se cerraba la sesión al parar el backend | Solo un token rechazado debe cerrar una sesión, no cualquier error de red |
| Los tests de extremo a extremo chocaban con el límite del registro | Una protección que funciona hay que desactivarla donde los tests actúan legítimamente como un atacante |
| axe señaló un botón de Vue DevTools | Las herramientas de desarrollo no deben formar parte de las páginas que inspeccionan los tests |
| La demo no se sembraba sobre la base de datos de desarrollo | Una tarea que borra datos necesita su propia base de datos y una protección que se niegue a tocar otra cosa |
| `router-link-active` no se aplicaba a rutas hermanas | Las librerías deciden por la jerarquía de rutas: define en tu propio código qué significa "dentro de una sección" |

## 6. Lo que queda por hacer

### Despliegue

- [ ] Elegir el alojamiento: un VPS propio o una plataforma gestionada.
- [ ] Dockerfiles del backend y del frontend, y un Compose de producción con un volumen persistente para la base de datos.
- [ ] Configuración de producción: secretos fuera del repositorio, un proxy inverso con HTTPS y las cabeceras de reenvío configuradas de forma segura. Un servidor SMTP real solo hace falta si el registro está abierto.
- [ ] Exponer las métricas del límite de peticiones solo a los administradores.
- [ ] Publicar la demo en vivo y enlazarla desde el README.

### Mejoras opcionales

- [ ] Una versión en español de la interfaz de la aplicación, con un selector de idioma.
- [ ] Limpiar los tokens de verificación caducados con una tarea programada.
- [ ] Fijar las GitHub Actions por hash de commit, y decidir si mover el token a una cookie `HttpOnly` (que además exige protección CSRF).
- [ ] Un `PATCH` de actualización parcial para las incidencias, para que `PUT` siga siendo un reemplazo completo.
- [ ] Un buscador en la administración de usuarios, para cuando haya muchos.

### Backlog

- Adjuntos en las incidencias.
- Notificaciones por correo o webhook.
- Etiquetas y categorías personalizables.
- SLA y alertas de vencimiento.
- Menciones `@usuario` en los comentarios.
- Exportación a CSV.

### Decisiones pendientes

- Si adoptar una librería de gráficos cuando se necesiten gráficos más ricos.
- Si guardar en caché las estadísticas cuando crezcan los datos.
