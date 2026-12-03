# GodEye · App Android

Escáner de placas: la cámara lee matrículas con OCR (ML Kit), consulta si están
**reportadas como robadas** y, si lo están, envía la **foto + ubicación GPS** como
avistamiento. Esos avistamientos son la ruta que se ve en el mapa del dashboard web.

```text
Cámara (cada 5 s) ─▶ OCR ML Kit ─▶ ¿placa reportada?  GET /reports/check/:placa
                                     │
                     sí ─────────────┴──────────── no
                     ▼                              ▼
     🚨 alerta + vibración                guardada solo en el móvil
     POST /files/upload-history           (NO se denuncia)
     (foto + GPS → mapa del dashboard)
```

Las denuncias de robo se crean **a mano** desde la pestaña **Reportar** (o desde la web).

---

## 1. Requisitos

| Necesitas | Detalle |
|---|---|
| **Android Studio** | Ladybug (2024.2) o más reciente |
| **JDK 17** | El que trae Android Studio (`jbr-17`) |
| **La API corriendo** | En `placas/`: `npm run dev` (ver README de la raíz) |
| **Móvil Android 7.0+** o emulador | Para leer placas reales, mejor un móvil |

## 2. Abrir el proyecto

1. Android Studio → **File → Open…**
2. Elige la carpeta **`placas/apps/android`**. Tiene que ser `android`, no `placas`.
3. **Trust Project** y espera a que termine **Gradle Sync** (la primera vez tarda varios minutos y necesita internet).

Si Gradle pide un JDK: **Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK → jbr-17**.

## 3. Configurar `local.properties`

Este archivo **no se sube a git**: cada persona tiene el suyo. Está en `apps/android/local.properties`.

```properties
sdk.dir=/Users/<tu-usuario>/Library/Android/sdk     # lo pone Android Studio solo

# Dónde está la API (solo builds debug). Elige UNA:
# - Emulador: no pongas nada (usa http://10.0.2.2:3000/ = tu Mac)
# - Móvil real en la misma Wi-Fi:
api.baseUrl=http://192.168.X.X:3000/

# Clave de Google Maps (para la pantalla de mapa)
maps.apiKey=AIza...
```

- La IP de tu Mac sale con `ipconfig getifaddr en0`. Puede cambiar al reconectarte a la Wi-Fi.
- Después de editar el archivo: **File → Sync Project with Gradle Files** (🐘).
- El build **release** apunta siempre al servidor de producción (`https://gateway.helmer-pardo.com/`).

## 4. Ejecutar

**En un móvil real:**
1. Móvil: **Ajustes → Información del teléfono →** toca **7 veces "Número de compilación"**.
2. **Opciones de desarrollador → Depuración USB:** actívala.
3. Conecta el cable y acepta *"¿Permitir depuración USB?"*.
4. En Android Studio elige tu móvil arriba y pulsa ▶️ **Run 'app'**.

**En el emulador (sin móvil Android):**
1. **Tools → Device Manager → ➕ Create Virtual Device** → elige *Pixel 8* → imagen del sistema **API 34** (descárgala con la flecha ⬇) → **Finish**.
2. Usa **la webcam del Mac como cámara trasera**, para que ML Kit lea placas de verdad: en el Device Manager → ⋮ junto al dispositivo → **Edit** → **Show Advanced Settings** → **Camera → Back: `Webcam0`** → **Finish**.
3. ▶️ **Run 'app'** con ese emulador seleccionado.
4. Pon delante de la webcam una placa: escrita en un papel, o una de las fotos de ejemplo `services/api/test/fotos-ocr/` abierta en otra pantalla o en tu iPhone.

El emulador llega a la API de tu Mac por `http://10.0.2.2:3000/`, sin configurar nada.

**Primer uso:**
1. Acepta los permisos de **cámara, ubicación y notificaciones**.
2. Regístrate (o entra con tu cuenta de la web; son la misma).
3. Pestaña **Cámara**: apunta a una placa y espera la cuenta atrás de 5 s.

## 5. Probar el flujo completo (robo → avistamiento → mapa)

