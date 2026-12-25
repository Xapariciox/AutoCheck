import type { Checklist, ServiceOrigin, StepResult, User } from '../types';
import {
  mockNotifications,
  mockPlans,
  mockRecords,
  mockStatuses,
  mockUser,
  mockVehicles,
} from './data';

export interface MockChecklist extends Checklist {
  vehicleId: string;
  type: 'PREVENTIVE' | 'TRIP';
  unlocked: string[];
  answers: Record<string, { result: StepResult; origin: ServiceOrigin }>;
}

const initial = () => ({
  user: mockUser as User,
  vehicles: mockVehicles(),
  statuses: mockStatuses(),
  plans: mockPlans(),
  records: mockRecords(),
  notifications: mockNotifications(),
  /** Coches con el plan calculado. Los de ejemplo lo llevan escrito a mano. */
  calculatedPlans: {} as Record<string, boolean>,
  checklists: {} as Record<string, MockChecklist>,
  nextId: 100,
  /** Hora de desbloqueo del motor de cada coche: la guarda el servidor, no el movil. */
  engineUnlocksAt: {} as Record<string, number>,
  /** Reloj del servidor, aparte del reloj del movil. */
  clock: () => Date.now(),
  /** Finge que no hay internet, para ver el guardado sin conexion. */
  offline: false,
});

/** Lo que "sabe" el servidor simulado. Se pierde al cerrar la app. */
export let db = initial();

export function resetMock(empty = false) {
  db = initial();
  if (empty)
    Object.assign(db, {
      vehicles: [],
      statuses: {},
      plans: {},
      records: {},
      notifications: [],
    });
}

/**
 * Deja al simulador con los datos de esta cuenta. Los coches de ejemplo son solo de Carlos:
 * cualquier otra empieza con el garaje vacio, como una cuenta nueva de verdad.
 */
export function openAccount(user: Pick<User, 'name' | 'email'>) {
  if (user.email === db.user.email) return;
  const isExample = user.email === mockUser.email;
  resetMock(!isExample);
  if (!isExample) db.user = { ...mockUser, ...user, id: `user-${user.email}` };
}

export const newId = (prefix: string) => {
  db.nextId += 1;
  return `${prefix}-${db.nextId}`;
};
