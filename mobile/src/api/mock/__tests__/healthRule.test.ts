import { dueText } from '../../../i18n/health';
import type { HealthItem } from '../../types';
import { dateIn } from '../data';
import { calculatePart, intervalOf } from '../healthRule';

const today = { km: 124500, dailyAverage: 35 };
const oil = intervalOf('ENGINE_OIL', 'GASOLINE');

describe('regla del semaforo del README', () => {
  it('el ejemplo del README: faltan 5.500 km, unos 157 dias', () => {
    expect(calculatePart(oil, { km: 115000, date: null }, today)).toMatchObject(
      {
        status: 'OK',
        remainingKm: 5500,
        remainingDays: 157,
        nextChangeKm: 130000,
      }
    );
  });

  it('manda lo que llegue antes: cambiado hace un año, toca ya', () => {
    expect(
      calculatePart(oil, { km: 124000, date: dateIn(-366) }, today).status
    ).toBe('CRITICAL');
  });

  it('avisa desde el 80 %', () => {
    expect(calculatePart(oil, { km: 112500, date: null }, today).status).toBe(
      'WARNING'
    );
  });

  it('sin saber el ultimo cambio no se inventa nada', () => {
    expect(calculatePart(oil, { km: null, date: null }, today)).toMatchObject({
      status: 'PENDING',
      remainingKm: null,
    });
  });

  it('pasado de fecha pero no de km: solo dice los dias', () => {
    const part = calculatePart(oil, { km: 124000, date: dateIn(-400) }, today);
    expect(dueText(part as HealthItem)).toMatch(/^Pasado por \d+ días$/);
  });
});
