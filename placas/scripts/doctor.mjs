#!/usr/bin/env node
// Diagnóstico del entorno local: dice exactamente qué falta para arrancar GodEye.
// Uso: npm run doctor
import { existsSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { explain, pingDb } from './db-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let problems = 0;
const ok = (msg) => console.log(`  \x1b[32m✔\x1b[0m ${msg}`);
const bad = (msg, fix) => {
  problems++;
  console.log(`  \x1b[31m✘\x1b[0m ${msg}\n      → ${fix}`);
};

const readEnv = (file) =>
  Object.fromEntries(
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('='))
      .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
  );

const canConnect = (port, host = '127.0.0.1') =>
  new Promise((resolve) => {
    const socket = createConnection({ port, host, timeout: 1500 });
    socket.once('connect', () => (socket.destroy(), resolve(true)));
    socket.once('timeout', () => (socket.destroy(), resolve(false)));
    socket.once('error', () => resolve(false));
  });

console.log('\nGodEye · diagnóstico del entorno local\n');

// 1. Node
const major = Number(process.versions.node.split('.')[0]);
major >= 20 ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} es muy antiguo`, 'Instala Node 20 o 22 (https://nodejs.org)');

// 2. Dependencias
for (const app of ['services/api', 'apps/web']) {
  existsSync(join(root, app, 'node_modules'))
    ? ok(`Dependencias instaladas en ${app}`)
    : bad(`Faltan dependencias en ${app}`, 'npm run setup');
}

// 3. .env de la API
const envFile = join(root, 'services/api/.env');
let env = {};
if (existsSync(envFile)) {
  env = readEnv(envFile);
  const missing = ['DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'].filter((k) => !env[k]);
  missing.length ? bad(`services/api/.env incompleto: ${missing.join(', ')}`, 'Compáralo con services/api/.env.example')
                 : ok('services/api/.env presente');
} else {
  bad('No existe services/api/.env', 'cp services/api/.env.example services/api/.env');
}

// 4. PostgreSQL (consulta real con las credenciales del .env)
const dbHost = env.DB_HOST || 'localhost';
const dbPort = Number(env.DB_PORT || 5432);
if (!existsSync(join(root, 'services/api/node_modules/pg'))) {
  bad('No se puede probar PostgreSQL sin dependencias', 'npm run setup');
} else {
  const err = await pingDb(env);
  if (!err) ok(`PostgreSQL responde en ${dbHost}:${dbPort} (usuario ${env.DB_USER}, base ${env.DB_NAME})`);
  else { const { cause, fix } = explain(err, env); bad(cause, fix); }
}

// 5. Puertos
const apiPort = Number(env.PORT || 3000);
(await canConnect(apiPort))
  ? console.log(`  \x1b[33m!\x1b[0m Algo ya escucha en el puerto ${apiPort} (¿la API ya está corriendo? prueba http://localhost:${apiPort}/health)`)
  : ok(`Puerto ${apiPort} libre para la API`);

console.log(problems ? `\n${problems} problema(s). Corrígelos y vuelve a ejecutar "npm run doctor".\n`
                     : '\nTodo listo. Ejecuta "npm run dev" y abre http://localhost:5173\n');
process.exit(problems ? 1 : 0);
