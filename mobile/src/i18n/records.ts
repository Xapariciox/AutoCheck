import type { Powertrain, ServiceRecord } from '../api/types';
import { formatDate } from '../utils/date';
import { formatKm } from '../utils/format';
import { partName } from './parts';

const euros = (cents: number) =>
  `${Math.floor(cents / 100)}${cents % 100 ? `,${String(cents % 100).padStart(2, '0')}` : ''} €`;

export const recordTitle = (
  { kind, items }: Pick<ServiceRecord, 'kind' | 'items'>,
  powertrain?: Powertrain
) => {
  if (kind === 'ITV') return 'ITV';
  if (kind === 'TRIP_CERTIFICATE') return 'Revisión de salida';
  const names = items.map(({ code, action }) =>
    action === 'REFILL'
      ? `${partName(code, powertrain)} (rellenado)`
      : partName(code, powertrain)
  );
  return names.join(' + ') || 'Mantenimiento';
};

export const records = {
  euros,
  newTitle: 'Nuevo registro',
  correctTitle: 'Corregir registro',
  correctText:
    'El registro anterior no se borra: queda marcado como corregido y enlazado con este.',
  origin: 'Origen del mantenimiento',
  originOptions: [
    { value: 'SELF', label: 'Propio' },
    { value: 'WORKSHOP', label: 'En taller' },
  ],
  originName: { SELF: 'Propio', WORKSHOP: 'Taller' },
  type: 'Tipo de mantenimiento',
  typeOptions: [
    { value: 'OIL', label: 'Aceite y filtros' },
    { value: 'BRAKES', label: 'Frenos' },
    { value: 'TIRES', label: 'Neumáticos' },
    { value: 'ITV', label: 'ITV' },
    { value: 'OTHER', label: 'Otra pieza' },
  ],
  part: '¿Qué pieza?',
  action: 'Qué se ha hecho',
  actionOptions: [
    { value: 'REPLACE', label: 'Cambio o revisión' },
    { value: 'REFILL', label: 'Rellenado' },
  ],
  quantity: 'Cantidad (opcional)',
  km: 'Kilometraje',
  date: 'Fecha (DD/MM/AAAA)',
  nextItv: 'Próxima ITV (DD/MM/AAAA)',
  cost: 'Coste (opcional)',
  workshop: 'Taller (opcional)',
  notes: 'Nota breve (opcional)',
  attach: 'Factura o ticket (opcional)',
  attachText:
    'Se guarda solo en tu móvil. Si lo pierdes o cambias de móvil, se pierde.',
  attachTip:
    'Sin factura se guarda igual, pero con ella tu historial tiene más respaldo.',
  camera: 'Cámara',
  gallery: 'Galería',
  pdf: 'PDF',
  removeAttachment: 'Quitar',
  cameraDenied:
    'Sin permiso no podemos abrir la cámara. Puedes darlo en los ajustes del móvil o elegir una foto de la galería.',
  attachError: 'No hemos podido adjuntar el archivo. Prueba con otro.',
  submit: 'Guardar en Historial',
  submitPart: 'Guardar cambio de pieza',
  errors: {
    type: 'Elige qué se ha hecho.',
    part: 'Elige la pieza.',
    date: 'Escribe una fecha que exista, como 12/11/2026.',
    dateFuture: 'La fecha no puede ser futura.',
    kmOrder: ({ date, km }: Pick<ServiceRecord, 'date' | 'km'>) =>
      `No encaja: el ${formatDate(date)} hay un registro con ${formatKm(km)}. Revisa los kilómetros o la fecha.`,
    nextItv: 'Escribe una fecha posterior a hoy.',
    cost: 'Escribe el importe así: 145 o 145,50.',
  },
  history: 'Historial',
  filters: [
    { value: 'ALL', label: 'Todo' },
    { value: 'MAINTENANCE', label: 'Mantenimiento' },
    { value: 'TRIP_CERTIFICATE', label: 'Modo Viaje' },
    { value: 'ITV', label: 'ITV' },
  ],
  filterLabel: 'Filtrar el historial',
  count: (total: number) => (total === 1 ? '1 registro' : `${total} registros`),
  emptyTitle: 'Tu historial empieza aquí',
  emptyText: 'Apunta el último cambio que recuerdes. No hace falta la factura.',
  emptyFilter: 'No hay registros de este tipo.',
  withInvoice: 'Factura en tu móvil',
  invoiceElsewhere: 'Con factura, pero no está en este móvil',
  noInvoice: 'Sin factura adjunta',
  corrected: 'Corregido',
  pending: 'Pendiente de enviar',
  rejected: 'Hay que corregirlo',
  detail: 'Detalle del registro',
  notFound: 'No encontramos este registro.',
  correctedBy: 'Este registro se corrigió después. Vale el nuevo.',
  corrects: 'Este registro corrige a otro anterior.',
  seeOther: 'Ver el otro registro',
  openFile: 'Abrir el archivo',
  included: 'Incluido en tu Pasaporte Digital',
  includedText:
    'Los registros no se borran. Si hay un error, puedes corregirlo y quedarán los dos.',
  correct: 'Corregir este registro',
} as const;

export const passport = {
  title: 'Pasaporte Digital',
  book: 'Libro de Mantenimiento Digital',
  verified: 'Historial registrado',
  verifiedText:
    'AutoCheck ha comprobado que ningún registro ha cambiado desde que se guardó.',
  broken: 'El historial no cuadra',
  brokenText:
    'Algún registro no coincide con lo que se guardó. No exportes el informe hasta revisarlo.',
  services: (total: number) =>
    total === 1 ? '1 servicio registrado' : `${total} servicios registrados`,
  timeline: 'Historial de mantenimientos',
  empty: 'Aún no hay registros. El informe necesita al menos uno.',
  export: 'Exportar informe en PDF',
  pdfTitle: 'Informe de mantenimiento AutoCheck',
  pdfIntro:
    'El informe se crea en tu móvil. Lleva un código QR para que quien lo reciba compare fechas y kilómetros con los que guarda AutoCheck.',
  pdfPrivacy:
    'Incluye la matrícula y el bastidor completo. Compártelo solo con quien tú quieras.',
  number: 'Informe n.º',
  issued: 'Emitido',
  records: 'Registros',
  create: 'Crear PDF y compartir',
  created: 'Informe creado.',
  createError: 'No hemos podido crear el PDF. Inténtalo de nuevo.',
  qr: 'Código QR para comprobar el informe',
  qrHelp: 'Escanéalo para comparar fechas y kilómetros',
} as const;
