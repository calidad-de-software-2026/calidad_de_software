# GodEye

Detección y reporte de placas de vehículos robados.

```text
apps/
  web/        Dashboard React + Vite            → http://localhost:5173
  mobile/     App Expo (iPhone/Android con Expo Go): escáner de placas  ← recomendada
  android/    App Android nativa (Kotlin + ML Kit), alternativa
services/
  api/        API REST NestJS (un solo servicio) → http://localhost:3000
scripts/      doctor (diagnóstico) y dev (arranca todo)
archive/      código retirado, solo referencia
```

```text
Web (5173) ──/api──┐
App Expo ──────────┼──▶ API NestJS (3000) ──▶ PostgreSQL (5432)
App Android ───────┘        └─ OCR de placas (Tesseract, local) en POST /scan
```

## Arrancar en local (macOS)

Requisitos: **Node 20 o 22** y **PostgreSQL** (con Docker Desktop o con Postgres.app).

```bash
cd ~/Documents/GODEYE/placas

npm run setup        # 1. instala dependencias de API y web (solo la primera vez)
npm run db:up        # 2. levanta PostgreSQL con Docker  (sin Docker: ver abajo)
npm run doctor       # 3. comprueba que no falta nada
npm run dev          # 4. arranca API + web en una sola terminal
```

Abre http://localhost:5173, crea una cuenta y entra. Salud de la API: http://localhost:3000/health

### Sin Docker: Postgres.app
1. Descarga https://postgresapp.com, ábrela y pulsa **Initialize**.
2. En una terminal, crea el usuario y la base que espera `services/api/.env`:
   ```bash
   /Applications/Postgres.app/Contents/Versions/latest/bin/psql -d postgres \
     -c "CREATE USER godeye WITH PASSWORD 'godeye';" -c "CREATE DATABASE godeye OWNER godeye;"
   ```
3. `npm run doctor` debería quedar en verde.

### Crear el primer administrador
El primer admin se puede crear sin token; los siguientes solo los puede crear otro admin.
```bash
curl -X POST localhost:3000/auth/register-admin -H 'Content-Type: application/json' \
  -d '{"email":"admin@godeye.com","password":"admin123"}'
```

### App móvil (Expo Go) — la forma más fácil
```bash
npm run setup:mobile   # una vez
npm run mobile         # en otra terminal, con "npm run dev" corriendo
```
Escanea el QR con Expo Go (mismo Wi-Fi). Guía completa: [`apps/mobile/README.md`](apps/mobile/README.md).

### App Android nativa contra la API local
- **Emulador:** no hay que tocar nada. El build *debug* usa `http://10.0.2.2:3000/` (tu Mac).
- **Móvil físico** (misma wifi): en `apps/android/local.properties` añade
  `api.baseUrl=http://<IP-de-tu-Mac>:3000/` (la IP sale en *Ajustes → Wi-Fi → Detalles*).
- El build *release* apunta a `https://gateway.helmer-pardo.com/`.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run setup` | Instala dependencias de la API (incluye el OCR) y de la web |
| `npm run setup:mobile` | Prepara la app Expo con versiones compatibles con tu Expo Go |
| `npm run mobile` | Arranca la app Expo (muestra el QR) |
| `npm run doctor` | Diagnóstico: Node, dependencias, `.env`, Postgres, puertos |
| `npm run dev` | API + web juntas (Ctrl+C para todo) |
| `npm run dev:api` / `dev:web` | Cada una por separado |
| `npm run db:up` / `db:down` / `db:reset` | Postgres en Docker (`reset` borra los datos) |
| `npm run ocr -- foto.jpg` | Prueba el OCR de placas con fotos (muestra qué lee y por qué) |
| `npm run test:api` | Tests end-to-end de la API (no necesitan Postgres) |

## API

Todas las rutas (salvo las públicas) requieren `Authorization: Bearer <token>`.
Los errores usan el código HTTP correcto: 400 validación · 401 sin sesión · 403 sin permiso · 404 no existe · 409 duplicado.

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| GET | `/health` | público | API y BD funcionando |
| POST | `/auth/register` · `/auth/login` | público | `{email, password}` → `{user, token}` |
| POST | `/auth/register-admin` | 1º admin público, luego admin | Crea un administrador |
| GET | `/auth/me` | usuario | Datos de la cuenta |
| GET | `/reports/check/:placa` | público | `{exists, data, message}` |
| POST | `/reports` | usuario | `{placa, type, color, timestamp?}` |
| GET | `/reports` | usuario | Mis reportes |
| GET/PUT/DELETE | `/reports/:id` | dueño o admin | |
| GET | `/reports/placa/:placa` | usuario | Reportes de una placa |
| POST | `/history` | usuario | Avistamiento `{reportId, photo, latitude, longitude, timestamp?}` |
| POST | `/files/upload-history` | usuario | Multipart: `file` + `reportId, latitude, longitude, timestamp?` |
| GET | `/history` | usuario | Avistamientos míos o de mis placas |
| GET | `/history/report/:reportId` | usuario | Avistamientos de un reporte |
| GET/PUT/DELETE | `/history/:id` | lectura: usuario · edición: autor o admin | |
| POST | `/scan` | usuario | Multipart `file` + `latitude?, longitude?, placa?`: OCR → ¿reportada? → avistamiento |
| GET | `/admin/reports` · `/admin/history` · `/admin/reports/stats` | admin | |
| GET | `/admin/reports/user/:userId` | admin | |
| GET | `/admin/stats/date-range?startDate&endDate` | admin | |

## Producción
`services/api/Dockerfile` construye la imagen (CapRover: `captain-definition`). Las variables
(`DB_*`, `JWT_SECRET`, `DB_SYNC=false`…) se configuran en el servidor, **nunca** dentro de la imagen.