1. En la web (http://localhost:5173) → **Reportes**, reporta la placa que vas a enfocar, por ejemplo `ABC123`.
2. En el móvil, enfoca esa placa: debe salir **🚨 PLACA REPORTADA** y vibrar.
3. En la web → **Historial**: aparece el avistamiento. Al hacer clic se ve la ruta en el mapa.

`ABC-123`, `abc 123` y `ABC123` son la misma placa: la API las normaliza a `ABC123`.

## 6. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| "Error de conexión: failed to connect to /10.0.2.2" | Estás en un móvil real sin `api.baseUrl`. Configúralo (paso 3) |
| "failed to connect to /192.168…" | Mac y móvil en distinta Wi-Fi, IP cambiada o `npm run dev` parado. En el Mac, si macOS pregunta, **permite conexiones entrantes a node** |
| "CLEARTEXT communication not permitted" | Estás ejecutando un build **release** contra http. Usa el build **debug** (el normal de ▶️ Run) |
| El mapa sale gris | Falta `maps.apiKey` en `local.properties`, o la clave no tiene activado *Maps SDK for Android* |
| La cámara nunca detecta la placa | Buena luz, placa centrada y a ~1–2 m. Solo acepta formatos colombianos `ABC123` (carro) y `ABC12D` (moto); se cambian en `PlateDetector.plateFormats` |
| La cámara del emulador muestra una habitación virtual | Edita el dispositivo y pon **Camera → Back: Webcam0** (paso del emulador) |
| Gradle Sync falla | Copia el error del panel **Build** y revisa el JDK (paso 2) |
| Hay que volver a iniciar sesión cada vez | Es una limitación conocida: el token no se guarda al cerrar la app (ver auditoría) |

---

## 7. Auditoría (01/12/2026)

### Arreglado

| # | Gravedad | Hallazgo | Arreglo |
|---|---|---|---|
| 1 | 🔴 Lógica | La cámara automática **creaba un reporte de robo de cada placa que veía** si no estaba reportada. Cualquier coche escaneado quedaba "robado" y luego generaba alertas falsas | La cámara solo **consulta** y registra **avistamientos**. Las denuncias se hacen a mano (pestaña Reportar o web) |
| 2 | 🔴 Cierre | El panel de admin hacía `id.toLong()` sobre IDs UUID → `NumberFormatException` y **la app se cerraba** | Corregido |
| 3 | 🔴 Lógica | Placas con distinto formato (`ABC-123` web vs `ABC123` cámara) **nunca coincidían**, así que no había alerta | La API normaliza todas las placas a `ABC123` |
| 4 | 🔴 Conexión | URL de la API fija (servidor) y HTTP bloqueado: imposible usar la API local | `api.baseUrl` en `local.properties`; HTTP permitido solo en debug |
| 5 | 🔴 Contrato | El historial se enviaba con `file://…` como foto y sin `reportId`: la API lo rechazaba siempre | Se sube la foto real (multipart) asociada al reporte |
| 6 | 🟠 Seguridad | **Admin = quien tuviera el email `admin@gmail.com`** (escrito en el código), no el rol real | El rol viene de la API (`user.role`) |
| 7 | 🟠 Seguridad | Clave de Google Maps escrita en `AndroidManifest.xml` y subida a git | Movida a `local.properties`. **Recomendado: rotarla o restringirla** en Google Cloud, porque sigue en el historial de git |
| 8 | 🟠 Seguridad | El log HTTP escribía tokens y contraseñas también en release | Log completo solo en debug |
| 9 | 🟠 OCR | Se ignoraba la rotación EXIF (fotos verticales giradas → el OCR no leía) y se cargaba la foto completa cada 5 s (riesgo de quedarse sin memoria) | Rotación aplicada y foto reducida a ~1600 px |
| 10 | 🟡 Cámara | La captura automática nunca marcaba "en curso": si el OCR tardaba >5 s se solapaban capturas | Corregido |
| 11 | 🟡 | Los errores de validación de la API (lista de mensajes) se mostraban como "Error: 400" | Se muestra el mensaje real |
| 12 | 🟡 | Fechas de la API (UTC) leídas como hora local (desfase de 1 h) | Corregido |
| 13 | 🟡 | La clase `Application` no estaba registrada: la inicialización (logs) nunca se ejecutaba | Registrada en el manifiesto |
| 14 | 🟡 | Archivos vacíos y documentación obsoleta (hablaba del gateway/microservicios) | Movidos a `archive/android-old` |

### Pendiente (recomendaciones)

1. **Sesión no persistente:** el token vive solo en memoria y al cerrar la app hay que volver a entrar. Solución: guardarlo con `EncryptedSharedPreferences` o DataStore (la dependencia ya está incluida y no se usa).
2. **El mapa del móvil solo muestra capturas de ese móvil** (Room local). La ruta global de una placa está en la API (`GET /history/report/:id`), y el dashboard web ya la muestra. Conviene que `MapScreen` también la use.
3. **Código sin usar:** Hilt está configurado, pero ningún componente usa inyección (`di/`, `CaptureRepository`, `domain/usecase` solo los usan los tests), y `core/error/ErrorHandler.kt` no se usa. Elegir: usar Hilt de verdad o quitarlo.
4. **Doble consulta por captura:** `checkPlateInSystem` (alerta) y `addCapture` llaman las dos a `/reports/check`. Se puede unificar.
5. ~~El OCR aceptaba formatos muy flexibles y daba placas falsas~~ → **corregido (03/12):** `PlateDetector` solo acepta formatos reales (`ABC123`, `ABC12D`), corrige confusiones del OCR (0/O, 8/B…) y no une palabras de forma que invente placas. Misma lógica y mismos casos de prueba que la API.
6. **`fallbackToDestructiveMigration()`:** al cambiar el esquema de Room se **borran** los datos locales. Aceptable en desarrollo; en producción, migraciones.

### Verificación
- La API con la normalización nueva pasa sus 30 tests end-to-end.
- Los archivos Kotlin modificados están revisados a mano (estructura de llaves y paréntesis correcta).
- **La app no se ha compilado en este entorno** (no hay Android SDK). La primera compilación debe hacerse en Android Studio. Si aparece un error, el panel **Build** indica archivo y línea.
