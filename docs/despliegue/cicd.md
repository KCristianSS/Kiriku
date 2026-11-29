# Volumen IV: Guía de Despliegue y CI/CD — Kirikú Voluntariado

Documentación operativa para preparar el entorno, configurar el servidor de aplicaciones y base de datos, ejecutar migraciones SQL y operar el pipeline YAML de Integración y Despliegue Continuo (CI/CD) del sistema **Kirikú**.

---

## 1. Requisitos de Entorno

### 1.1 Software y versiones soportadas
| Componente | Versión mínima / recomendada | Uso en el sistema |
| :--- | :--- | :--- |
| **Node.js** | `22.x` LTS (imagen `node:22-alpine`) | Ejecución del servidor Express (`server.ts`), compilación Vite y runner `node --test` |
| **npm** | `10.x` | Gestión de dependencias (`package-lock.json`) |
| **PostgreSQL** | `16` (`postgres:16-alpine`) o Supabase | Base de datos relacional principal (`pg` Pool) |
| **Redis** *(opcional)* | `7` (`redis:7-alpine`) | Caché distribuido de catálogos, filtros y métricas (con fallback automático en memoria) |
| **Docker & Compose** | Docker Engine `24+` / Compose v2 | Orquestación reproducible multi-contenedor (`kiriku-app`, `postgres`, `redis`) |
| **Sistema Operativo** | Linux (producción/CI) · Windows 10/11 o macOS | Contenedores Linux con zona horaria configurada `TZ=America/La_Paz` |

### 1.2 Variables de entorno (`.env.example`)
Ninguna credencial real debe almacenarse en el repositorio. Copie `.env.example` hacia `.env` en el servidor o máquina local:

| Variable | Obligatoria | Descripción |
| :--- | :---: | :--- |
| `PORT` | No (`3000`) | Puerto HTTP único donde Express expone la SPA compilada (`dist/`) y `/api/*` |
| `NODE_ENV` | Sí en prod | `production` para servir `dist/` estático; `development` para Vite middleware |
| `TZ` | Recomendada | `America/La_Paz` (UTC-4) para cálculos exactos de mayoría de edad (+18) y fechas |
| `DATABASE_URL` | **Sí** | Cadena de conexión PostgreSQL (`postgresql://usuario:clave@host:5432/kiriku`) |
| `DATABASE_SSL` | No | `false` para PostgreSQL local/Docker; `true` o automático para hosts remotos/Supabase |
| `POSTGRES_DB` / `USER` / `PASSWORD` | En Docker | Credenciales del servicio `postgres` en `docker-compose.yml` |
| `REDIS_URL` | No | Ej. `redis://redis:6379`; si se omite, `CacheService` opera en memoria |
| `JWT_SECRET` | **Sí en prod** | Secreto persistente HMAC-SHA256 (`>= 32` bytes, ej. `openssl rand -hex 32`) para firmar y verificar JWT tras reinicios |
| `REQUIRE_PERSISTENT_JWT` | Recomendada | Si es `true`, el servidor exige `JWT_SECRET` configurado al arrancar |
| `ALLOW_DEV_TOKENS` | Solo dev/test | En `NODE_ENV=production` los tokens `dev-admin-token` y `admin-test-token` quedan siempre deshabilitados |
| `SEED_ADMIN_PASSWORD` | Al ejecutar seed | Contraseña inicial para `src/server/seed-users.ts` (se almacena cifrada con **BCrypt**) |
| `SUPABASE_URL` / `SUPABASE_ANON_KEY` | En Supabase | Integración con Supabase Auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor | Alta/invitación administrativa de usuarios (nunca usar prefijo `VITE_`) |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | En cliente | Variables públicas inyectadas en el bundle frontend durante `npm run build` |

---

## 2. Configuración del Servidor y Base de Datos

> **Nota de correspondencia tecnológica:** La plantilla general de documentación menciona *IIS / SQL Server*; en **Kirikú** la arquitectura implementada corresponde a **Node.js + Express (servidor web y API en un único proceso) + Vue 3 SPA** con **PostgreSQL 16 / Supabase** (y soporte opcional de proxy inverso HTTPS con Nginx, Render o IIS ARR apuntando al puerto `3000`).

### 2.1 Servidor de Aplicaciones (Node.js / Express + Docker)
El punto de entrada único es `server.ts`, que:
1. Registra Swagger UI (`/api-docs`) y el esquema OpenAPI (`/api/openapi.json`).
2. Monta el enrutador REST bajo `/api` (`src/server/api.ts`).
3. En desarrollo integra Vite en modo middleware; en producción sirve los archivos estáticos compilados en `dist/` con fallback SPA (`index.html`).

Empaquetado en `Dockerfile`:
- Base ligera `node:22-alpine` con `tzdata` configurado en `America/La_Paz`.
- Instalación de dependencias (`npm install`), compilación de producción (`npm run build`) y arranque (`npm run start`, que ejecuta `tsx server.ts`).
- `HEALTHCHECK` integrado cada 30s consultando `http://127.0.0.1:3000/api/health`.

