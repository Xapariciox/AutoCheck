import type { AppNotification } from '../api/types';

export const profile = {
  title: 'Mi perfil',
  edit: 'Cambiar nombre',
  name: 'Nombre y apellidos',
  save: 'Guardar',
  synced: 'Todo enviado',
  vehicles: 'Mis vehículos',
  docs: 'Ficha y documentación',
  storage: 'Archivos en este móvil',
  storageText: (count: number, bytes: number) =>
    count === 0
      ? 'No hay facturas ni documentos.'
      : `${count === 1 ? '1 archivo' : `${count} archivos`} · ${(bytes / 1_048_576).toFixed(1).replace('.', ',')} MB. No se suben a ningún sitio.`,
  preferences: 'Preferencias y sistema',
  reminders: 'Recordatorios',
  remindersText:
    'Te pedimos los kilómetros cada 15-20 días. La ITV avisa 30 días antes y el seguro, 45.',
  privacy: 'Legal y privacidad',
  legalPending: 'Los términos y la política de privacidad se publicarán aquí.',
  export: 'Exportar mis datos',
  exportText:
    'Un archivo con tu cuenta, tus coches y tu historial. Incluye el bastidor: compártelo con cuidado.',
  exportDone: 'Archivo creado.',
  exportError: 'No hemos podido crear el archivo. Inténtalo de nuevo.',
  signOutPending:
    'Tienes cambios sin enviar. Se quedan en este móvil y se enviarán cuando vuelvas a entrar.',
  signOutAnyway: 'Cerrar sesión igualmente',
  remove: 'Borrar cuenta',
  removeText:
    'Se borran tu cuenta, tus coches, su historial y los archivos de este móvil. No se puede deshacer.',
} as const;

export const deleteAccount = {
  title: 'Borrar cuenta',
  warning: 'Esto no se puede deshacer',
  warningText: 'Perderás el acceso a tu cuenta, a tus coches y a su historial.',
  before: 'Antes de seguir, guarda una copia',
  what: 'Qué pasa con tus datos',
  effects: [
    'Se cierra tu sesión.',
    'Tus coches dejan de aparecer en la app.',
    'Se borran de este móvil las fotos, los PDF y el bastidor.',
  ],
  word: 'BORRAR',
  confirm: 'Escribe BORRAR para confirmar',
  action: 'Borrar mi cuenta',
} as const;

export const docs = {
  title: 'Ficha y documentación',
  technical: 'Datos del vehículo',
  vin: 'Bastidor',
  vinMissing: 'No está en este móvil',
  engine: 'Motor',
  owner: 'Propietario',
  deadlines: { ITV: 'ITV', INSURANCE: 'Seguro' },
  dates: {
    ITV: 'Próxima ITV (DD/MM/AAAA)',
    INSURANCE: 'Vencimiento del seguro (DD/MM/AAAA)',
  },
  noDate: 'Sin fecha. Escríbela para que te avisemos.',
  advance: {
    ITV: 'Te avisamos 30 días antes.',
    INSURANCE: 'Te avisamos 45 días antes.',
  },
  file: { ITV: 'Informe de la ITV', INSURANCE: 'Póliza del seguro' },
  open: 'Abrir',
  save: 'Guardar fechas',
  saved: 'Fechas guardadas.',
  date: 'Escribe una fecha que exista, como 12/11/2026.',
  remove: 'Eliminar vehículo',
  removeText:
    'Se borran el coche, su historial y sus archivos de este móvil. No se puede deshacer.',
  removeConfirm: 'Sí, eliminar este vehículo',
} as const;

const inDays = (iso: string) => {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  return days < 0
    ? 'ha caducado'
    : days === 0
      ? 'vence hoy'
      : `en ${days === 1 ? '1 día' : `${days} días`}`;
};

export const notifications = {
  title: 'Notificaciones',
  filter: 'Filtrar avisos',
  all: (count: number) => `Todas (${count})`,
  unread: (count: number) => `No leídas (${count})`,
  markAll: 'Marcar leídas',
  isUnread: 'Sin leer',
  due: (date: string) => `Vence el ${date}`,
  kind: {
    ITV: 'Aviso 30 días',
    INSURANCE: 'Aviso 45 días',
    ODOMETER: 'Cada 15-20 días',
    TRIP: 'Modo Viaje',
    HEALTH: 'Plan de Salud',
  },
  emptyTitle: 'Sin avisos',
  emptyText: 'Aquí verás la ITV, el seguro y cuándo toca confirmar los km.',
  emptyUnread: 'No tienes avisos sin leer.',
  text: ({ type, dueDate }: AppNotification) =>
    ({
      ITV: `ITV${dueDate ? ` · ${inDays(dueDate)}` : ''}`,
      INSURANCE: `Seguro${dueDate ? ` · ${inDays(dueDate)}` : ''}`,
      ODOMETER: 'Toca confirmar los kilómetros',
      TRIP: 'Revisión de salida guardada',
      HEALTH: 'Un punto de tu Plan de Salud necesita atención',
    })[type],
} as const;
