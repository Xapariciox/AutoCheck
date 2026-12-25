import type { HealthItem, LegalDeadline } from '../api/types';
import { formatDate } from '../utils/date';
import { formatKm } from '../utils/format';

const days = (count: number) => (count === 1 ? '1 día' : `${count} días`);

/** Lo que falta para el cambio, con lo que haya mandado el servidor. */
export const dueText = ({
  status,
  remainingKm,
  remainingDays,
  intervalKm,
  intervalMonths,
}: HealthItem) => {
  const isOverdue = (remainingKm ?? 0) < 0 || (remainingDays ?? 0) < 0;
  // Pasada de fecha pero no de km (o al reves): solo se dice lo que se ha pasado
  const counts = (left: number | null): left is number =>
    left !== null && (!isOverdue || left < 0);
  const parts = [
    counts(remainingKm) && formatKm(Math.abs(remainingKm)),
    counts(remainingDays) && days(Math.abs(remainingDays)),
  ].filter(Boolean);
  if (parts.length === 0) {
    // En ambar o rojo sin cifras: lo ha marcado una inspeccion, no el paso de los km
    if (status === 'WARNING' || status === 'CRITICAL')
      return 'Nivel bajo o en mal estado: revísalo';
    return intervalKm !== null || intervalMonths !== null
      ? 'Falta saber su último cambio'
      : 'Según fabricante';
  }
  return isOverdue
    ? `Pasado por ${parts.join(' o ')}`
    : `Quedan ${parts.join(' o ')}`;
};

const deadlineName = { ITV: 'ITV', INSURANCE: 'Seguro' };
export const deadlineText = ({ type, daysLeft }: LegalDeadline) =>
  daysLeft < 0
    ? `${deadlineName[type]} caducada hace ${days(-daysLeft)}`.replace(
        'Seguro caducada',
        'Seguro caducado'
      )
    : `${deadlineName[type]} en ${days(daysLeft)}`;

export const home = {
  hello: (name: string) => `Hola, ${name}`,
  helloAnonymous: 'Hola',
  subtitle: 'Estado general de tu vehículo',
  firstSteps: 'Primeros pasos con tu vehículo',
  urgent: 'Atención preventiva urgente',
  noVehicle: 'Aún no tienes ningún vehículo vinculado',
  quickActions: 'Acciones rápidas',
  lockedByVehicle: 'Primero, tu coche',
  notifications: (unread: number) =>
    unread > 0 ? `Notificaciones, ${unread} sin leer` : 'Notificaciones',
  carImage: 'Dibujo de tu coche',
  needsKm: 'Registra tu kilometraje para activar el diagnóstico y los avisos.',
  reviewTitle: 'Revisión Inicial Pendiente',
  reviewText: 'Cuéntanos los últimos cambios para activar el semáforo.',
  next: (name: string, due: string) => `${name}: ${due.toLowerCase()}`,
  noPlan: 'Consumibles al día',
  noDataTitle: 'Aún no sabemos cómo está',
  noDataText:
    'Apunta el último cambio de alguna pieza para activar el semáforo.',
  critical: (count: number) =>
    count === 1
      ? '1 pieza vencida. Revísala antes de circular.'
      : `${count} piezas vencidas. Revísalas antes de circular.`,
  kmDue: 'Toca confirmar los km',
  kmTile: 'Calibrar Km',
  kmTileText: 'Ajuste en 5 segundos',
  checklistTile: 'Checklist Seguro',
  checklistTileText: 'Inspección guiada',
  tripTile: 'Modo Viaje',
  tripTileText: 'Revisión en 3 min',
  tripLocked: 'Bloqueado por seguridad',
  lockedByKm: 'Primero, los km',
  lockedByReview: 'Primero, la revisión inicial',
  passportTile: 'Pasaporte Digital',
  passportTileText: 'Historial registrado',
  workshop: 'Buscar taller cercano',
  myVehicles: 'Mis vehículos',
  myVehiclesText:
    'Cada coche conserva su historial y su calibración por separado.',
  thirdParty: 'De terceros',
  own: 'Propio',
  emptyTitle: '¡Comienza vinculando tu coche!',
  emptyText:
    'Tendrás su Plan de Salud, los avisos de ITV y seguro y su historial.',
  emptyAction: '+ Añadir vehículo',
} as const;

