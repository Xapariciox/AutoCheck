import { coolantCodes, powertrainConfig } from '../../config/powertrainConfig';
import { findKmConflict } from '../../features/records/kmOrder';
import type { ApiErrorBody } from '../errors';
import type {
  ConsumableStart,
  EngineCheck,
  HealthItem,
  LegalDeadline,
  NewServiceRecord,
  NewVehicle,
  OdometerReading,
  Powertrain,
  ServiceOrigin,
  ServiceRecord,
  Status,
  StepResult,
  Trip,
} from '../types';
import {
  dateIn,
  daysFromNow,
  mockCatalog,
  mockEstimate,
  mockPlan,
  mockSession,
} from './data';
import { calculatePart, intervalOf } from './healthRule';
import { db, newId, openAccount, resetMock, type MockChecklist } from './state';

/**
 * SIMULADOR DEL SERVIDOR. Contesta a las rutas del contrato sin salir a la red. Comprueba
 * lo justo para ver las pantallas de error y nada de lo que devuelve es un calculo real:
 * ni el semaforo, ni las estimaciones, ni la firma.
 */
interface MockRequest {
  params: string[];
  query: Record<string, string>;
  body: unknown;
}
export interface MockReply {
  status: number;
  data?: unknown;
}
type Route = [string, RegExp, (request: MockRequest) => MockReply];

export const fail = (
  status: number,
  code: string,
  extra: Partial<ApiErrorBody> = {}
): MockReply => ({
  status,
  data: { status, code, message: `Simulado: ${code}`, ...extra },
});
const invalid = (field: string, code: string, details = {}) =>
  fail(422, code, { fields: { [field]: code }, details });
const ok = (data?: unknown, status = 200): MockReply => ({ status, data });
const DONE: MockReply = { status: 204 };

const RANK: Status[] = ['PENDING', 'OK', 'WARNING', 'CRITICAL'];

/** El semaforo del coche es el peor de sus piezas y plazos. */
function refreshStatus(vehicleId: string) {
  const status = db.statuses[vehicleId];
  const all: Status[] = [...db.plans[vehicleId], ...status.deadlines].map(
    (part) => part.status
  );
  const worst = all.reduce(
    (a, b) => (RANK.indexOf(b) > RANK.indexOf(a) ? b : a),
    'PENDING' // Si no se sabe nada de ninguna pieza, gris: nunca "todo en orden"
  );
  status.status =
    status.needsOdometer || status.needsInitialReview ? 'PENDING' : worst;
  status.criticalItems = db.plans[vehicleId].filter(
    (part) => part.status === 'CRITICAL'
  ).length;
  status.tripModeAllowed =
    status.status !== 'CRITICAL' &&
    !status.needsOdometer &&
    !status.needsInitialReview;
  db.plans[vehicleId].sort(
    (a, b) => RANK.indexOf(b.status) - RANK.indexOf(a.status)
  );
  status.mostUrgent = db.plans[vehicleId][0] ?? null;
}

const setPart = (
  vehicleId: string,
  code: string,
  change: Partial<HealthItem>
) => {
  db.plans[vehicleId] = db.plans[vehicleId].map((part) =>
    part.code === code ? { ...part, ...change } : part
  );
};

/** Recalcula una pieza con su ultimo cambio y los km de hoy. */
function recalculate(
  vehicleId: string,
  code: string,
  last: { km: number | null; date: string | null }
) {
  const part = db.plans[vehicleId].find((item) => item.code === code);
  const today = db.statuses[vehicleId].odometer;
  if (!part || !today) return;
  const interval =
    part.source === 'USER'
      ? ([part.intervalKm, part.intervalMonths] as const)
      : intervalOf(code, powertrainOf(vehicleId));
  setPart(vehicleId, code, calculatePart([...interval], last, today));
}

