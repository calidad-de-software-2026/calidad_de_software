/**
 * Encuentra una placa dentro del texto que devuelve el OCR.
 *
 * - Solo acepta los formatos configurados (PLATE_FORMATS; por defecto Colombia: carro ABC123,
 *   moto ABC12D). Nada de formatos "genéricos": eran la causa de las placas inventadas.
 * - Corrige confusiones típicas del OCR según la posición: en la parte de letras un "0" es "O",
 *   en la parte de números una "O" es "0" (también I/1, S/5, B/8, Z/2, G/6).
 * - Prueba palabras sueltas y también palabras vecinas unidas ("ABC 123" -> "ABC123").
 */

const TO_LETTER: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B', '4': 'A' };
const TO_DIGIT: Record<string, string> = { O: '0', Q: '0', D: '0', I: '1', L: '1', Z: '2', S: '5', G: '6', B: '8', T: '7', A: '4' };

const asLetters = (s: string) => [...s].map((c) => TO_LETTER[c] ?? c).join('');
const asDigits = (s: string) => [...s].map((c) => TO_DIGIT[c] ?? c).join('');

/** Formatos por defecto (L = letra, N = número), en orden de prioridad */
export const DEFAULT_LAYOUTS = ['LLLNNN', 'LLLNNL'];

/** Palabras que aparecen en las placas y no son la matrícula */
const IGNORED = new Set([
  'COLOMBIA', 'BOGOTA', 'MEDELLIN', 'CALI', 'BARRANQUILLA', 'CARTAGENA', 'BUCARAMANGA',
  'PUBLICO', 'PARTICULAR', 'OFICIAL', 'DIPLOMATICO', 'TRANSITO', 'MOVILIDAD', 'PLACA', 'DC', 'DE',
]);

function fitLayout(raw: string, layout: string, correct: boolean): string | null {
  if (raw.length !== layout.length) return null;
  // Al menos 2 letras y 2 números reales: evita convertir palabras normales ("ESTADO" -> "EST400")
  if ((raw.match(/[A-Z]/g) ?? []).length < 2 || (raw.match(/[0-9]/g) ?? []).length < 2) return null;
  let out = '';
  for (let i = 0; i < layout.length; i++) {
    const c = !correct ? raw[i] : layout[i] === 'L' ? asLetters(raw[i]) : asDigits(raw[i]);
    if (layout[i] === 'L' ? !/[A-Z]/.test(c) : !/[0-9]/.test(c)) return null;
    out += c;
  }
  return out;
}

/** Candidato: texto + posiciones donde se unieron palabras separadas */
interface Candidate {
  raw: string;
  cuts: number[];
}

function candidates(text: string): Candidate[] {
  const words = text
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((w) => w && !IGNORED.has(w));
  const out: Candidate[] = [];
  for (let i = 0; i < words.length; i++) {
    out.push({ raw: words[i], cuts: [] });
    if (i + 1 < words.length) out.push({ raw: words[i] + words[i + 1], cuts: [words[i].length] });
    if (i + 2 < words.length) {
      const a = words[i].length;
      out.push({ raw: words[i] + words[i + 1] + words[i + 2], cuts: [a, a + words[i + 1].length] });
    }
  }
  return out;
}

/** Posiciones donde el formato cambia de letra a número o al revés (LLLNNN -> [3]) */
const switches = (layout: string) =>
  [...layout].map((c, i) => (i > 0 && c !== layout[i - 1] ? i : -1)).filter((i) => i > 0);

export function detectPlate(text: string, layouts: string[] = DEFAULT_LAYOUTS): string | null {
  if (!text?.trim()) return null;
  const cands = candidates(text);

  // Primero coincidencia exacta en cualquier formato (si no, "ABC12D" de moto se "corregiría"
  // a ABC120); después, con corrección de confusiones típicas del OCR (0/O, 1/I, 8/B...)
  for (const correct of [false, true]) {
    for (const layout of layouts) {
      const allowedCuts = switches(layout);
      for (const c of cands) {
        // Si se unieron palabras, el corte debe caer donde cambian letras/números:
        // "ABC 123" sí; "AB 1234" no (de ahí salían placas inventadas como ABI234)
        if (!c.cuts.every((cut) => allowedCuts.includes(cut))) continue;
        const fitted = fitLayout(c.raw, layout, correct);
        if (fitted) return fitted;
      }
    }
  }
  return null;
}