export const plan = {
  title: 'Plan de Salud',
  subtitle: (km: number, average: number) =>
    `Calculado para ${formatKm(km)} · ${average} km/día`,
  summary: {
    OK: { title: 'Todo al día', text: 'Tienes tiempo de sobra.' },
    WARNING: {
      title: 'Conviene planificar una revisión',
      text: 'Hay puntos cerca de su límite.',
    },
    CRITICAL: {
      title: 'Debes visitar un taller',
      text: 'Hay puntos fuera de su límite. Evita circular hasta revisarlos.',
    },
    PENDING: {
      title: 'Falta la revisión inicial',
      text: 'Sin los últimos cambios no podemos calcular tu plan.',
    },
  },
  noDataTitle: 'Faltan datos',
  noDataText: 'Toca una pieza y apunta su último cambio.',
  used: (percent: number) => `${percent} % usado`,
  pill: {
    OK: 'Al día',
    WARNING: 'Pronto',
    CRITICAL: 'Urgente',
    PENDING: 'Sin datos',
  },
  unknown: 'Según fabricante',
  legal: 'ITV y seguro',
  startReview: 'Hacer la revisión inicial',
  disclaimer: 'Aviso preventivo. No sustituye la revisión de un taller.',
  open: 'Ver detalle',
  register: 'Registrar cambio',
  lastChange: 'Último cambio',
  nextChange: 'Próximo cambio',
  interval: 'Intervalo',
  noData: 'Sin datos',
  source: {
    BRAND: 'Intervalo de la marca de tu coche.',
    ENGINE: 'Intervalo habitual para tu tipo de motor.',
    USER: 'Intervalo que has puesto tú.',
  },
  noInterval:
    'No tenemos un intervalo fiable para esta pieza. Mira el libro de mantenimiento de tu coche y ponlo aquí.',
  custom: 'Poner mi propio intervalo',
  customText: 'Úsalo si tu taller o el libro del coche dicen otra cosa.',
  everyKm: 'Cada cuántos km',
  everyMonths: 'Cada cuántos meses',
  saveInterval: 'Guardar intervalo',
  resetInterval: 'Volver al de serie',
  intervalSaved: 'Intervalo guardado.',
  intervalEmpty: 'Escribe al menos los km o los meses.',
  notFound: 'No encontramos esta pieza en tu plan.',
  intervalText: (km: number | null, months: number | null) =>
    [km !== null && formatKm(km), months !== null && `${months} meses`]
      .filter(Boolean)
      .join(' o ') || 'Según fabricante',
  changeText: (km: number | null, date: string | null) =>
    [km !== null && formatKm(km), date !== null && formatDate(date)]
      .filter(Boolean)
      .join(' · ') || 'Sin datos',
} as const;

export const review = {
  title: 'Calibra tu vehículo',
  subtitle: 'Es el punto de partida para calcular tus mantenimientos.',
  progress: (done: number, total: number) => `${done} de ${total} respondidas`,
  km: 'Kilómetros y uso',
  kmText: (km: number, average: number) =>
    `${formatKm(km)} · ${average} km/día`,
  question: '¿Cuándo se cambió por última vez?',
  options: [
    { value: 'RECENT', label: 'Hace menos de 6 meses' },
    { value: 'YEAR', label: 'Hace 1 año' },
    { value: 'EXACT', label: 'Sé la fecha o los km' },
    { value: 'UNKNOWN', label: 'No lo sé' },
  ],
  date: 'Fecha del cambio (DD/MM/AAAA)',
  kmChange: 'Km del cambio',
  exactMissing: 'Escribe la fecha, los km o las dos cosas.',
  dateInvalid: 'Escribe una fecha que exista, como 12/11/2026.',
  dateFuture: 'La fecha no puede ser futura.',
  kmTooHigh: 'No puede tener más kilómetros que el coche hoy.',
  answerAll: 'Responde a todas. Si no te acuerdas, elige «No lo sé».',
  rest: 'El resto de piezas empieza sin fecha. Podrás apuntarla cuando la sepas.',
  submit: 'Generar Plan de Salud',
} as const;
