import { detectPlate } from '../src/modules/scan/plate-detector';
import { jpegSize } from '../src/modules/scan/jpeg-size';

describe('detectPlate', () => {
  const cases: Array<[string, string | null]> = [
    ['ABC123', 'ABC123'],
    ['abc 123', 'ABC123'],
    ['ABC-123', 'ABC123'],
    ['COLOMBIA\nABC 123\nBOGOTA D.C.', 'ABC123'],
    ['MEDELLIN XYZ 987', 'XYZ987'],
    ['AB0 I23', 'ABO123'], // 0->O en letras, I->1 en números
    ['A8C 1Z3', 'ABC123'], // 8->B, Z->2
    ['ABC12D', 'ABC12D'], // moto
    ['AB 1234', null], // formato no aceptado por defecto (antes daba placas inventadas)
    ['SALIDA 24 HORAS', null],
    ['HOTEL 2024', null],
    ['ESTADO DE COLOMBIA', null], // palabra normal: no es placa
    ['', null],
    ['HOLA MUNDO', null],
  ];
  it.each(cases)('"%s" -> %s', (text, expected) => {
    expect(detectPlate(text)).toBe(expected);
  });

  it('acepta otros formatos si se configuran (p. ej. España NNNNLLL)', () => {
    expect(detectPlate('1234 BCD', ['NNNNLLL'])).toBe('1234BCD');
    expect(detectPlate('1234 BCD')).toBe(null);
  });
});

describe('jpegSize', () => {
  it('lee ancho y alto de un JPEG mínimo', () => {
    // Cabecera SOI + segmento SOF0 con alto=480, ancho=640
    const buf = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(jpegSize(buf)).toEqual({ width: 640, height: 480 });
  });
  it('devuelve null si no es JPEG', () => {
    expect(jpegSize(Buffer.from('hola'))).toBe(null);
  });
});
