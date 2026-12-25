import { planCodes } from '../../config/powertrainConfig';
import { toIsoDate } from '../../utils/date';
import type {
  AppNotification,
  CatalogModel,
  HealthItem,
  OdometerEstimate,
  Powertrain,
  ServiceRecord,
  Session,
  User,
  Vehicle,
  VehicleStatus,
} from '../types';

/**
 * DATOS INVENTADOS, parecidos a los de los mockups. Hay un coche por motor y cada uno
 * esta en un estado distinto, para poder ver todas las pantallas cambiando de coche.
 */
export const daysFromNow = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};
export const dateIn = (days: number) => toIsoDate(daysFromNow(days));

export const mockUser: User = {
  id: 'user-1',
  name: 'Carlos Morales',
  email: 'carlos@ejemplo.com',
  authProvider: 'LOCAL',
};

export const mockSession: Session = {
  accessToken: 'simulado-access',
  refreshToken: 'simulado-refresh',
  user: mockUser,
};

const car = (
  id: string,
  plate: string,
  vinFragment: string,
  brand: string,
  model: string,
  year: number,
  powertrain: Powertrain,
  ownership: Vehicle['ownership'] = 'OWN'
): Vehicle => ({
  id,
  plate,
  vinFragment,
  brand,
  model,
  year,
  powertrain,
  ownership,
  purchaseDate: null,
});

export const mockVehicles = (): Vehicle[] => [
  car('vehicle-1', '1234-BCD', 'VF1JK', 'Renault', 'Mégane', 2021, 'GASOLINE'),
  car(
    'vehicle-2',
    '5678-FGH',
    'WVWZZ',
    'Volkswagen',
    'Golf',
    2019,
    'DIESEL',
    'THIRD_PARTY'
  ),
  car('vehicle-3', '9012-JKL', 'SB1K3', 'Toyota', 'Corolla', 2020, 'HYBRID'),
  car('vehicle-4', '3456-MNP', 'KNDJ2', 'Kia', 'Niro', 2024, 'ELECTRIC'),
];

export const mockCatalog: Record<Powertrain, CatalogModel[]> = {
  GASOLINE: [
    { brand: 'Renault', model: 'Mégane', yearFrom: 2016, yearTo: 2022 },
    { brand: 'Seat', model: 'Ibiza', yearFrom: 2017, yearTo: null },
    { brand: 'Volkswagen', model: 'Golf', yearFrom: 2013, yearTo: null },
  ],
  DIESEL: [
    { brand: 'Peugeot', model: '308', yearFrom: 2014, yearTo: null },
    { brand: 'Volkswagen', model: 'Golf', yearFrom: 2013, yearTo: null },
  ],
  HYBRID: [
    { brand: 'Kia', model: 'Niro', yearFrom: 2016, yearTo: null },
    { brand: 'Toyota', model: 'Corolla', yearFrom: 2019, yearTo: null },
  ],
  ELECTRIC: [
    { brand: 'Kia', model: 'Niro', yearFrom: 2018, yearTo: null },
    { brand: 'Tesla', model: 'Model 3', yearFrom: 2019, yearTo: null },
  ],
};

export const mockEstimate = (
  km: number,
  dailyAverage = 35,
  daysAgo = 6
): OdometerEstimate => ({
  km,
  dailyAverage,
  // Lo andado desde la ultima lectura, 16 dias antes de la proxima
  lastReadingKm: daysAgo === 0 ? km : km - dailyAverage * 16,
  lastReadingAt: daysFromNow(-daysAgo).toISOString(),
  nextCheckAt: dateIn(18 - daysAgo),
});

/** Los estados estan escritos a mano: calcularlos de verdad es trabajo del servidor. */
const item = (code: string, extra: Partial<HealthItem> = {}): HealthItem => ({
  code,
  source: 'ENGINE',
  status: 'OK',
  consumption: 0.3,
  remainingKm: 10500,
  remainingDays: 300,
  nextChangeKm: 135000,
  nextChangeDate: dateIn(300),
  lastChangeKm: 120000,
  lastChangeDate: dateIn(-128),
  intervalKm: 15000,
  intervalMonths: 12,
  ...extra,
});

/** Pieza sin intervalo conocido: la app dice "segun fabricante" y no inventa una cifra. */
const NO_INTERVAL: Partial<HealthItem> = {
  status: 'PENDING',
  consumption: null,
  remainingKm: null,
  remainingDays: null,
  nextChangeKm: null,
  nextChangeDate: null,
  lastChangeKm: null,
  lastChangeDate: null,
  intervalKm: null,
  intervalMonths: null,
};

export function mockPlan(
  powertrain: Powertrain,
  special: Record<string, Partial<HealthItem>> = {},
  km = 124500
) {
  const urgency = { CRITICAL: 0, WARNING: 1, OK: 2, PENDING: 3 };
  return planCodes(powertrain)
    .map((code) =>
      item(code, {
        lastChangeKm: km - 4500,
        nextChangeKm: km + 10500,
        ...(['TIMING_BELT', 'PARTICULATE_FILTER', 'BATTERY_12V'].includes(code)
          ? NO_INTERVAL
          : {}),
        ...special[code],
      })
    )
    .sort((a, b) => urgency[a.status] - urgency[b.status]);
}

