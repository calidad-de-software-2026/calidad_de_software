# GodEye · App móvil (Expo)

App de escaneo de placas para **iPhone y Android**, hecha con Expo. Se prueba con **Expo Go**
en tu móvil: escaneas un QR y se abre. No hace falta Android Studio ni Xcode.

```text
📱 Móvil (Expo Go)                         💻 Mac
  Cámara ── foto + GPS ──▶  POST /scan ──▶  API (3000)
                                             ├─ OCR (tesseract.js) lee la placa
                                             ├─ ¿está reportada?
                                             └─ sí → guarda el avistamiento (foto + GPS)
  🚨 alerta + vibración ◀──── resultado ─────┘
```

El OCR se hace **en el servidor** con **Tesseract** (local y gratis, sin servicios de Google).
Funciona igual en iPhone y Android.

## Pantallas
- **Escáner:** cámara con recuadro guía. Puedes pulsar *Escanear* o activar *Auto* (una foto cada 4 s). Si no lee la placa, escríbela y pulsa *Consultar*.
- **Reportes:** reportar un vehículo robado y ver o borrar tus reportes (si eres admin, ves todos).
- **Historial:** avistamientos con foto. Al tocar uno se abre en Google Maps.
- La sesión **se guarda cifrada**: no hay que volver a entrar cada vez.

---

## Puesta en marcha (una sola vez)

1. **En el móvil:** instala **Expo Go** desde la App Store o Google Play.
2. **En el Mac**, desde la carpeta `placas`:
   ```bash
   npm run setup          # API (incluye el OCR) + web
   npm run setup:mobile   # app móvil: elige las versiones compatibles con tu Expo Go
   ```

## Arrancar (cada vez)

Necesitas **dos terminales** en la carpeta `placas`:

```bash
# Terminal 1: base de datos, API y web
npm run dev

# Terminal 2: app móvil
npm run mobile
```

La terminal 2 muestra un **código QR**:
- **iPhone:** ábrelo con la app **Cámara** y toca el aviso de Expo Go.
- **Android:** abre **Expo Go → Scan QR code**.

El móvil y el Mac tienen que estar en **la misma Wi-Fi**. Si macOS pregunta si `node` puede aceptar conexiones entrantes, pulsa **Permitir**.

**La primera vez que escanees,** la API descarga el modelo de OCR (~10 MB), así que tarda algo más. Después va rápido.

## Probar el flujo completo
1. En la app → **Reportes**, reporta una placa, por ejemplo `ABC123` (puedes escribirla en un papel).
2. **Escáner** → enfoca la placa dentro del recuadro amarillo → **Escanear**.
3. Debe salir en rojo **🚨 ABC123 está REPORTADA** y vibrar.
4. **Historial** (o el Historial de la web): aparece el avistamiento con la foto y la ubicación.

`ABC-123`, `abc 123` y `ABC123` son la misma placa.

## Probar el OCR

**En la app:** cada resultado muestra en pequeño qué leyó el OCR y con qué confianza
(por ejemplo `OCR leyó: "ABC 123" · 96% confianza`). Así ves por qué detectó, o no, una placa.

**Con fotos desde el Mac,** sin móvil ni base de datos:
```bash
npm run ocr -- services/api/test/fotos-ocr/      # fotos de ejemplo incluidas
npm run ocr -- ~/Desktop/mi-foto.jpg             # tus propias fotos
```
Para cada foto muestra el texto leído, la confianza y la placa detectada (o por qué la descartó).
La app lee **solo la franja central** de la foto (el recuadro amarillo): en tus fotos de prueba, la placa debe estar centrada.

### Ajustes (services/api/.env)
| Variable | Por defecto | Para qué |
|---|---|---|
| `PLATE_FORMATS` | `LLLNNN,LLLNNL` | Formatos aceptados (L=letra, N=número). Colombia: carro `ABC123`, moto `ABC12D`. España: `NNNNLLL` |
| `OCR_MIN_CONFIDENCE` | `60` | Confianza mínima. **Súbela** si aparecen placas falsas; **bájala** (p. ej. 45) si descarta placas buenas lejanas |

Después de cambiar el `.env`, reinicia `npm run dev`.

### Cómo evita placas inventadas
1. Solo lee la franja del recuadro: ignora carteles, otros coches y el fondo.
2. Solo acepta formatos reales de placa (antes aceptaba cualquier mezcla de letras y números).
3. Descarta lecturas con poca confianza: prefiere decir "no leí nada" antes que inventar.
4. Si une palabras sueltas ("ABC" + "123"), el corte tiene que caer entre letras y números.

Con las fotos de ejemplo: 6/6 placas legibles detectadas correctamente, la placa lejana descartada por baja confianza y **0 placas falsas** en las fotos con carteles.

## Consejos para que el OCR lea bien
- Placa **dentro del recuadro**, ocupando buena parte de él, a 1–2 m.
- Buena luz y sin reflejos. Sujeta el móvil quieto al disparar.
- Si no la lee, usa el campo **"Escribe la placa"**: también registra el avistamiento con la foto.

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| "Project is incompatible with this version of Expo Go" | Actualiza Expo Go en la tienda y vuelve a ejecutar `npm run setup:mobile` |
| El QR no abre la app o se queda cargando | Mac y móvil en la misma Wi-Fi. Las redes de universidad u hotel suelen aislar dispositivos: usa el **punto de acceso de tu móvil** y conecta el Mac a él |
| "No hay conexión con la API (http://…:3000)" | Comprueba que `npm run dev` sigue corriendo y permite conexiones entrantes a `node` en macOS (Ajustes → Red → Cortafuegos) |
| "Falta el OCR del servidor" | Ejecuta `npm run setup` y reinicia `npm run dev` |
| La API está en otra dirección | Crea `apps/mobile/.env` con `EXPO_PUBLIC_API_URL=http://IP:3000` y reinicia `npm run mobile` |
| Pide la cámara y no aparece | Ajustes del móvil → Expo Go → activa Cámara y Ubicación |

La dirección de la API que está usando la app aparece al pie de la pantalla de login.

## Estructura
```text
App.js                 sesión + pestañas
src/config.js          URL de la API (se detecta sola a partir de Expo)
src/api.js             llamadas a la API, con mensajes de error en español
src/session.js         sesión guardada con SecureStore
src/screens/           Auth · Scanner · Reports · History
src/components/ui.js   botones, campos, tarjetas
```

La app Android nativa (Kotlin, con OCR ML Kit en el propio móvil) sigue en `apps/android`.
