/**
 * Tipos del contrato con el back (docs/CONTRATO_API.md de la ficha, version 2).
 * Si cambia el contrato, se cambia aqui y TypeScript avisa de que pantallas toca.
 */
export type Powertrain = 'GASOLINE' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';
export type UsageProfile = 'URBAN' | 'MIXED' | 'INTENSIVE';
/** Tres colores. PENDING no es un cuarto: significa "sin calibrar todavia". */
export type Status = 'PENDING' | 'OK' | 'WARNING' | 'CRITICAL';
export type Ownership = 'OWN' | 'THIRD_PARTY';

export interface User {
  id: string;
  name: string;
  email: string;
  authProvider: 'LOCAL' | 'GOOGLE';
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface Session extends Tokens {
  user: User;
}

export interface Vehicle {
  id: string;
  plate: string;
  /** Los 5 primeros caracteres. El bastidor completo no sale del movil. */
  vinFragment: string;
  brand: string;
  model: string;
  year: number;
  powertrain: Powertrain;
  ownership: Ownership;
  purchaseDate: string | null;
}

export interface OdometerEstimate {
  km: number;
  dailyAverage: number;
  lastReadingKm: number;
  lastReadingAt: string;
  nextCheckAt: string;
}

export interface OdometerReading {
  km: number;
  readAt: string;
  /** Solo la primera vez o si el usuario lo cambia. */
  usageProfile?: UsageProfile;
}

export interface OdometerReadingResult {
  /** Ya ajustada por el servidor con la lectura nueva. */
  estimate: OdometerEstimate;
  /** Lo andado de verdad frente a lo previsto. Nulo en la primera lectura. */
  comparison: {
    drivenKm: number;
    days: number;
    realDailyAverage: number;
    expectedKm: number;
    differenceKm: number;
  } | null;
}

export interface HealthItem {
  code: string;
  /** De donde sale el intervalo: la marca, el tipo de motor o el propio usuario. */
  source: 'BRAND' | 'ENGINE' | 'USER';
  status: Status;
  consumption: number | null;
  remainingKm: number | null;
  remainingDays: number | null;
  nextChangeKm: number | null;
  nextChangeDate: string | null;
  lastChangeKm: number | null;
  lastChangeDate: string | null;
  intervalKm: number | null;
  /** Sin km ni meses, la app pone "segun fabricante": no se inventa un intervalo. */
  intervalMonths: number | null;
}

export interface LegalDeadline {
  type: 'ITV' | 'INSURANCE';
  dueDate: string;
  status: Status;
  daysLeft: number;
}

/** Todo esto lo calcula el servidor. La app solo lo enseña. */
export interface VehicleStatus {
  status: Status;
  needsOdometer: boolean;
  needsInitialReview: boolean;
  odometer: OdometerEstimate | null;
  mostUrgent: HealthItem | null;
  deadlines: LegalDeadline[];
  /** Piezas en rojo, para el aviso de Inicio. */
  criticalItems: number;
  tripModeAllowed: boolean;
}

export type NewVehicle = Omit<Vehicle, 'id'>;

export interface CatalogModel {
  brand: string;
  model: string;
  yearFrom: number;
  yearTo: number | null;
}

/** Que se sabe del ultimo cambio de una pieza al empezar. */
export interface ConsumableStart {
  code: string;
  lastChangeKm: number | null;
  lastChangeDate: string | null;
  unknown: boolean;
}

export type TripDistance = 'SHORT' | 'MEDIUM' | 'LONG';
export type TripLoad = 'LIGHT' | 'FULL';
export interface Trip {
  distance: TripDistance;
  load: TripLoad;
  nightOrRain: boolean;
}

export interface EngineCheck {
  /**
   * Minutos que lleva apagado, nunca una hora: el reloj del movil puede ir mal. Nulo al
   * reintentar tras un ENGINE_HOT: el servidor usa la hora de desbloqueo que ya guardo.
   */
  minutesOff: number | null;
  mechanicOverride: boolean;
}

export type StepResult = 'OK' | 'LOW';
export type ServiceAction = 'REPLACE' | 'REFILL';
export type ServiceOrigin = 'SELF' | 'WORKSHOP';

export interface Checklist {
  id: string;
  steps: { code: string; requiresColdEngine: boolean }[];
}

export interface TirePressure {
  frontBar: number;
  rearBar: number;
  /** Verdadero si es un valor orientativo y no el del fabricante. */
  generic: boolean;
}

export interface ServiceRecord {
  id: string;
  kind: 'MAINTENANCE' | 'ITV' | 'TRIP_CERTIFICATE';
  date: string;
  km: number;
  origin: ServiceOrigin;
  workshop: string | null;
  notes: string | null;
  costCents: number | null;
  items: { code: string; action: ServiceAction; quantity: number | null }[];
  invoiceHash: string | null;
  hash: string;
  /** Este registro corrige a otro. */
  voidedRecordId: string | null;
  /** Otro registro corrigio a este. */
  voidedByRecordId: string | null;
}

export type NewServiceRecord = Omit<
  ServiceRecord,
  'id' | 'hash' | 'voidedByRecordId'
> & {
  /** Solo en la ITV. */
  nextDueDate?: string;
};

export interface PassportReport {
  reportId: string;
  issuedAt: string;
  vehicle: Vehicle;
  records: ServiceRecord[];
  chainHash: string;
  signature: string;
  verifyUrl: string;
}

export interface AppNotification {
  id: string;
  type: 'ITV' | 'INSURANCE' | 'ODOMETER' | 'TRIP' | 'HEALTH';
  vehicleId: string;
  dueDate: string | null;
  createdAt: string;
  read: boolean;
}
