import { Injectable, Logger, OnModuleDestroy, ServiceUnavailableException } from '@nestjs/common';
import { jpegSize } from './jpeg-size';

/** Una lectura de texto con su confianza (0-100) */
export interface OcrReading {
  text: string;
  confidence: number | null;
}
export interface OcrResult {
  provider: 'tesseract';
  readings: OcrReading[];
}

/** Franja central de la foto: coincide con el recuadro amarillo de la app (90% ancho, 40% alto) */
export function centralBand(w: number, h: number) {
  return { left: Math.round(w * 0.05), top: Math.round(h * 0.3), width: Math.round(w * 0.9), height: Math.round(h * 0.4) };
}

// Lo mínimo que usamos de tesseract.js (así compila aunque no esté instalado)
interface TesseractWorker {
  setParameters(params: Record<string, string>): Promise<unknown>;
  recognize(
    image: Buffer,
    options?: { rectangle?: { left: number; top: number; width: number; height: number } },
  ): Promise<{ data: { text: string; confidence?: number } }>;
  terminate(): Promise<unknown>;
}

/**
 * OCR local con Tesseract (gratis, sin servicios externos).
 * Para evitar placas inventadas:
 *  - solo se lee la franja del recuadro amarillo (no carteles ni el fondo de la foto),
 *  - solo letras y números,
 *  - cada lectura lleva su confianza; las dudosas se descartan después (plate-reader.ts).
 */
@Injectable()
export class OcrService implements OnModuleDestroy {
  private readonly logger = new Logger(OcrService.name);
  private worker?: Promise<TesseractWorker>;
  readonly provider = 'tesseract' as const;

  async read(image: Buffer): Promise<OcrResult> {
    const worker = await this.getWorker();
    const size = jpegSize(image);
    const rectangle = size ? centralBand(size.width, size.height) : undefined;
    const readings: OcrReading[] = [];

    // Dos modos de lectura sobre la franja: una sola línea (7) y un bloque de texto (6)
    for (const psm of ['7', '6']) {
      await worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- ',
        tessedit_pageseg_mode: psm,
      });
      const { data } = await worker.recognize(image, rectangle ? { rectangle } : undefined);
      readings.push({ text: data.text ?? '', confidence: typeof data.confidence === 'number' ? data.confidence : null });
    }
    return { provider: 'tesseract', readings };
  }

  private getWorker(): Promise<TesseractWorker> {
    if (!this.worker) {
      this.worker = (async () => {
        let tesseract: { createWorker(lang: string): Promise<TesseractWorker> };
        try {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          tesseract = require('tesseract.js');
        } catch {
          throw new ServiceUnavailableException(
            'Falta el OCR del servidor. Ejecuta "npm run setup" (instala tesseract.js) y reinicia la API.',
          );
        }
        this.logger.log('Iniciando Tesseract (la primera vez descarga el modelo de idioma)...');
        const worker = await tesseract.createWorker('eng');
        this.logger.log('Tesseract listo');
        return worker;
      })().catch((err: unknown) => {
        this.worker = undefined;
        throw err;
      });
    }
    return this.worker;
  }

  async onModuleDestroy() {
    if (this.worker) await (await this.worker.catch(() => undefined))?.terminate();
  }
}
