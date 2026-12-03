#!/usr/bin/env node
// Arranca API y web a la vez en una sola terminal (Ctrl+C detiene ambas). Sin dependencias extra.
import { spawn } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { explain, readApiEnv, waitForDb } from './db-check.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');

const apps = [
  { name: 'api', color: 36, args: ['--prefix', 'services/api', 'run', 'start:dev'], ready: /API lista/ },
  { name: 'web', color: 35, args: ['--prefix', 'apps/web', 'run', 'dev'], ready: /Local:\s+http/ },
];
const ready = new Set();
let bannerShown = false;

/** IPs de la red local (Wi-Fi/Ethernet) para abrir la web desde el móvil */
function lanIps() {
  return Object.values(networkInterfaces()).flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
}

function banner() {
  if (bannerShown || ready.size < apps.length) return;
  bannerShown = true;
  const g = (s) => `\x1b[1;32m${s}\x1b[0m`;
  const ips = lanIps();
  const mobile = ips.length
    ? ips.map((ip) => `     📱 Desde el móvil:     http://${ip}:5173`).join('\n')
    : '     📱 Móvil: conecta el Mac a una red Wi-Fi';
  console.log(`
${g('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')}
  ✅ GodEye está corriendo

     👉 En este Mac:       http://localhost:5173
${mobile}
        (el móvil debe estar en la misma Wi-Fi)

     API:                  http://localhost:3000/health
  Deja esta terminal abierta. Ctrl+C para detener.
${g('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')}
`);
}

const env = readApiEnv();
if (!env) {
  console.error('\x1b[31m✘ Falta services/api/.env\x1b[0m → cp services/api/.env.example services/api/.env');
  process.exit(1);
}
process.stdout.write('⏳ Esperando a PostgreSQL');
const dbError = await waitForDb(env, 45, () => process.stdout.write('.'));
if (dbError) {
  const { cause, fix } = explain(dbError, env);
  console.error(`\n\n\x1b[31m✘ No se pudo conectar a PostgreSQL\x1b[0m\n  Causa:    ${cause}\n  Solución: ${fix}\n`);
  process.exit(1);
}
console.log(' \x1b[32mlisto ✔\x1b[0m\n');

const children = apps.map((app) => {
  const child = spawn(npm, app.args, { cwd: root, env: { ...process.env, FORCE_COLOR: '1' } });
  const prefix = `\x1b[${app.color}m[${app.name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (d) => {
      for (const line of d.toString().split('\n').filter((l) => l.trim())) {
        out.write(prefix + line + '\n');
        if (app.ready.test(stripAnsi(line))) {
          ready.add(app.name);
          banner();
        }
      }
    });
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (stopping) return; // parada normal con Ctrl+C
    console.log(`\n${prefix}\x1b[31mse detuvo (código ${code}).\x1b[0m Revisa el error de arriba. Deteniendo todo...`);
    stop(code ?? 1);
  });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach((c) => c.exitCode === null && c.kill('SIGTERM'));
  setTimeout(() => process.exit(code), 300);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
