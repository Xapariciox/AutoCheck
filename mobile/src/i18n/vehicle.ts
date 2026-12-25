import type { OdometerReadingResult } from '../api/types';
import { formatKm } from '../utils/format';

export const vehicle = {
  title: 'Identifica tu vehículo',
  subtitle: 'Consulta tu permiso de circulación para vincular tu ficha técnica',
  titleMore: 'Añadir vehículo',
  subtitleMore: 'Registra un coche propio o de otra persona',
  ordinal: (count: number) => `${count}.º vehículo`,
  ownership: 'Titularidad del vehículo',
  ownershipOptions: [
    { value: 'OWN', label: 'Propio', description: 'A tu nombre' },
    {
      value: 'THIRD_PARTY',
      label: 'De terceros',
      description: 'Otra persona',
    },
  ],
  ownerTitle: 'Propietario',
  ownerPrivacy: 'Estos datos se quedan solo en tu móvil.',
  ownerName: 'Nombre del propietario',
  ownerExample: 'María López',
  relation: 'Relación con el propietario',
  relationOptions: [
    { value: 'FAMILY', label: 'Familiar' },
    { value: 'PARTNER', label: 'Pareja' },
    { value: 'CLIENT', label: 'Cliente' },
    { value: 'COMPANY', label: 'Empresa' },
    { value: 'OTHER', label: 'Otro' },
  ],
  permitTitle: 'Encuentra estos 3 campos en tu tarjeta verde',
  permitName: 'REINO DE ESPAÑA\nPERMISO DE CIRCULACIÓN',
  permitLeft:
    'C.1.1  TITULAR\nCARLOS MORALES\nD.1  MARCA / MODELO\nSEDÁN / BERLINA',
  permitRight:
    'F.1  MASA MÁX: 1710 kg\nP.1  CILINDRADA: 1330\nP.2  POTENCIA: 96,0 kW',
  box: 'Casilla',
  permitBoxes: [
    {
      box: 'A',
      name: 'Matrícula',
      printed: 'MATRÍCULA',
      example: '1234-BCD',
    },
    {
      box: 'E',
      name: 'Bastidor / VIN',
      printed: 'BASTIDOR / VIN',
      example: 'VF1JK0A0642189034',
    },
    {
      box: 'P.3',
      name: 'Combustible',
      printed: 'COMBUSTIBLE',
      example: 'GASOLINA',
    },
  ],
  plate: 'Matrícula · Casilla (A)',
  vin: 'Bastidor / VIN · Casilla (E)',
  vinHelp: '17 letras y números. No lleva I, O ni Q.',
  vinPrivacy:
    'El bastidor completo se guarda cifrado en tu móvil. A AutoCheck solo llegan los 5 primeros caracteres.',
  powertrain: 'Combustible · Casilla (P.3)',
  powertrainOptions: [
    { value: 'GASOLINE', label: 'Gasolina' },
    { value: 'DIESEL', label: 'Diésel' },
    { value: 'HYBRID', label: 'Híbrido' },
    { value: 'ELECTRIC', label: 'Eléctrico' },
  ],
  powertrainName: {
    GASOLINE: 'Gasolina',
    DIESEL: 'Diésel',
    HYBRID: 'Híbrido',
    ELECTRIC: 'Eléctrico',
  },
  modelTitle: 'Marca y modelo',
  brandHint: 'Sugerida por el bastidor. Cámbiala si no es.',
  yearHint: 'Año aproximado. Compruébalo en tu permiso.',
  brand: 'Marca',
  model: 'Modelo',
  year: 'Año',
  catalogAction: 'Elegir del catálogo',
  catalogTitle: 'Elige tu coche',
  catalogMissing:
    '¿No está el tuyo? Cierra esta lista y escribe la marca y el modelo.',
  today: 'hoy',
  segment: 'Tipo de carrocería (opcional)',
  segmentOptions: [
    { value: 'COMPACT', label: 'Compacto' },
    { value: 'SEDAN', label: 'Sedán' },
    { value: 'SUV', label: 'SUV' },
    { value: 'CITY', label: 'Urbano' },
  ],
  submit: 'Guardar y continuar',
  errors: {
    plate: 'Escribe 4 números y 3 letras, como 1234-BCD.',
    vin: 'Revisa el bastidor: son 17 caracteres, sin I, O ni Q.',
    powertrain: 'Elige el combustible.',
    brand: 'Escribe la marca.',
    model: 'Escribe el modelo.',
    year: 'Escribe un año válido.',
    ownerName: 'Escribe el nombre del propietario.',
    km: 'Escribe los kilómetros que marca el cuadro.',
  },
} as const;

export const odometer = {
  title: 'Calibrar odómetro',
  firstIntro: 'Con los kilómetros de hoy activamos el semáforo y los avisos.',
  reading: 'Lectura actual del cuadro de mandos',
  readingHelp: 'Mira el cuentakilómetros de tu coche.',
  usage: 'Uso habitual estimado',
  usageOptions: [
    {
      value: 'URBAN',
      title: 'Urbano / Bajo',
      description: '< 20 km/día',
    },
    { value: 'MIXED', title: 'Mixto / Diario', description: '~35 km/día' },
    {
      value: 'INTENSIVE',
      title: 'Autovía / Intensivo',
      description: '> 70 km/día',
    },
  ],
  nextTitle: 'No tendrás que apuntarlos cada día',
  nextText: 'AutoCheck los calcula y te pide confirmarlos cada 15-20 días.',
  firstSubmit: 'Guardar y activar semáforo',
  reminderIntro:
    'Compara lo que calcula AutoCheck con lo que marca tu coche. Con cada lectura afina más.',
  estimated: 'Lectura estimada por AutoCheck',
  average: (km: number) => `Media de ${km} km/día`,
  isCorrect: 'Es correcto',
  correct: 'Kilometraje real en el cuadro hoy',
  correctHelp: 'Si no coincide, escribe el que ves en el cuadro.',
  confirm: 'Confirmar calibración',
  doneTitle: 'Kilómetros al día',
  doneText: ({ comparison, estimate }: OdometerReadingResult) =>
    comparison
      ? `Has hecho ${formatKm(comparison.drivenKm)} en ${comparison.days} días; esperábamos ${formatKm(comparison.expectedKm)}. A partir de ahora calculamos con ${estimate.dailyAverage} km/día.`
      : `Calculamos con ${estimate.dailyAverage} km/día.`,
} as const;
