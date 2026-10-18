import { describe, it, expect } from 'vitest';
import { cyrillicToUzbekLatin, containsCyrillic, uzbekLatinToRussianCyrillic } from './geo-normalization';

describe('Geo Toponym Normalization & Transliteration', () => {
  it('correctly detects Cyrillic presence', () => {
    expect(containsCyrillic('Mullaboy МФЙ')).toBe(true);
    expect(containsCyrillic('Аylanpa MFY')).toBe(true);
    expect(containsCyrillic('Mullaboy MFY')).toBe(false);
    expect(containsCyrillic('Bobur shoh ko‘chasi')).toBe(false);
  });

  it('converts Cyrillic mahalla names to pure Uzbek Latin', () => {
    const r1 = cyrillicToUzbekLatin('Mullaboy МФЙ');
    expect(r1).toBe('Mullaboy MFY');
    expect(containsCyrillic(r1)).toBe(false);

    const r2 = cyrillicToUzbekLatin('Аylanpa MFY');
    expect(r2).toBe('Aylanpa MFY');
    expect(containsCyrillic(r2)).toBe(false);

    const r3 = cyrillicToUzbekLatin('Maslahattepa МФЙ');
    expect(r3).toBe('Maslahattepa MFY');
    expect(containsCyrillic(r3)).toBe(false);
  });

  it('converts Cyrillic street names to pure Uzbek Latin', () => {
    const s1 = cyrillicToUzbekLatin('Ўш берк кўчаси');
    expect(s1).toBe('O‘sh berk ko‘chasi');
    expect(containsCyrillic(s1)).toBe(false);

    const s2 = cyrillicToUzbekLatin('Миллий Тикланиш кўчаси');
    expect(s2).toBe('Milliy Tiklanish ko‘chasi');
    expect(containsCyrillic(s2)).toBe(false);

    const s3 = cyrillicToUzbekLatin('К.Муминов');
    expect(s3).toBe('K.Muminov');
    expect(containsCyrillic(s3)).toBe(false);
  });

  it('generates Russian Cyrillic display name for nameRu', () => {
    const ru1 = uzbekLatinToRussianCyrillic('Birlik MFY');
    expect(ru1).toContain('МФЙ');

    const ru2 = uzbekLatinToRussianCyrillic('Navoiy ko‘chasi');
    expect(ru2).toContain('улица');
  });
});
