import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export default defineConfig({
  plugins: [react()],
  // La caché de Vite va fuera del proyecto: dentro de Documentos (iCloud/sincronización)
  // el renombrado deps_temp -> deps falla y la página se queda cargando para siempre.
  // La ruta incluye "node_modules" para que el plugin de React (Babel) la trate como
  // librerías ya compiladas y no vuelva a procesar React (aviso "deoptimised ... 500KB").
  cacheDir: join(tmpdir(), 'godeye-vite', 'node_modules', '.vite'),
  server: {
    // true = escucha en todas las interfaces: accesible desde el Mac y desde el móvil (misma Wi-Fi)
    host: true,
    port: 5173,
    strictPort: true, // si el puerto está ocupado, avisa en vez de cambiar de puerto en silencio
    // Todo pasa por el puerto 5173: el móvil solo necesita llegar a la web.
    // changeOrigin: false mantiene el Host original, así las URLs de las fotos
    // (http://<host>/uploads/...) funcionan igual en el Mac y en el móvil.
    proxy: {
      // /api/auth/login -> http://127.0.0.1:3000/auth/login
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
      '/uploads': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: false,
      },
    },
  },
})
