import { describe, expect, it } from 'vitest';
import { buildTurkishCsv, slugifyFilename } from './csv-export';

describe('csv-export', () => {
  it('generates UTF-8 BOM semicolon-delimited Turkish CSV and guards formulas', () => {
    const csv = buildTurkishCsv(
      ['Marka', 'Ürün Adı', 'Fiyat'],
      [
        ['Örnek Marka', '3;lü Set "Pamuk"', '=SUM(A1:A2)'],
      ],
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Marka;Ürün Adı;Fiyat');
    expect(csv).toContain('"3;lü Set ""Pamuk"""');
    expect(csv).toContain("'=SUM(A1:A2)");
  });

  it('slugifies Turkish titles cleanly for filenames', () => {
    expect(slugifyFilename('Çamaşır & Yüzey Temizleyici 800 gr')).toBe(
      'camasir-yuzey-temizleyici-800-gr',
    );
  });
});