const ENGINE_WAIT_MINUTES = 120;
function engineIsHot(
  vehicleId: string,
  check: EngineCheck | undefined
): MockReply | null {
  const now = db.clock();
  const minutesOff = check?.minutesOff ?? null;
  const saved = db.engineUnlocksAt[vehicleId];
  const answered =
    minutesOff === null
      ? // Reintento: vale la espera guardada. Si no hay ninguna, recien apagado
        (saved ?? now + ENGINE_WAIT_MINUTES * 60_000)
      : now + (ENGINE_WAIT_MINUTES - minutesOff) * 60_000;
  // Contestar otra cosa no acorta una espera en marcha: vale la hora mas tardia
  const unlocksAt = Math.max(answered, saved ?? 0);
  // "Soy mecanico" deja pasar esta vez; la espera del coche sigue
  if (check?.mechanicOverride || unlocksAt <= now) return null;
  db.engineUnlocksAt[vehicleId] = unlocksAt;
  return fail(409, 'ENGINE_HOT', {
    details: {
      remainingMinutes: Math.ceil((unlocksAt - now) / 60_000),
      unlocksAt: new Date(unlocksAt).toISOString(),
      waitKept: minutesOff !== null && unlocksAt > answered,
    },
  });
}

const powertrainOf = (vehicleId: string): Powertrain =>
  db.vehicles.find(({ id }) => id === vehicleId)?.powertrain ?? 'GASOLINE';

function addRecord(vehicleId: string, body: NewServiceRecord): ServiceRecord {
  const { nextDueDate: _nextDueDate, ...data } = body;
  const id = newId('record');
  const record = {
    ...data,
    id,
    hash: `simulado-${id}`,
    voidedByRecordId: null,
  };
  db.records[vehicleId] = [record, ...db.records[vehicleId]].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  return record;
}

function toDeadline({
  type,
  dueDate,
}: Pick<LegalDeadline, 'type' | 'dueDate'>): LegalDeadline {
  const daysLeft = Math.ceil(
    (new Date(dueDate).getTime() - Date.now()) / 86_400_000
  );
  const warnDays = type === 'ITV' ? 30 : 45;
  const status =
    daysLeft < 0 ? 'CRITICAL' : daysLeft <= warnDays ? 'WARNING' : 'OK';
  return { type, dueDate, daysLeft, status };
}

/** Rutas de un coche: si no existe, 404 antes de mirar nada mas. */
const ofVehicle =
  (handler: (id: string, request: MockRequest) => MockReply) =>
  (request: MockRequest) =>
    db.statuses[request.params[0]]
      ? handler(request.params[0], request)
      : fail(404, 'NOT_FOUND');
const ofChecklist =
  (handler: (checklist: MockChecklist, request: MockRequest) => MockReply) =>
  (request: MockRequest) => {
    const checklist = db.checklists[request.params[0]];
    return checklist ? handler(checklist, request) : fail(404, 'NOT_FOUND');
  };

const auth: Route[] = [
  [
    'POST',
    /^\/auth\/login$/,
    ({ body }) => {
      const { password, email } = body as { password: string; email: string };
      if (password === 'incorrecta') return fail(401, 'BAD_CREDENTIALS');
      openAccount({ email, name: email.split('@')[0] });
      return ok({ ...mockSession, user: db.user });
    },
  ],
  [
    'POST',
    /^\/auth\/refresh$/,
    () =>
      ok({
        accessToken: mockSession.accessToken,
        refreshToken: mockSession.refreshToken,
      }),
  ],
  [
    'POST',
    /^\/auth\/register$/,
    ({ body }) => {
      const { name, email } = body as { name: string; email: string };
      if (email === 'repetido@ejemplo.com') {
        return fail(409, 'EMAIL_TAKEN', { fields: { email: 'EMAIL_TAKEN' } });
      }
      resetMock(true); // Cuenta nueva: garaje vacio
      db.user = { ...db.user, id: `user-${email}`, name, email };
      return ok({ ...mockSession, user: db.user }, 201);
    },
  ],
  ['POST', /^\/auth\/forgot-password$/, () => ({ status: 202 })],
  [
    'POST',
    /^\/auth\/reset-password$/,
    ({ body }) =>
      (body as { token: string }).token === 'caducado'
        ? fail(422, 'TOKEN_INVALID_OR_EXPIRED')
        : DONE,
  ],
  ['POST', /^\/auth\/logout$/, () => DONE],
  ['GET', /^\/me$/, () => ok(db.user)],
  [
    'PATCH',
    /^\/me$/,
    ({ body }) => {
      db.user = { ...db.user, name: (body as { name: string }).name };
      return ok(db.user);
    },
  ],
  [
    'DELETE',
    /^\/me$/,
    () => {
      resetMock(true);
      return DONE;
    },
  ],
  [
    'GET',
    /^\/me\/export$/,
    () => ok({ user: db.user, vehicles: db.vehicles, records: db.records }),
  ],
  ['GET', /^\/me\/notifications$/, () => ok(db.notifications)],
  [
    'POST',
    /^\/me\/notifications\/([^/]+)\/read$/,
    ({ params: [id] }) => {
      db.notifications = db.notifications.map((notice) =>
        notice.id === id ? { ...notice, read: true } : notice
      );
      return DONE;
    },
  ],
];

