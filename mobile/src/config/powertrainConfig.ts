import type { Powertrain } from '../api/types';

/**
 * PANTALLAS SEGUN EL MOTOR. Una sola pantalla para los cuatro: lo que cambia (piezas,
 * zonas, puntos del viaje) esta en esta tabla. Sale de la guia, apartado 3.
 */
export type Zone = 'HOOD' | 'WHEELS' | 'CABIN';

export interface Part {
  code: string;
  zone: Zone;
  /** Se puede desplegar para apuntar fecha, km y factura. */
  expandable: boolean;
  /** Circuito a presion: antes de abrirlo se pregunta por el motor. */
  coolant?: boolean;
  /** Ademas de cambiarse, se rellena. */
  refillable?: boolean;
}

const part = (code: string, zone: Zone, extra: Partial<Part> = {}): Part => ({
  code,
  zone,
  expandable: true,
  ...extra,
});

const COOLANT = part('COOLANT', 'HOOD', { coolant: true, refillable: true });
const BRAKE_FLUID = part('BRAKE_FLUID', 'HOOD', { refillable: true });
const WASHER = part('WASHER_FLUID', 'HOOD', { refillable: true });
const OIL = part('ENGINE_OIL', 'HOOD', { refillable: true });
const AIR_FILTER = part('AIR_FILTER', 'HOOD');
const SPARK_PLUGS = part('SPARK_PLUGS', 'HOOD');
const TIRES = part('TIRES', 'WHEELS');
const BRAKE_PADS = part('BRAKE_PADS', 'WHEELS');
const SHOCKS = part('SHOCK_ABSORBERS', 'WHEELS');
const LIGHTS = part('LIGHTS', 'CABIN', { expandable: false });
const WIPERS = part('WIPERS', 'CABIN');
const LEGAL_KIT = part('LEGAL_KIT', 'CABIN', { expandable: false });
const CABIN_FILTER = part('CABIN_FILTER', 'CABIN');

interface PowertrainConfig {
  /** Puntos de la inspeccion preventiva, en el orden de Penpot. */
  checklist: Part[];
  /** Piezas que tambien estan en el Plan de Salud, sin punto propio en la inspeccion. */
  planOnly: string[];
  /** Lo que se pregunta en la calibracion inicial; el resto va como "no lo se". */
  initialReview: string[];
  /** Puntos del Modo Viaje que marca el usuario, sin contar los refrigerantes. */
  trip: string[];
  /** Presion de mas en el eje trasero con el coche cargado (Penpot). */
  loadedExtraBar: number;
  /** Se pregunta por el motor caliente. En el electrico no. */
  asksEngine: boolean;
}

export const powertrainConfig: Record<Powertrain, PowertrainConfig> = {
  GASOLINE: {
    checklist: [
      OIL,
      COOLANT,
      BRAKE_FLUID,
      WASHER,
      AIR_FILTER,
      SPARK_PLUGS,
      TIRES,
      BRAKE_PADS,
      SHOCKS,
      LIGHTS,
      WIPERS,
      LEGAL_KIT,
      CABIN_FILTER,
    ],
    planOnly: ['BATTERY_12V', 'TIMING_BELT'],
    initialReview: ['ENGINE_OIL', 'BRAKE_PADS', 'TIRES'],
    trip: ['TIRES', 'WASHER_FLUID', 'LIGHTS', 'LEGAL_KIT'],
    loadedExtraBar: 0.3,
    asksEngine: true,
  },
  DIESEL: {
    checklist: [
      OIL,
      COOLANT,
      BRAKE_FLUID,
      WASHER,
      AIR_FILTER,
      part('FUEL_FILTER', 'HOOD'),
      part('ADBLUE', 'HOOD', { refillable: true }),
      TIRES,
      BRAKE_PADS,
      SHOCKS,
      LIGHTS,
      WIPERS,
      LEGAL_KIT,
      CABIN_FILTER,
    ],
    planOnly: ['BATTERY_12V', 'TIMING_BELT', 'PARTICULATE_FILTER'],
    initialReview: ['ENGINE_OIL', 'BRAKE_PADS', 'TIRES'],
    trip: ['TIRES', 'ADBLUE', 'WASHER_FLUID', 'LIGHTS', 'LEGAL_KIT'],
    loadedExtraBar: 0.3,
    asksEngine: true,
  },
  HYBRID: {
    checklist: [
      OIL,
      COOLANT,
      part('INVERTER_COOLANT', 'HOOD', { coolant: true, refillable: true }),
      BRAKE_FLUID,
      WASHER,
      AIR_FILTER,
      SPARK_PLUGS,
      TIRES,
      BRAKE_PADS,
      SHOCKS,
      LIGHTS,
      WIPERS,
      part('HV_BATTERY_VENT', 'CABIN'),
      LEGAL_KIT,
      CABIN_FILTER,
    ],
    planOnly: ['BATTERY_12V', 'TIMING_BELT'],
    initialReview: ['ENGINE_OIL', 'BRAKE_PADS', 'TIRES'],
    trip: ['TIRES', 'HV_BATTERY_VENT', 'WASHER_FLUID', 'LIGHTS', 'LEGAL_KIT'],
    loadedExtraBar: 0.3,
    asksEngine: true,
  },
  ELECTRIC: {
    checklist: [
      // Sin pregunta del motor: no hay circuito a 90 grados
      part('BATTERY_COOLANT', 'HOOD', { refillable: true }),
      BRAKE_FLUID,
      WASHER,
      { ...CABIN_FILTER, zone: 'HOOD' },
      TIRES,
      part('AXLE_ROTATION', 'WHEELS'),
      BRAKE_PADS,
      SHOCKS,
      part('CHARGE_PORT', 'CABIN', { expandable: false }),
      LIGHTS,
      LEGAL_KIT,
    ],
    planOnly: ['BATTERY_12V'],
    initialReview: ['BRAKE_FLUID', 'CABIN_FILTER', 'TIRES'],
    trip: ['TIRES', 'CHARGE_CABLE', 'LIGHTS', 'LEGAL_KIT'],
    loadedExtraBar: 0.4,
    asksEngine: false,
  },
};

/** Piezas con intervalo de cambio: las del Plan de Salud. Luces, kit y puerto no se gastan. */
export const planCodes = (powertrain: Powertrain) => {
  const { checklist, planOnly } = powertrainConfig[powertrain];
  return [
    ...checklist.filter((item) => item.expandable).map((item) => item.code),
    ...planOnly,
  ];
};

export const coolantCodes = (powertrain: Powertrain) =>
  powertrainConfig[powertrain].checklist
    .filter((item) => item.coolant)
    .map((item) => item.code);