export const mockPlans = (): Record<string, HealthItem[]> => ({
  'vehicle-1': mockPlan('GASOLINE', {
    ENGINE_OIL: { source: 'BRAND' },
    AIR_FILTER: { consumption: 0.15, remainingKm: 18000, nextChangeKm: 142500 },
  }),
  'vehicle-2': mockPlan(
    'DIESEL',
    {
      ENGINE_OIL: {
        source: 'BRAND',
        status: 'WARNING',
        consumption: 0.88,
        remainingKm: 450,
        remainingDays: 13,
        nextChangeKm: 68650,
        nextChangeDate: dateIn(13),
        lastChangeKm: 53650,
        lastChangeDate: dateIn(-352),
      },
      ADBLUE: {
        status: 'WARNING',
        consumption: 0.82,
        remainingKm: 1500,
        remainingDays: 40,
      },
      CABIN_FILTER: {
        status: 'WARNING',
        consumption: 0.8,
        remainingKm: null,
        remainingDays: 60,
        intervalKm: null,
      },
    },
    68200
  ),
  'vehicle-3': mockPlan(
    'HYBRID',
    {
      COOLANT: { ...NO_INTERVAL, status: 'CRITICAL' },
      ENGINE_OIL: {
        status: 'CRITICAL',
        consumption: 1.17,
        remainingKm: -2500,
        remainingDays: -70,
        nextChangeKm: 89700,
        nextChangeDate: dateIn(-70),
        lastChangeKm: 74700,
        lastChangeDate: dateIn(-435),
      },
      AIR_FILTER: {
        status: 'WARNING',
        consumption: 0.95,
        remainingKm: 700,
        remainingDays: 20,
      },
    },
    92200
  ),
  'vehicle-4': [],
});

export const mockStatuses = (): Record<string, VehicleStatus> => {
  const plans = mockPlans();
  const base = {
    needsOdometer: false,
    needsInitialReview: false,
    deadlines: [],
    criticalItems: 0,
    tripModeAllowed: true,
  };
  return {
    'vehicle-1': {
      ...base,
      status: 'OK',
      odometer: mockEstimate(124500),
      mostUrgent: plans['vehicle-1'][0],
    },
    'vehicle-2': {
      ...base,
      status: 'WARNING',
      odometer: mockEstimate(68200, 35, 19),
      mostUrgent: plans['vehicle-2'][0],
      deadlines: [
        { type: 'ITV', dueDate: dateIn(28), status: 'WARNING', daysLeft: 28 },
        {
          type: 'INSURANCE',
          dueDate: dateIn(42),
          status: 'WARNING',
          daysLeft: 42,
        },
      ],
    },
    'vehicle-3': {
      ...base,
      status: 'CRITICAL',
      odometer: mockEstimate(92200, 70),
      mostUrgent: plans['vehicle-3'][0],
      criticalItems: 2,
      tripModeAllowed: false,
    },
    'vehicle-4': {
      ...base,
      status: 'PENDING',
      needsOdometer: true,
      needsInitialReview: true,
      odometer: null,
      mostUrgent: null,
      tripModeAllowed: false,
    },
  };
};

const record = (
  id: string,
  daysAgo: number,
  km: number,
  extra: Partial<ServiceRecord>
): ServiceRecord => ({
  id,
  kind: 'MAINTENANCE',
  date: dateIn(-daysAgo),
  km,
  origin: 'WORKSHOP',
  workshop: null,
  notes: null,
  costCents: null,
  items: [],
  invoiceHash: null,
  hash: `simulado-${id}`,
  voidedRecordId: null,
  voidedByRecordId: null,
  ...extra,
});
const replaced = (...codes: string[]) =>
  codes.map((code) => ({ code, action: 'REPLACE' as const, quantity: null }));

export const mockRecords = (): Record<string, ServiceRecord[]> => ({
  'vehicle-1': [
    record('record-4', 6, 124500, { kind: 'TRIP_CERTIFICATE', origin: 'SELF' }),
    record('record-3', 43, 122000, {
      workshop: 'Taller AutoMadrid Norte',
      costCents: 14500,
      items: replaced('ENGINE_OIL', 'AIR_FILTER'),
    }),
    record('record-2', 194, 105200, {
      origin: 'SELF',
      costCents: 6200,
      items: replaced('BRAKE_PADS'),
    }),
    record('record-1', 341, 85000, {
      kind: 'ITV',
      workshop: 'ITV Madrid',
      costCents: 4500,
    }),
  ],
  'vehicle-2': [
    record('record-5', 300, 58000, {
      workshop: 'Taller Sur',
      costCents: 18000,
      items: replaced('ENGINE_OIL'),
    }),
  ],
  'vehicle-3': [],
  'vehicle-4': [],
});

export const mockNotifications = (): AppNotification[] => [
  {
    id: 'notice-1',
    type: 'ITV',
    vehicleId: 'vehicle-2',
    dueDate: dateIn(28),
    createdAt: daysFromNow(0).toISOString(),
    read: false,
  },
  {
    id: 'notice-2',
    type: 'INSURANCE',
    vehicleId: 'vehicle-2',
    dueDate: dateIn(42),
    createdAt: daysFromNow(0).toISOString(),
    read: false,
  },
  {
    id: 'notice-3',
    type: 'ODOMETER',
    vehicleId: 'vehicle-2',
    dueDate: null,
    createdAt: daysFromNow(-1).toISOString(),
    read: true,
  },
  {
    id: 'notice-4',
    type: 'TRIP',
    vehicleId: 'vehicle-1',
    dueDate: null,
    createdAt: daysFromNow(-6).toISOString(),
    read: true,
  },
];