const vehicles: Route[] = [
  [
    'GET',
    /^\/catalog\/models$/,
    ({ query }) => ok(mockCatalog[query.powertrain as Powertrain] ?? []),
  ],
  ['GET', /^\/vehicles$/, () => ok(db.vehicles)],
  [
    'POST',
    /^\/vehicles$/,
    ({ body }) => {
      const data = body as NewVehicle;
      if (db.vehicles.some(({ plate }) => plate === data.plate)) {
        return fail(409, 'PLATE_TAKEN', { fields: { plate: 'PLATE_TAKEN' } });
      }
      const vehicle = { ...data, id: newId('vehicle') };
      db.vehicles = [...db.vehicles, vehicle];
      db.plans[vehicle.id] = [];
      db.records[vehicle.id] = [];
      db.statuses[vehicle.id] = {
        status: 'PENDING',
        needsOdometer: true,
        needsInitialReview: true,
        odometer: null,
        mostUrgent: null,
        deadlines: [],
        criticalItems: 0,
        tripModeAllowed: false,
      };
      return ok(vehicle, 201);
    },
  ],
  [
    'DELETE',
    /^\/vehicles\/([^/]+)$/,
    ofVehicle((id) => {
      db.vehicles = db.vehicles.filter((vehicle) => vehicle.id !== id);
      db.notifications = db.notifications.filter(
        (notice) => notice.vehicleId !== id
      );
      delete db.statuses[id];
      return DONE;
    }),
  ],
  [
    'GET',
    /^\/vehicles\/([^/]+)\/status$/,
    ofVehicle((id) => ok(db.statuses[id])),
  ],
  [
    'GET',
    /^\/vehicles\/([^/]+)\/odometer\/estimate$/,
    ofVehicle((id) =>
      db.statuses[id].odometer
        ? ok(db.statuses[id].odometer)
        : fail(404, 'NOT_FOUND')
    ),
  ],
  [
    'POST',
    /^\/vehicles\/([^/]+)\/odometer$/,
    ofVehicle((id, { body }) => {
      const { km, usageProfile, readAt } = body as OdometerReading;
      const status = db.statuses[id];
      const previous = status.odometer;
      const lastKm = previous?.lastReadingKm ?? 0;
      if (km < lastKm)
        return invalid('km', 'ODOMETER_LOWER_THAN_LAST', { lastKm });
      const profileKm = { URBAN: 20, MIXED: 35, INTENSIVE: 70 };
      const dailyAverage = usageProfile
        ? profileKm[usageProfile]
        : Math.round((km - lastKm) / 16); // Ajuste de ejemplo, no es la formula
      const estimate = {
        ...mockEstimate(km, dailyAverage, 0),
        lastReadingAt: readAt,
      };
      status.odometer = estimate;
      status.needsOdometer = false;
      if (db.calculatedPlans[id]) {
        db.plans[id]
          .filter((part) => part.consumption !== null)
          .forEach((part) =>
            recalculate(id, part.code, {
              km: part.lastChangeKm,
              date: part.lastChangeDate,
            })
          );
      }
      refreshStatus(id);
      const drivenKm = km - lastKm;
      return ok(
        {
          estimate,
          comparison: previous && {
            drivenKm,
            days: 16,
            realDailyAverage: dailyAverage,
            expectedKm: previous.km - lastKm,
            differenceKm: km - previous.km,
          },
        },
        201
      );
    }),
  ],
  [
    'PUT',
    /^\/vehicles\/([^/]+)\/consumables$/,
    ofVehicle((id, { body }) => {
      const parts = body as ConsumableStart[];
      const km = db.statuses[id].odometer?.km ?? 0;
      if (parts.some((part) => (part.lastChangeKm ?? 0) > km))
        return fail(422, 'KM_ABOVE_CURRENT');
      db.plans[id] = mockPlan(powertrainOf(id));
      db.calculatedPlans[id] = true;
      parts.forEach((part) =>
        recalculate(id, part.code, {
          km: part.lastChangeKm,
          date: part.lastChangeDate,
        })
      );
      db.statuses[id].needsInitialReview = false;
      refreshStatus(id);
      return DONE;
    }),
  ],
  [
    'PATCH',
    /^\/vehicles\/([^/]+)\/consumables\/([^/]+)$/,
    ofVehicle((id, { params: [, code], body }) => {
      const { customIntervalKm: km, customIntervalMonths: months } = body as {
        customIntervalKm: number | null;
        customIntervalMonths: number | null;
      };
      if ((km !== null && km < 1000) || (months !== null && months < 1)) {
        return fail(422, 'INTERVAL_INVALID');
      }
      const isCustom = km !== null || months !== null;
      setPart(id, code, {
        source: isCustom ? 'USER' : 'ENGINE',
        intervalKm: km,
        intervalMonths: months,
      });
      const part = db.plans[id].find((item) => item.code === code);
      recalculate(id, code, {
        km: part?.lastChangeKm ?? null,
        date: part?.lastChangeDate ?? null,
      });
      refreshStatus(id);
      return ok(db.plans[id].find((part) => part.code === code));
    }),
  ],
  [
    'GET',
    /^\/vehicles\/([^/]+)\/health-plan$/,
    ofVehicle((id) => ok(db.plans[id])),
  ],
  [
    'PUT',
    /^\/vehicles\/([^/]+)\/legal-deadlines$/,
    ofVehicle((id, { body }) => {
      const deadlines = (body as Pick<LegalDeadline, 'type' | 'dueDate'>[]).map(
        toDeadline
      );
      db.statuses[id].deadlines = deadlines;
      refreshStatus(id);
      return ok(deadlines);
    }),
  ],
  [
    'GET',
    /^\/vehicles\/([^/]+)\/tire-pressure$/,
    ofVehicle((id, { query }) => {
      const extra =
        query.load === 'FULL'
          ? powertrainConfig[powertrainOf(id)].loadedExtraBar
          : 0;
      return ok({
        frontBar: 2.3,
        rearBar: Number((2.1 + extra).toFixed(1)),
        generic: true,
      });
    }),
  ],
];

