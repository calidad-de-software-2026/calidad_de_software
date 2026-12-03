// Comprueba que PostgreSQL responde DE VERDAD (SELECT 1 con las credenciales del .env),
// no solo que el puerto esté abierto: Docker acepta la conexión aunque Postgres no esté listo.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiDir = join(root, 'services/api');

export function readApiEnv() {
  const file = join(apiDir, '.env');
  if (!existsSync(file)) return null;
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );
}

/** Traduce el error de conexión a una causa y una solución concretas */
export function explain(err, env) {
  const where = `${env.DB_HOST || 'localhost'}:${env.DB_PORT || 5432}`;
  switch (err.code) {
    case 'ECONNREFUSED':
      return { cause: `No hay nada escuchando en ${where}: PostgreSQL está apagado.`,
               fix: 'Ejecuta "npm run db:up" (Docker Desktop debe estar abierto) o abre Postgres.app.' };
    case 'ECONNRESET':
    case 'EPIPE':
      return { cause: `Algo acepta la conexión en ${where} pero la corta: Docker está arrancando o quedó colgado (pasa tras cortes de red o suspensión).`,
               fix: 'Espera 20 s y reintenta. Si sigue: reinicia Docker Desktop (icono de la ballena → Restart) y luego "npm run db:up".' };
    case 'ETIMEDOUT':
      return { cause: `${where} no responde (timeout).`, fix: 'Reinicia Docker Desktop y ejecuta "npm run db:up".' };
    case '28P01':
    case '28000':
      return { cause: `PostgreSQL rechazó el usuario/contraseña "${env.DB_USER}". Puede que haya OTRO Postgres usando el puerto 5432 (p. ej. Postgres.app y Docker a la vez).`,
               fix: 'Usa solo uno: cierra Postgres.app o detén Docker. Si es el de Docker: "npm run db:reset".' };
    case '3D000':
      return { cause: `La base de datos "${env.DB_NAME}" no existe en ese Postgres.`,
               fix: 'Con Docker: "npm run db:reset". Con Postgres.app: créala (ver README).' };
    default:
      return { cause: err.message || String(err), fix: 'Ejecuta "npm run doctor" para más detalles.' };
  }
}

/** Intenta un SELECT 1. Devuelve null si va bien, o el error. */
export async function pingDb(env) {
  const require = createRequire(join(apiDir, 'package.json'));
  const { Client } = require('pg');
  const client = new Client({
    host: env.DB_HOST || 'localhost',
    port: Number(env.DB_PORT || 5432),
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    connectionTimeoutMillis: 4000,
  });
  client.on('error', () => {});
  try {
    await client.connect();
    await client.query('SELECT 1');
    return null;
  } catch (err) {
    return err;
  } finally {
    client.end().catch(() => {});
  }
}

/** Reintenta hasta `seconds`. Devuelve null si conecta, o el último error. */
export async function waitForDb(env, seconds = 45, onRetry = () => {}) {
  const deadline = Date.now() + seconds * 1000;
  let err;
  for (let attempt = 1; Date.now() < deadline; attempt++) {
    err = await pingDb(env);
    if (!err) return null;
    // Errores de credenciales o BD inexistente no se arreglan esperando
    if (['28P01', '28000', '3D000'].includes(err.code)) return err;
    onRetry(attempt, err);
    await new Promise((r) => setTimeout(r, 2000));
  }
  return err;
}
