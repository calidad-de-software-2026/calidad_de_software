# Auditoría del despliegue local (sin VPS): GodEye

Fecha: 30/11/2026

## Arquitectura

```
Web (Vite :5173) ──/api──▶ Gateway HTTP (:3000) ──NATS (:4222)──▶ auth-ms ──▶ PostgreSQL (:5432)
App Android ─────────────▶                                     └─▶ backend-ms ─┘
```
auth y backend **no exponen puerto HTTP**: solo escuchan en NATS. Sin NATS y sin Postgres no funciona nada.

## Qué fallaba

### Bloqueantes (impedían arrancar)
| # | Problema | Síntoma | Estado |
|---|----------|---------|--------|
| 1 | No había `.env` en ningún servicio; joi exige `PORT`, `NATS_SERVERS`, `POSTGRES_*`, `JWT_SECRET` | `Config validation error: "PORT" is required` al arrancar | ✅ Añadidos `.env` + `.env.example` |
| 2 | No había infraestructura local (NATS + Postgres); antes vivía en el VPS | auth/backend: `ECONNREFUSED 127.0.0.1:5432` en bucle. El gateway **arranca** igual (NATS conecta en diferido) y engaña: todo responde 500 | ✅ `docker-compose.yml` |
| 3 | Login web: `api.ts` leía `response.data.data.token`, pero el gateway devuelve `{ user, token }` | El login falla **siempre**, incluso con credenciales correctas: "Verifica tus credenciales" | ✅ Corregido |
| 4 | Los microservicios lanzaban `UnauthorizedException` (HTTP) dentro de NATS; Nest las serializa como "Internal server error" | Credenciales malas = **500**, no 401. Microservicio caído = 500 o timeout sin pista | ✅ Filtros RPC (auth/backend) + filtro RPC→HTTP en gateway (401/400/404/503 reales) |
| 5 | El interceptor 401 hacía `window.location.href='/login'` también en el propio login | Recarga de página y se pierde el mensaje de error | ✅ Excluido `/auth/login` |

### Docker / despliegue (cuando vuelvas al VPS o uses Docker local)
| # | Problema | Estado |
|---|----------|--------|
| 6 | Sin `.dockerignore`: `COPY . .` mete el `node_modules` de macOS en la imagen Linux (bcrypt nativo roto) y el `.env` | ✅ Añadidos |
| 7 | backend/dockerfile: `POSTGRESS_USER` (typo) y sin `POSTGRES_HOST`, así que la validación falla dentro del contenedor | ✅ Corregido |
| 8 | auth corría `start:dev` (watch) en producción; backend `nest start` sin build | ✅ `npm run build` + `node dist/main.js` |
| 9 | `node:21` está EOL | ✅ `node:22-alpine` |
| 10 | Secretos (`JWT_SECRET`, `POSTGRES_PASSWORD`) como `ARG`: quedan grabados en las capas de la imagen (`docker history`) | ⚠️ Pendiente: pasarlos como env en runtime (CapRover → App Configs) |

### Pendiente, no bloquea el arranque (decisión tuya)
| # | Problema | Recomendación |
|---|----------|---------------|
| 11 | **Seguridad:** `POST /auth/register-admin` es público: cualquiera se crea admin | Protegerlo con `AuthGuard + AdminGuard` o quitarlo y sembrar el primer admin por script |
| 12 | **Seguridad:** `PATCH /files/upload` sin `AuthGuard`: cualquiera sube ficheros | Añadir `@UseGuards(AuthGuard)` y límite de tamaño (`limits.fileSize`) |
| 13 | El frontend llama endpoints que **no existen** en el gateway: `/placas/*`, `/statistics`, `/user/*`, `/auth/verify`, `/auth/forgot-password`, `/auth/reset-password` | 404. Alinear con lo real: `/reports`, `/history`, `/admin/*`, `/auth/me` |
| 14 | `RegisterPage` y `HistoryPage` usan datos locales/mock, no llaman a la API | Conectar con `registerUser` / `/history/report/:id` |
| 15 | Android tiene `BASE_URL` fijo a `https://gateway.helmer-pardo.com/` | Local: emulador → `http://10.0.2.2:3000/`; móvil físico → `http://<IP-de-tu-Mac>:3000/` + `android:usesCleartextTraffic="true"` (solo debug). Ideal: `buildConfigField` por buildType |
| 16 | `synchronize: true` en auth y backend sobre la misma BD | Vale en local; en prod usar migraciones. Además backend define otra `UserEntity` (tabla `user_entity`, roles `ADMIN/CLIENTE`) distinta de la de auth (`users`, `admin/user`): duplicado confuso |
| 17 | `apps/web/.env` apunta a `gateway.helmer-pardo.com` | En `npm run dev` no afecta (usa el proxy de Vite). En `build`/`preview` sí: usa `VITE_API_URL=http://localhost:3000` |
| 18 | El repo git tiene un estado raro (renombrados en staging que no coinciden con disco) tras mover a monorepo | Revisar con `git status` y hacer commit limpio |

## Cómo levantarlo en local (macOS)

Requisitos: Node 20+ y Docker Desktop (o `brew install postgresql@16 nats-server`).

```bash
cd ~/Documents/GODEYE/placas

# 1. Infraestructura
npm run infra:up              # Postgres (godeye/godeye, BD godeye) + NATS
docker compose ps             # ambos "running/healthy"

# 2. Dependencias (una vez)
npm run install:services
npm run install:web

# 3. Servicios: una terminal para cada uno, en este orden
npm run dev:auth              # debe conectar a Postgres sin errores
npm run dev:backend
npm run dev:gateway           # "Gateway escuchando en http://localhost:3000"
npm run dev                   # web en http://localhost:5173
```

Sin Docker (Homebrew): `brew services start postgresql@16`, luego
`createuser -s godeye; psql postgres -c "ALTER USER godeye PASSWORD 'godeye'"; createdb -O godeye godeye`,
y `nats-server &`.

### Prueba rápida
```bash
curl -X POST localhost:3000/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"admin@test.com","password":"123456"}'
curl -X POST localhost:3000/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@test.com","password":"123456"}'      # → { user, token }
```
Diagnóstico por código: **503** = NATS o auth/backend caído · **401** = token/credenciales · **400** = validación (campos extra en el body están prohibidos por `forbidNonWhitelisted`).

## Archivos cambiados
- Nuevos: `docker-compose.yml`, `services/*/.env(.example)`, `services/*/.dockerignore`, `services/*/src/filters/*.ts`
- Editados: `services/*/src/main.ts` (registro de filtros), `services/*/dockerfile`, `package.json` (scripts `infra:*`, `install:services`), `apps/web/src/services/api.ts`, `apps/web/src/features/auth/LoginPage.jsx`
