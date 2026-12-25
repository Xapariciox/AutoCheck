import { api } from './client';
import { withIdempotency } from './idempotency';
import type {
  AppNotification,
  CatalogModel,
  Checklist,
  ConsumableStart,
  EngineCheck,
  HealthItem,
  LegalDeadline,
  NewServiceRecord,
  NewVehicle,
  OdometerEstimate,
  OdometerReading,
  OdometerReadingResult,
  PassportReport,
  Powertrain,
  ServiceOrigin,
  ServiceRecord,
  Session,
  Status,
  StepResult,
  TirePressure,
  Trip,
  TripLoad,
  User,
  Vehicle,
  VehicleStatus,
} from './types';

const get = <T>(url: string, params?: Record<string, string>) =>
  api.get<T>(url, { params }).then((response) => response.data);
const post = <T>(url: string, body?: unknown, idempotencyKey?: string) =>
  api
    .post<T>(
      url,
      body,
      idempotencyKey ? withIdempotency(idempotencyKey) : undefined
    )
    .then((response) => response.data);
const put = <T>(url: string, body: unknown) =>
  api.put<T>(url, body).then((response) => response.data);

/** Una funcion por ruta del contrato. */
export const endpoints = {
  auth: {
    login: (body: { email: string; password: string }) =>
      post<Session>('/auth/login', body),
    register: (body: {
      name: string;
      email: string;
      password: string;
      gdprConsent: boolean;
    }) => post<Session>('/auth/register', body),
    forgotPassword: (email: string) =>
      post<void>('/auth/forgot-password', { email }),
    resetPassword: (body: { token: string; newPassword: string }) =>
      post<void>('/auth/reset-password', body),
    logout: (refreshToken: string) =>
      post<void>('/auth/logout', { refreshToken }),
  },
  me: {
    get: () => get<User>('/me'),
    update: (body: { name: string }) =>
      api.patch<User>('/me', body).then((response) => response.data),
    exportData: () => get<unknown>('/me/export'),
    remove: () => api.delete<void>('/me').then(() => undefined),
    notifications: () => get<AppNotification[]>('/me/notifications'),
    markRead: (id: string) => post<void>(`/me/notifications/${id}/read`),
  },
  catalog: {
    models: (powertrain: Powertrain) =>
      get<CatalogModel[]>('/catalog/models', { powertrain }),
  },
  vehicles: {
    list: () => get<Vehicle[]>('/vehicles'),
    create: (body: NewVehicle, key: string) =>
      post<Vehicle>('/vehicles', body, key),
    remove: (id: string) =>
      api.delete<void>(`/vehicles/${id}`).then(() => undefined),
    status: (id: string) => get<VehicleStatus>(`/vehicles/${id}/status`),
    estimate: (id: string) =>
      get<OdometerEstimate>(`/vehicles/${id}/odometer/estimate`),
    addReading: (id: string, body: OdometerReading, key: string) =>
      post<OdometerReadingResult>(`/vehicles/${id}/odometer`, body, key),
    startConsumables: (id: string, body: ConsumableStart[]) =>
      put<void>(`/vehicles/${id}/consumables`, body),
    healthPlan: (id: string) =>
      get<HealthItem[]>(`/vehicles/${id}/health-plan`),
    customInterval: (
      id: string,
      code: string,
      body: {
        customIntervalKm: number | null;
        customIntervalMonths: number | null;
      }
    ) =>
      api
        .patch<HealthItem>(`/vehicles/${id}/consumables/${code}`, body)
        .then((response) => response.data),
    setDeadlines: (
      id: string,
      body: Pick<LegalDeadline, 'type' | 'dueDate'>[]
    ) => put<LegalDeadline[]>(`/vehicles/${id}/legal-deadlines`, body),
    tirePressure: (id: string, load: TripLoad) =>
      get<TirePressure>(`/vehicles/${id}/tire-pressure`, { load }),
  },
  passport: {
    list: (vehicleId: string) =>
      get<ServiceRecord[]>(`/vehicles/${vehicleId}/passport`),
    add: (vehicleId: string, body: NewServiceRecord, key: string) =>
      post<ServiceRecord>(`/vehicles/${vehicleId}/passport`, body, key),
    verify: (vehicleId: string) =>
      get<{ valid: boolean; records: number }>(
        `/vehicles/${vehicleId}/passport/verify`
      ),
    report: (vehicleId: string, key: string) =>
      post<PassportReport>(`/vehicles/${vehicleId}/passport/reports`, {}, key),
  },
  checklists: {
    start: (
      vehicleId: string,
      body:
        | { type: 'PREVENTIVE' }
        | { type: 'TRIP'; trip: Trip; engineCheck?: EngineCheck },
      key: string
    ) => post<Checklist>(`/vehicles/${vehicleId}/checklists`, body, key),
    unlock: (id: string, code: string, engineCheck: EngineCheck) =>
      post<void>(`/checklists/${id}/steps/${code}/unlock`, engineCheck),
    answer: (
      id: string,
      code: string,
      body: { result: StepResult; origin: ServiceOrigin }
    ) => put<void>(`/checklists/${id}/answers/${code}`, body),
    complete: (id: string) =>
      post<{ status: Status; recordId: string | null }>(
        `/checklists/${id}/complete`
      ),
  },
};
