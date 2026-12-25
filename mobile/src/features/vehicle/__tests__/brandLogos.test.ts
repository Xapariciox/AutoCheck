import { brandLogo } from '../brandLogos';

describe('logo de la marca', () => {
  it('la encuentra con acentos, mayúsculas, espacios y siglas', () => {
    expect(brandLogo('Citroën')).toBeTruthy();
    expect(brandLogo('ŠKODA')).toBe(brandLogo('Skoda'));
    expect(brandLogo('Aston Martin')).toBeTruthy();
    expect(brandLogo('VW')).toBe(brandLogo('Volkswagen'));
  });

  it('sin logo no se inventa nada', () => {
    expect(brandLogo('Lancia')).toBeUndefined();
    expect(brandLogo('')).toBeUndefined();
    expect(brandLogo('constructor')).toBeUndefined();
  });
});
