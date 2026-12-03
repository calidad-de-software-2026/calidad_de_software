import { env } from '../../config/env';
import type { OcrResult } from './ocr.service';
import { detectPlate } from './plate-detector';

export interface PlateReading {
  placa: string | null;
  /** Por qué no hay placa (para mostrarlo en la app) */
  reason?: string;
  provider: OcrResult['provider'];
  /** Lo que leyó el OCR, para poder comprobar qué está viendo */
  text: string;
  confidence: number | null;
}

/**
 * De las lecturas del OCR, devuelve la primera que contenga una placa con formato válido
 * y confianza suficiente. Las lecturas dudosas se descartan: mejor "no leí nada" que inventar una placa.
 */
export function pickPlate(ocr: OcrResult): PlateReading {
  const text = ocr.readings.map((r) => r.text.trim()).filter(Boolean).join(' | ');
  let lowConfidence: number | null = null;

  for (const r of ocr.readings) {
    const placa = detectPlate(r.text, env.ocr.plateFormats);
    if (!placa) continue;
    if (r.confidence !== null && r.confidence < env.ocr.minConfidence) {
      lowConfidence = Math.max(lowConfidence ?? 0, r.confidence);
      continue;
    }
    return { placa, provider: ocr.provider, text, confidence: r.confidence };
  }

  return {
    placa: null,
    provider: ocr.provider,
    text,
    confidence: lowConfidence,
    reason:
      lowConfidence !== null
        ? `Lectura poco fiable (${Math.round(lowConfidence)}% de confianza, mínimo ${env.ocr.minConfidence}%). Acércate o mejora la luz.`
        : text
          ? 'Se leyó texto, pero ninguna placa con formato válido.'
          : 'No se leyó texto en el recuadro.',
  };
}
