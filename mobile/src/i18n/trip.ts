import { formatKm } from '../utils/format';

const bar = (value: number) => value.toFixed(1).replace('.', ',');

export const trip = {
  title: 'Prepara tu viaje',
  intro: 'Unos minutos antes de salir. Adaptamos los puntos a tu trayecto.',
  distance: '¿Qué distancia recorrerás, ida y vuelta?',
  distances: {
    SHORT: { title: 'Escapada', text: 'Menos de 250 km' },
    MEDIUM: { title: 'Medio', text: 'De 250 a 600 km' },
    LONG: { title: 'Largo', text: 'Más de 600 km' },
  },
  load: 'Ocupación y equipaje',
  loads: {
    LIGHT: { title: 'Coche ligero', text: '1-2 personas y maletero vacío' },
    FULL: { title: 'Coche cargado', text: '3-5 personas o maletero lleno' },
  },
  conditions: 'Condiciones',
  conditionOptions: [
    { value: 'DAY', label: 'De día y despejado' },
    { value: 'NIGHT', label: 'De noche o con lluvia' },
  ],
  oilOk: (km: number) =>
    `A tu aceite le quedan ${formatKm(km)}. Tienes margen para este viaje.`,
  oilTitle: 'El aceite no llega a este viaje',
  oilLow: (km: number) =>
    km > 0
      ? `Le quedan ${formatKm(km)}. Cámbialo antes de salir o sigue sabiendo que te pasarás.`
      : 'Ya ha pasado su límite. Cámbialo antes de salir.',
  oilRegister: 'Registrar cambio de aceite',
  start: 'Empezar revisión',
  startAnyway: 'Seguir de todas formas',
  points: 'Puntos antes de salir',
  coolantQuestion: (name: string) => `${name}: ¿cómo está el nivel?`,
  coolantOk: { title: 'Entre MÍN y MÁX', text: 'Nivel correcto.' },
  coolantLow: { title: 'Por debajo de MÍN', text: 'Falta líquido.' },
  coolantStop: 'No salgas todavía',
  coolantStopText:
    'Con poco refrigerante el motor puede calentarse en carretera. Rellénalo con el motor frío o ve a un taller. Después marca aquí el nivel correcto.',
  pressure: (front: number, rear: number) =>
    `Presión: ${bar(front)} bar delante y ${bar(rear)} bar detrás`,
  pressureGeneric:
    'Es orientativa. Manda la pegatina de la puerta o el libro de tu coche.',
  pressureBrand: 'Es la de tu modelo.',
  night: 'De noche o con lluvia: mira bien las luces y las escobillas.',
  progress: (done: number, total: number) => `${done} de ${total} verificados`,
  pending: 'Faltan puntos por verificar.',
  low: 'Resuelve lo que está en ámbar antes de salir.',
  finish: 'Guardar Revisión',
  doneTitle: 'Revisión completada',
  doneText:
    'Has marcado todos los puntos. La revisión ya está en tu Historial.',
  summary: 'Revisión de Salida',
  summaryKm: 'Kilómetros de salida',
  summaryTime: 'Hora',
  goodTrip: 'Buen viaje.',
  see: 'Ver en el Historial',
  blockedTitle: 'Modo Viaje bloqueado',
  blockedText: 'Hay algo vencido. Resuélvelo antes de preparar un viaje.',
  blockedPlan: 'Ver qué ha vencido',
} as const;