const passport: Route[] = [
  [
    'GET',
    /^\/vehicles\/([^/]+)\/passport$/,
    ofVehicle((id) => ok(db.records[id])),
  ],
  [
    'POST',
    /^\/vehicles\/([^/]+)\/passport$/,
    ofVehicle((id, { body }) => {
      const data = body as NewServiceRecord;
      if (data.date > dateIn(0)) return invalid('date', 'DATE_IN_FUTURE');
      if (data.km > (db.statuses[id].odometer?.km ?? 0) + 5000)
        return invalid('km', 'KM_INVALID');
      const conflict = findKmConflict(data, db.records[id]);
      if (conflict)
        return invalid('km', 'KM_OUT_OF_ORDER', {
          date: conflict.date,
          km: conflict.km,
        });
      const voided = db.records[id].find(
        (record) => record.id === data.voidedRecordId
      );
      if (voided?.voidedByRecordId) return fail(409, 'ALREADY_VOIDED');
      const record = addRecord(id, data);
      if (voided) voided.voidedByRecordId = record.id;
      if (data.nextDueDate) {
        db.statuses[id].deadlines = [
          ...db.statuses[id].deadlines.filter(({ type }) => type !== 'ITV'),
          toDeadline({ type: 'ITV', dueDate: data.nextDueDate }),
        ];
      }
      record.items.forEach(({ code }) => {
        const part = db.plans[id].find((item) => item.code === code);
        // Apuntar un cambio antiguo no tapa uno mas reciente
        const isNewer =
          !db.calculatedPlans[id] ||
          (part?.lastChangeDate ?? '') <= record.date;
        if (isNewer)
          recalculate(id, code, { km: record.km, date: record.date });
      });
      refreshStatus(id);
      return ok(record, 201);
    }),
  ],
  [
    'GET',
    /^\/vehicles\/([^/]+)\/passport\/verify$/,
    ofVehicle((id) => ok({ valid: true, records: db.records[id].length })),
  ],
  [
    'POST',
    /^\/vehicles\/([^/]+)\/passport\/reports$/,
    ofVehicle((id) => {
      if (db.records[id].length === 0) return fail(422, 'NO_RECORDS');
      const reportId = newId('SIMULADO');
      return ok(
        {
          reportId,
          issuedAt: daysFromNow(0).toISOString(),
          vehicle: db.vehicles.find((vehicle) => vehicle.id === id),
          records: db.records[id],
          chainHash: 'simulado-sin-valor',
          signature: 'simulado-sin-valor',
          verifyUrl: `https://autocheck.example/verify/${reportId}`,
        },
        201
      );
    }),
  ],
];

