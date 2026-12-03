#!/usr/bin/env node
// Prepara apps/mobile (Expo) con versiones COMPATIBLES con la app Expo Go de la tienda:
// 1) genera una plantilla con create-expo-app (siempre usa el SDK de la Expo Go publicada)
// 2) copia sus versiones de expo/react/react-native a apps/mobile/package.json
// 3) instala las librerías extra con "expo install", que elige la versión correcta para ese SDK
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mobile = join(root, 'apps/mobile');
const run = (cmd, cwd) => {
  console.log(`\n\x1b[36m$ ${cmd}\x1b[0m`);
  execSync(cmd, { cwd, stdio: 'inherit' });
};

const pkgPath = join(mobile, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

if (!pkg.dependencies?.expo) {
  console.log('Obteniendo la versión de Expo compatible con Expo Go…');
  const tmp = mkdtempSync(join(tmpdir(), 'godeye-expo-'));
  run('npx --yes create-expo-app@latest plantilla --template blank --no-install', tmp);
  const tpl = JSON.parse(readFileSync(join(tmp, 'plantilla', 'package.json'), 'utf8'));
  pkg.dependencies = { ...tpl.dependencies, ...pkg.dependencies };
  pkg.devDependencies = { ...tpl.devDependencies, ...pkg.devDependencies };
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  console.log(`Expo ${pkg.dependencies.expo} · React Native ${pkg.dependencies['react-native']}`);
}

if (!existsSync(join(mobile, 'node_modules', 'expo'))) run('npm install', mobile);
run('npx expo install expo-camera expo-location expo-secure-store expo-constants expo-status-bar react-native-safe-area-context', mobile);

console.log('\n\x1b[32m✔ App móvil lista.\x1b[0m Arráncala con:  npm run mobile\n');
