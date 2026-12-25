import { mockRecords } from '../../../api/mock/data';
import { findKmConflict } from '../kmOrder';

const [trip, newest, middle] = mockRecords()['vehicle-1'];
const dayAfter = (iso: string, days: number) =>
  new Date(new Date(iso).getTime() + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
const conflict = (
  date: string,
  km: number,
  voidedRecordId: string | null = null,
  records = [middle, newest]
) => findKmConflict({ date, km, voidedRecordId }, records)?.id ?? null;

describe('orden de los kilómetros', () => {
  it('no deja menos km que un registro anterior', () => {
    expect(conflict(dayAfter(newest.date, 1), 5)).toBe(newest.id);
    expect(conflict(dayAfter(newest.date, 1), newest.km)).toBeNull();
  });

  it('un registro antiguo vale con menos km, pero no con más que los posteriores', () => {
    const between = dayAfter(middle.date, 1);
    expect(conflict(between, middle.km + 10)).toBeNull();
    expect(conflict(between, newest.km + 1)).toBe(newest.id);
    expect(conflict(dayAfter(middle.date, -1), 10)).toBeNull();
  });

  it('la Revisión de Salida no cuenta: sus km son estimados', () => {
    const today = dayAfter(trip.date, 1);
    expect(trip.kind).toBe('TRIP_CERTIFICATE');
    expect(conflict(today, trip.km - 100, null, [trip, newest])).toBeNull();
    expect(
      conflict(dayAfter(trip.date, -1), trip.km + 1, null, [trip])
    ).toBeNull();
    // Los registros reales siguen contando
    expect(conflict(today, newest.km - 1, null, [trip, newest])).toBe(
      newest.id
    );
  });

  it('no compara los del mismo día, los anulados ni el que se corrige', () => {
    expect(conflict(newest.date, middle.km)).toBeNull();
    const today = dayAfter(newest.date, 1);
    expect(conflict(today, middle.km, newest.id)).toBeNull();
    const voided = { ...newest, voidedByRecordId: 'otro' };
    expect(conflict(today, middle.km, null, [middle, voided])).toBeNull();
  });
});