Si se despliega detrás de **IIS (Application Request Routing)** o **Nginx**, configure el *Reverse Proxy* hacia `http://127.0.0.1:3000` preservando las cabeceras `Authorization`, `Host` y `X-Forwarded-For`, y habilite TLS/HTTPS en el proxy de entrada.

### 2.2 Base de Datos PostgreSQL y Política SSL (`src/server/supabase.ts`)
El pool de conexiones `pg` (`dbPool`) aplica la función `shouldUseSsl(connectionString, DATABASE_SSL)`:
- **Local / Docker (`postgres`, `localhost`, `127.0.0.1`, `::1`, `db` o `?sslmode=disable`)**: desactiva SSL automáticamente.
- **Producción remota (Supabase / nube)**: habilita SSL con `{ rejectUnauthorized: false }` salvo anulación explícita por `DATABASE_SSL=false`.

### 2.3 Orquestación Docker (`docker-compose.yml`)
El archivo `docker-compose.yml` define tres servicios conectados en la red interna `kiriku-net`:
1. **`postgres` (`postgres:16-alpine`)**: puerto `5432`, volumen persistente `postgres_data`, healthcheck `pg_isready`, e inicialización automática montando `00-base-schema.sql`, todas las migraciones de `supabase/migrations/` y `99-seed.sql`.
2. **`redis` (`redis:7-alpine`)**: puerto `6379`, healthcheck `redis-cli ping`.
3. **`kiriku-app`**: depende de `postgres` y `redis` en estado `service_healthy`, expone el puerto `3000` y recibe variables de entorno sin secretos quemados en el código.

Comandos de despliegue local/servidor con Docker:
```bash
docker compose config
docker compose up --build -d
docker compose ps
# Primera cuenta administrativa: desde /login (asistente inicial) o con SEED_ADMIN_PASSWORD definido en .env:
docker compose exec kiriku-app npx tsx src/server/seed-users.ts
```

---

## 3. Scripts de Migración y Orden de Ejecución

