# GodEye · Web

Dashboard React + Vite. Ver el README de la raíz para arrancar todo con `npm run dev`.

```text
src/
  app/App.jsx          rutas y protección de rutas
  services/api.js      única puerta a la API (axios + mensajes de error en español)
  services/session.js  token y usuario en localStorage
  hooks/useApi.js      carga de datos { data, error, loading, reload }
  features/            auth · dashboard · reports · history (mapa Leaflet) · profile
```

En desarrollo las llamadas van a `/api/...` y Vite las redirige a `http://127.0.0.1:3000`.
En `npm run build` se usa `VITE_API_URL` (`.env`).
El mapa usa OpenStreetMap: no necesita API key.
