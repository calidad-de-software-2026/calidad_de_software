/**
 * Prueba el OCR de placas con fotos de tu ordenador, sin la app ni la base de datos.
 *
 *   npm run ocr -- ruta/foto1.jpg ruta/foto2.jpg
 *   npm run ocr -- carpeta-con-fotos/
 *
 * Muestra qué motor se usó, el texto leído, la confianza y la placa detectada.
 * Usa la misma configuración que la API (services/api/.env: OCR_PROVIDER, PLATE_FORMATS...).
 * Recuerda: se lee la FRANJA CENTRAL de la foto (como el recuadro amarillo de la app).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { env } from '../src/config/env';
import { OcrService } from '../src/modules/scan/ocr.service';
import { pickPlate } from '../src/modules/scan/plate-reader';

const IMAGES = new Set(['.jpg', '.jpeg', '.png']);

function expand(paths: string[]): string[] {
  return paths.flatMap((p) =>
    statSync(p).isDirectory()
      ? readdirSync(p).filter((f) => IMAGES.has(extname(f).toLowerCase())).map((f) => join(p, f))
      : [p],
  );
}

async function main() {
  const files = expand(process.argv.slice(2));
  if (!files.length) {
    console.log('Uso: npm run ocr -- foto.jpg [otra.jpg | carpeta/]');
    process.exit(1);
  }
  const ocr = new OcrService();
  console.log(`\nMotor: ${ocr.provider} · Formatos: ${env.ocr.plateFormats.join(', ')} · Confianza mínima: ${env.ocr.minConfidence}%\n`);

  let ok = 0;
  for (const file of files) {
    const started = Date.now();
    try {
      const result = await ocr.read(readFileSync(file));
      const r = pickPlate(result);
      if (r.placa) ok++;
      console.log(`📷 ${file}  (${((Date.now() - started) / 1000).toFixed(1)} s)`);
      result.readings.forEach((x, i) =>
        console.log(`   lectura ${i + 1}: "${x.text.replace(/\s+/g, ' ').trim()}"${x.confidence !== null ? `  · ${Math.round(x.confidence)}%` : ''}`),
      );
      console.log(r.placa ? `   ✅ Placa: ${r.placa}\n` : `   ❌ Sin placa: ${r.reason}\n`);
    } catch (e) {
      console.log(`📷 ${file}\n   ⚠️  Error: ${(e as Error).message}\n`);
    }
  }
  console.log(`Resultado: ${ok}/${files.length} fotos con placa detectada.`);
  await ocr.onModuleDestroy();
}

main();