Las migraciones SQL están diseñadas para ejecutarse de forma idempotente (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`, `ON CONFLICT DO NOTHING`) en el siguiente **orden estricto**:

| Orden | Archivo | Propósito principal |
| :---: | :--- | :--- |
| **0** | `docker/postgres/init/00-base-schema.sql` | Esquema `auth` (`auth.users`) y tablas núcleo: `usuarios`, `organizaciones`, `proyectos`, `postulantes`, `postulaciones`, `evaluaciones_etapas`, `donaciones`, `imagenes`. |
| **1** | `supabase/migrations/202610190001_roles_permissions.sql` | Tablas RBAC (`roles`, `permissions`, `role_permissions`, `user_roles`), permisos base, roles `administrador`, `evaluador`, `gestor_proyectos` y políticas RLS. |
| **2** | `supabase/migrations/202611210001_competencias_evaluacion.sql` | Columna `detalle_criterios` (`JSONB`) en `evaluaciones_etapas` para rúbrica de competencias (KIR-27). |
| **3** | `supabase/migrations/202611210002_evaluacion_personal.sql` | Columna `detalle_criterios_personales` (`JSONB`) en `evaluaciones_etapas` para entrevista personal (KIR-26). |
| **4** | `supabase/migrations/202611220001_donaciones_trazabilidad.sql` | Tablas `donantes`, `receptores`, `entregas_donaciones`, códigos `KIR-DON-*` e índices de trazabilidad (KIR-32 / KIR-38). |
| **5** | `supabase/migrations/202611240001_donaciones_ofrecidas.sql` | Campos de ofrecimiento externo (`modalidad_entrega`, `categoria_especie`, `direccion_recojo`, etc.) en `donaciones` (KIR-30). |
| **6** | `supabase/migrations/202611240002_donation_needs_and_recipients.sql` | Tablas `receptores_donacion` y `necesidades_donacion` con restricciones `CHECK` por tipo y RLS (KIR-31). |
| **7** | `supabase/migrations/202611250001_audit_logs_and_export_rbac.sql` | Tabla `public.system_logs`, permisos `reports.export` y `audit.read`, y rol `auditor`. |
| **8** | `supabase/migrations/202611280001_security_password_hashes.sql` | Habilita `pgcrypto` y convierte contraseñas heredadas de `public.usuarios` a hash **BCrypt** (`$2a$10$...`). |
| **9** | `docker/postgres/init/99-seed.sql` | Datos semilla mínimos (organización base, proyecto aprobado/publicado y rol `socio_territorial`). |
| **10** | `npx tsx src/server/seed-users.ts` *(opcional)* | Siembra cuentas iniciales con `SEED_ADMIN_PASSWORD` hasheada con **BCrypt** (`administrador`, `evaluador`, `gestor_proyectos`). |

### Ejecución manual contra un PostgreSQL/Supabase existente
```bash
# Desde bash (Linux/macOS/WSL) con DATABASE_URL configurada:
psql "$DATABASE_URL" -f docker/postgres/init/00-base-schema.sql
for f in supabase/migrations/*.sql; do psql "$DATABASE_URL" -f "$f"; done
psql "$DATABASE_URL" -f docker/postgres/init/99-seed.sql
```
*(En Supabase Cloud, si las tablas base y `auth.users` ya existen, ejecute únicamente los scripts `1` al `7` desde **Supabase → SQL Editor** en orden cronológico).*

---

## 4. Pipeline YAML de CI/CD (`.github/workflows/ci.yml`)

El repositorio cuenta con el flujo automatizado **CI - Kirikú Voluntariado** ubicado en `.github/workflows/ci.yml`. Se dispara automáticamente ante cada `push` a `main`, `Kevin` o `feature/michelle`, en cada `pull_request` hacia `main` y de forma manual (`workflow_dispatch`).

### 4.1 Etapas del Pipeline
1. **Job `quality-and-tests`** (con contenedores de servicio `postgres:16-alpine` y `redis:7-alpine` y healthchecks activos):
   - Instalación limpia de dependencias (`npm ci --include=dev`).
   - Análisis estático de tipos TypeScript (`npm run lint`).
   - Compilación de producción Vite (`npm run build`).
   - Ejecución de las pruebas unitarias (`npm run test:unit`), incluyendo validación BCrypt, `JWT_SECRET` y bloqueo de tokens dev en producción.
   - Inicialización automática de esquema base, las migraciones SQL y seed en el PostgreSQL del pipeline.
   - Ejecución de las pruebas de integración HTTP + PostgreSQL + Historias de Usuario (`npm run test:integration`).
2. **Job `docker-validation`**:
   - Validación sintáctica y de variables de `docker-compose.yml` (`docker compose config -q`).
   - Construcción completa de la imagen de producción desde `Dockerfile` (`docker build -t kiriku-voluntariado:ci .`).

### 4.2 Definición YAML del Pipeline
```yaml
name: CI - Kirikú Voluntariado

on:
  push:
    branches: [main, Kevin, feature/michelle]
  pull_request:
    branches: [main]
  workflow_dispatch:

jobs:
  quality-and-tests:
    name: Lint, Build, Pruebas Unitarias e Integración PostgreSQL
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB: kiriku
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: kiriku_ci_password
        ports: ["5432:5432"]
        options: >-
          --health-cmd="pg_isready -U postgres -d kiriku"
          --health-interval=5s --health-timeout=5s --health-retries=10
      redis:
        image: redis:7-alpine
        ports: ["6379:6379"]
        options: >-
          --health-cmd="redis-cli ping"
          --health-interval=5s --health-timeout=3s --health-retries=5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: npm
      - run: npm ci --include=dev
      - run: npm run lint
      - run: npm run build
      - run: npm run test:unit
      - name: Inicializar esquema y migraciones en PostgreSQL CI
        env:
          DATABASE_URL: postgresql://postgres:kiriku_ci_password@127.0.0.1:5432/kiriku?sslmode=disable
          DATABASE_SSL: "false"
        run: |
          node -e '
            const fs = require("fs"); const path = require("path"); const { Client } = require("pg");
            (async () => {
              const client = new Client({ connectionString: process.env.DATABASE_URL });
              await client.connect();
              const dir = path.join(process.cwd(), "supabase", "migrations");
              const migrations = fs.readdirSync(dir).filter(f => f.endsWith(".sql")).sort().map(f => path.join(dir, f));
              for (const file of [
                path.join(process.cwd(), "docker/postgres/init/00-base-schema.sql"),
                ...migrations,
                path.join(process.cwd(), "docker/postgres/init/99-seed.sql"),
              ]) {
                await client.query(fs.readFileSync(file, "utf8"));
              }
              await client.end();
            })();
          '
      - name: Ejecutar pruebas de integración (HTTP + PostgreSQL + Historias)
        env:
          DATABASE_URL: postgresql://postgres:kiriku_ci_password@127.0.0.1:5432/kiriku?sslmode=disable
          DATABASE_SSL: "false"
          REDIS_URL: redis://127.0.0.1:6379
          JWT_SECRET: kiriku-ci-persistent-jwt-secret-key-for-integration-tests-32b
          TZ: America/La_Paz
        run: npm run test:integration

  docker-validation:
    name: Validar docker-compose.yml y Dockerfile
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: docker compose config -q
      - run: docker build -t kiriku-voluntariado:ci .
```

---

## 5. Verificación Post-Despliegue y Rollback

1. **Salud del backend y conexión a PostgreSQL:**
   ```bash
   curl -fsS http://localhost:3000/api/health
   # Respuesta esperada: {"status":"ok","database":"connected","timestamp":"..."}
   ```
2. **Disponibilidad de documentación OpenAPI:** verificar `http://localhost:3000/api-docs` y `http://localhost:3000/api/openapi.json`.
3. **Suite completa dentro del contenedor en producción:**
   ```bash
   docker compose exec kiriku-app npm test
   ```
4. **Rollback rápido:** en caso de fallo tras un despliegue en Docker, revertir al commit estable previo en `main` (`git checkout <sha-anterior>`) y reconstruir con `docker compose up --build -d`, conservando intacto el volumen `postgres_data`.
