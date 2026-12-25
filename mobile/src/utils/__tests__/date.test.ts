import {
  formatDate,
  inputToIso,
  isoToInput,
  maskDate,
  monthsAgoIso,
} from '../date';

describe('fechas', () => {
  it('pone las barras según se escribe y pasa a formato del contrato', () => {
    expect(maskDate('1211')).toBe('12/11');
    expect(maskDate('12112026')).toBe('12/11/2026');
    expect(inputToIso('12/11/2026')).toBe('2026-11-12');
    expect(isoToInput('2026-11-12')).toBe('12/11/2026');
    expect(formatDate('2026-11-12')).toBe('12 nov 2026');
  });

  it('rechaza fechas que no existen o están a medias', () => {
    expect(inputToIso('31/02/2026')).toBeNull();
    expect(inputToIso('12/11/26')).toBeNull();
  });

  it('un mes antes del 31 de marzo es el último día de febrero', () => {
    jest.useFakeTimers({ now: new Date(2027, 2, 31, 12) });
    expect(monthsAgoIso(1)).toBe('2027-02-28');
    expect(monthsAgoIso(12)).toBe('2026-03-31');
    jest.useRealTimers();
  });
});