const checklists: Route[] = [
  [
    'POST',
    /^\/vehicles\/([^/]+)\/checklists$/,
    ofVehicle((vehicleId, { body }) => {
      const { type, engineCheck } = body as {
        type: MockChecklist['type'];
        trip?: Trip;
        engineCheck?: EngineCheck;
      };
      const powertrain = powertrainOf(vehicleId);
      const config = powertrainConfig[powertrain];
      if (type === 'TRIP') {
        if (!db.statuses[vehicleId].tripModeAllowed)
          return fail(409, 'TRIP_BLOCKED');
        const hot = config.asksEngine
          ? engineIsHot(vehicleId, engineCheck)
          : null;
        if (hot) return hot;
      }
      const coolants = coolantCodes(powertrain);
      const codes =
        type === 'TRIP'
          ? [...coolants, ...config.trip]
          : config.checklist.map(({ code }) => code);
      const id = newId('checklist');
      const steps = codes.map((code) => ({
        code,
        requiresColdEngine: coolants.includes(code),
      }));
      db.checklists[id] = {
        id,
        steps,
        vehicleId,
        type,
        unlocked: type === 'TRIP' ? coolants : [],
        answers: {},
      };
      return ok({ id, steps }, 201);
    }),
  ],
  [
    'POST',
    /^\/checklists\/([^/]+)\/steps\/([^/]+)\/unlock$/,
    ofChecklist((checklist, { params: [, code], body }) => {
      const hot = engineIsHot(checklist.vehicleId, body as EngineCheck);
      if (hot) return hot;
      checklist.unlocked.push(code);
      return DONE;
    }),
  ],
  [
    'PUT',
    /^\/checklists\/([^/]+)\/answers\/([^/]+)$/,
    ofChecklist((checklist, { params: [, code], body }) => {
      const answer = body as { result: StepResult; origin: ServiceOrigin };
      const step = checklist.steps.find((candidate) => candidate.code === code);
      const isLocked =
        step?.requiresColdEngine && !checklist.unlocked.includes(code);
      if (isLocked && answer.origin === 'SELF') return fail(409, 'ENGINE_HOT');
      checklist.answers[code] = answer;
      return DONE;
    }),
  ],
  [
    'POST',
    /^\/checklists\/([^/]+)\/complete$/,
    ofChecklist(({ vehicleId, type, steps, answers }) => {
      if (steps.some(({ code }) => !answers[code]))
        return fail(422, 'STEPS_PENDING');
      Object.entries(answers).forEach(([code, { result }]) => {
        const current = db.plans[vehicleId].find((part) => part.code === code);
        if (result === 'LOW') setPart(vehicleId, code, { status: 'WARNING' });
        else if (current && (current.consumption ?? 0) < 0.8)
          setPart(vehicleId, code, { status: 'OK' });
      });
      refreshStatus(vehicleId);
      if (type === 'PREVENTIVE')
        return ok({ status: db.statuses[vehicleId].status, recordId: null });
      const record = addRecord(vehicleId, {
        kind: 'TRIP_CERTIFICATE',
        date: dateIn(0),
        km: db.statuses[vehicleId].odometer?.km ?? 0,
        origin: 'SELF',
        workshop: null,
        notes: null,
        costCents: null,
        items: [],
        invoiceHash: null,
        voidedRecordId: null,
      });
      return ok({ status: db.statuses[vehicleId].status, recordId: record.id });
    }),
  ],
];

export const routes = [...auth, ...vehicles, ...passport, ...checklists];
