import type { HealthItem, Powertrain } from '../types';
import { dateIn } from './data';

/**
 * REGLA DEL SEMAFORO, copiada del README ("Como funciona el semaforo"). La de verdad la
 * calcula el servidor; el simulador la repite para que los datos de prueba no engañen.
 */
type Interval = [km: number | null, months: number | null];

const INTERVALS: Record<string, Interval> = {
  ENGINE_OIL: [15000, 12],
  AIR_FILTER: [30000, 24],
  CABIN_FILTER: [15000, 12],
  SPARK_PLUGS: [60000, 48],
  COOLANT: [120000, 60],
  INVERTER_COOLANT: [160000, 96],
  BATTERY_COOLANT: [160000, 96],
  BRAKE_FLUID: [null, 24],
  TIRES: [40000, 60],
  TIMING_BELT: [120000, 72],
  ADBLUE: [10000, null],
  PARTICULATE_FILTER: [120000, null],
  BATTERY_12V: [null, 48],
};
const BY_ENGINE: Partial<Record<Powertrain, Record<string, Interval>>> = {
  DIESEL: { FUEL_FILTER: [30000, null] },
  ELECTRIC: { TIRES: [35000, 60] },
};
const BRAKE_PADS_KM = {
  GASOLINE: 40000,
  DIESEL: 40000,
  HYBRID: 60000,
  ELECTRIC: 80000,
};

/** Sin fila en la tabla del README no se inventa un plazo: "segun fabricante". */
export const intervalOf = (code: string, powertrain: Powertrain): Interval =>
  code === 'BRAKE_PADS'
    ? [BRAKE_PADS_KM[powertrain], null]
    : (BY_ENGINE[powertrain]?.[code] ?? INTERVALS[code] ?? [null, null]);

const DAY = 86_400_000;
const DAYS_PER_MONTH = 365 / 12;

export function calculatePart(
  [intervalKm, intervalMonths]: Interval,
  last: { km: number | null; date: string | null },
  today: { km: number; dailyAverage: number }
): Partial<HealthItem> {
  const daysSince =
    last.date === null
      ? null
      : Math.floor((Date.now() - new Date(last.date).getTime()) / DAY);
  // Con solo la fecha, los km se estiman con la media diaria
  const kmSince =
    last.km !== null
      ? today.km - last.km
      : daysSince !== null
        ? Math.min(today.km, daysSince * today.dailyAverage)
        : null;
  const intervalDays =
    intervalMonths === null
      ? null
      : Math.round(intervalMonths * DAYS_PER_MONTH);
  const remainingKm =
    intervalKm === null || kmSince === null ? null : intervalKm - kmSince;
  const daysByDate =
    intervalDays === null || daysSince === null
      ? null
      : intervalDays - daysSince;
  const used = [
    remainingKm !== null && intervalKm ? 1 - remainingKm / intervalKm : null,
    daysByDate !== null && intervalDays ? 1 - daysByDate / intervalDays : null,
  ].filter((part) => part !== null);
  const base = {
    intervalKm,
    intervalMonths,
    lastChangeKm: last.km,
    lastChangeDate: last.date,
  };
  if (used.length === 0) {
    return {
      ...base,
      status: 'PENDING',
      consumption: null,
      remainingKm: null,
      remainingDays: null,
      nextChangeKm: null,
      nextChangeDate: null,
    };
  }
  const consumption = Math.max(...used);
  const dayLimits = [
    daysByDate,
    remainingKm === null ? null : Math.floor(remainingKm / today.dailyAverage),
  ].filter((days) => days !== null);
  const remainingDays = Math.min(...dayLimits);
  return {
    ...base,
    status:
      consumption >= 1
        ? 'CRITICAL'
        : consumption >= 0.8 || remainingDays < 30
          ? 'WARNING'
          : 'OK',
    consumption,
    remainingKm,
    remainingDays,
    nextChangeKm: remainingKm === null ? null : today.km + remainingKm,
    nextChangeDate: dateIn(remainingDays),
  };
}
