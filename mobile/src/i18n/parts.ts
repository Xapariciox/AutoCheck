import type { Powertrain } from '../api/types';

const names: Record<string, string> = {
  ENGINE_OIL: 'Aceite de motor y filtro',
  COOLANT: 'Líquido refrigerante',
  INVERTER_COOLANT: 'Refrigerante del inversor',
  BATTERY_COOLANT: 'Refrigerante de la batería',
  BRAKE_FLUID: 'Líquido de frenos',
  WASHER_FLUID: 'Líquido lavaparabrisas',
  AIR_FILTER: 'Filtro de aire del motor',
  FUEL_FILTER: 'Filtro de gasoil',
  ADBLUE: 'AdBlue',
  SPARK_PLUGS: 'Bujías de encendido',
  TIRES: 'Neumáticos',
  AXLE_ROTATION: 'Permutación de ejes',
  BRAKE_PADS: 'Pastillas y discos de freno',
  SHOCK_ABSORBERS: 'Amortiguadores',
  LIGHTS: 'Luces exteriores',
  WIPERS: 'Escobillas limpiaparabrisas',
  LEGAL_KIT: 'Kit legal DGT',
  CABIN_FILTER: 'Filtro de habitáculo',
  HV_BATTERY_VENT: 'Rejilla de la batería híbrida',
  CHARGE_PORT: 'Puerto de carga y conectores',
  CHARGE_CABLE: 'Cable de carga a bordo',
  BATTERY_12V: 'Batería de 12 V',
  TIMING_BELT: 'Correa de distribución',
  PARTICULATE_FILTER: 'Filtro de partículas',
};

/** Nombres que cambian segun el motor. */
const byPowertrain: Partial<Record<Powertrain, Record<string, string>>> = {
  DIESEL: { ENGINE_OIL: 'Aceite Low-SAPS y filtro' },
  HYBRID: { COOLANT: 'Refrigerante del motor' },
  ELECTRIC: {
    CABIN_FILTER: 'Filtro de habitáculo HEPA',
    LIGHTS: 'Alumbrado exterior LED',
  },
};

/** Si el servidor manda una pieza que la app no conoce, se enseña su codigo y no se rompe nada. */
export const partName = (code: string, powertrain?: Powertrain) =>
  (powertrain && byPowertrain[powertrain]?.[code]) ?? names[code] ?? code;

/** Que mirar en cada punto de la inspeccion. */
export const partHint: Record<string, string> = {
  ENGINE_OIL: 'Saca la varilla: el nivel debe quedar entre las dos marcas.',
  COOLANT: 'Mira el vaso transparente, sin abrirlo: entre MÍN y MÁX.',
  INVERTER_COOLANT:
    'Es el segundo vaso transparente: entre MÍN y MÁX, sin abrirlo.',
  BATTERY_COOLANT:
    'Vaso transparente del compartimento delantero: entre MÍN y MÁX.',
  BRAKE_FLUID: 'Nivel cerca de MÁX. Se cambia cada 2 años aunque esté lleno.',
  WASHER_FLUID: 'Depósito lleno, con líquido y no solo agua.',
  AIR_FILTER: 'Sin polvo ni hojas acumuladas.',
  FUEL_FILTER: 'Sin agua en el decantador.',
  ADBLUE: 'Sin aviso de reserva en el cuadro.',
  SPARK_PLUGS: 'Arranca bien y no da tirones.',
  TIRES:
    'Presión correcta y más de 3 mm de dibujo: prueba con una moneda de 1 €.',
  AXLE_ROTATION: 'Se cruzan los ejes cada 12.000-15.000 km.',
  BRAKE_PADS: 'Más de 3 mm de pastilla, sin óxido ni ruidos.',
  SHOCK_ABSORBERS: 'Secos, sin manchas de aceite.',
  LIGHTS: 'Cruce, freno e intermitentes, proyectados en una pared.',
  WIPERS: 'Limpian sin dejar rayas.',
  LEGAL_KIT: 'Baliza V-16 y chalecos en la cabina.',
  CABIN_FILTER: 'Sin malos olores ni poco caudal de aire.',
  HV_BATTERY_VENT: 'Nada tapa la rejilla bajo los asientos traseros.',
  CHARGE_PORT: 'Limpio, seco y sin marcas de calor.',
  CHARGE_CABLE: 'En el maletero y en buen estado.',
};

/** Como reconocer cada pieza bajo el capo, para quien no ha abierto uno nunca. */
export const partLook: Record<string, string> = {
  ENGINE_OIL:
    'Tapón encima del motor con el dibujo de una aceitera. La varilla está cerca y suele llevar una anilla amarilla o naranja.',
  COOLANT:
    'Vaso de plástico casi transparente, con marcas MÍN y MÁX y líquido de color. No abras el tapón en caliente.',
  INVERTER_COOLANT:
    'Otro vaso parecido, normalmente más pequeño, cerca de la caja de los cables naranjas. No toques esos cables.',
  BATTERY_COOLANT:
    'Vaso de plástico casi transparente, con marcas MÍN y MÁX. No toques los cables naranjas.',
  BRAKE_FLUID:
    'Depósito pequeño junto al parabrisas, casi siempre delante del conductor. En el tapón suele poner DOT 4.',
  WASHER_FLUID:
    'Tapón con el dibujo de un parabrisas y un chorro de agua. Muchas veces es azul.',
  AIR_FILTER:
    'Caja grande de plástico negro, de la que sale un tubo ancho hacia el motor.',
  SPARK_PLUGS:
    'Están metidas en el motor y casi siempre tapadas. Si no las ves, déjalas sin poner.',
  FUEL_FILTER:
    'Cartucho redondo con tubos finos. En muchos coches no está a la vista: si no lo ves, déjalo sin poner.',
  CABIN_FILTER:
    'Suele ir detrás de una tapa junto al parabrisas. En muchos coches está en la guantera: entonces, déjalo sin poner.',
};
