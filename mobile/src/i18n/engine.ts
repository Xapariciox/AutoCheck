export const engine = {
  title: 'Estado del motor',
  text: 'Antes de mirar el refrigerante necesitamos saber si el motor está frío.',
  coolantTitle: '¿Lleva 2 horas apagado?',
  coolantText:
    'Solo lo preguntamos en esta pieza, porque es la que quema. Las demás puedes revisarlas ya.',
  coolantOptions: {
    COLD: 'Sí, el motor está frío',
    JUST_NOW: 'No, o no estoy seguro',
  },
  question: '¿Cuánto lleva apagado?',
  options: {
    COLD: {
      title: 'Más de 2 horas o toda la noche',
      text: 'Motor frío: el circuito ya no tiene presión.',
    },
    HOUR: { title: 'Cerca de 1 hora', text: 'Todavía está caliente.' },
    JUST_NOW: {
      title: 'Encendido o recién apagado',
      text: 'El circuito está a presión y a más de 90 °C.',
    },
  },
  continue: 'Continuar',
  workshop: 'Lo ha revisado el taller',
  hotTitle: '¡Peligro de quemaduras!',
  hotSubtitle: 'No abras el tapón',
  hotText:
    'Con el motor caliente, abrir el vaso puede lanzar vapor y líquido hirviendo.',
  waitKept:
    'Antes se indicó que el motor de este coche estaba caliente. La espera sigue aunque ahora contestes otra cosa.',
  hotLeft: (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    const parts = [
      hours > 0 && `${hours} h`,
      (rest > 0 || hours === 0) && `${rest} min`,
    ];
    return `Podrás abrirlo en ${parts.filter(Boolean).join(' ')}`;
  },
  hotDone: 'Ya ha pasado el tiempo. Puedes continuar.',
  wait: 'Esperar a que enfríe',
  retry: 'Continuar, ya está frío',
  mechanic: 'Soy mecánico',
  confirm: [
    {
      title: '¿Seguro que eres mecánico?',
      text: 'Vas a saltarte la espera de 2 horas. El circuito puede seguir a más de 90 °C y con presión: abrirlo ahora puede causar quemaduras graves.',
      action: 'Soy mecánico, continuar',
    },
    {
      title: 'Última comprobación antes de abrir',
      text: 'Con el motor caliente, abrir el tapón puede expulsar vapor y líquido hirviendo.',
      action: 'Continuar igualmente',
    },
  ],
  confirmStep: (step: number, total: number) =>
    `Confirmación ${step} de ${total}`,
  accept: 'Entiendo el riesgo de quemadura y continúo bajo mi responsabilidad.',
  goBackAndWait: 'Volver y esperar',
  logged: 'Quedará anotado en esta revisión.',
  cancel: 'Cancelar',
} as const;

export const checklist = {
  title: 'Inspección Preventiva',
  progress: (done: number, total: number) => `${done} de ${total} revisados`,
  help: 'Mira cada punto y toca su botón. Toca el nombre para apuntar un cambio, su fecha y la factura.',
  zones: {
    HOOD: 'Bajo el capó',
    WHEELS: 'Neumáticos y frenos',
    CABIN: 'Cabina, luces y kit legal',
  },
  zonesElectric: { CABIN: 'Carga, luces y kit legal' },
  figure: {
    hood: 'Dibujo orientativo, visto de frente.',
    car: 'Dibujo orientativo. Los números son los de la lista.',
    adblue: 'El AdBlue no va aquí: su boca suele estar junto a la del gasoil.',
    photo: 'La foto de tu motor. Los números son los de la lista.',
  },
  photo: {
    title: 'Tu motor',
    mismatch:
      '¿No coincide con tu motor? Ponle una foto y coloca los números en su sitio.',
    add: 'Usar una foto de mi motor',
    edit: 'Cambiar la foto o los números',
    intro:
      'Haz una foto desde arriba, con el motor parado y frío. Después coloca encima el número de cada pieza.',
    tip: 'Con buena luz y sin que salga movida. Da igual que el motor esté sucio, mientras distingas las piezas.',
    optional:
      'Es opcional. Si no conoces tu motor, quédate con el dibujo o pide a tu mecánico que coloque los números.',
    lookTitle: 'Cómo reconocerla',
    private: 'La foto se queda en tu móvil. No se envía a nadie.',
    camera: 'Hacer foto',
    gallery: 'Elegir de la galería',
    failed: 'No hemos podido usar esa foto. Prueba con otra.',
    choose: 'Elige una pieza y toca dónde está en la foto',
    placed: (done: number, total: number) => `${done} de ${total} colocadas`,
    unsure:
      '¿No estás seguro? Déjala sin poner y míralo en el manual o en tu taller. No eches ningún líquido por intuición.',
    photoLabel: 'Foto de tu motor. Toca donde está la pieza elegida.',
    unplace: 'Quitar este número',
    change: 'Usar otra foto',
    remove: 'Quitar la foto',
    done: 'Listo',
  },
  unset: 'Sin revisar',
  ok: 'Correcto',
  low: 'Revisar',
  refill: 'Rellenar',
  toggleHint: 'Toca para cambiar entre correcto y a revisar',
  open: 'Apuntar cambio',
  closeForm: 'Cerrar',
  pieceSaved: 'Cambio guardado en tu Historial.',
  pieceQueued: 'Cambio guardado en tu móvil. Se enviará al volver la conexión.',
  finish: 'Finalizar y guardar diagnóstico',
  pending: (count: number) =>
    count === 1
      ? 'Falta 1 punto por revisar.'
      : `Faltan ${count} puntos por revisar.`,
  doneTitle: 'Diagnóstico guardado',
  doneOk: 'Todo está correcto. Tu Plan de Salud ya está al día.',
  doneStillDue:
    'Lo que has mirado está bien, pero tu Plan de Salud aún tiene cambios pendientes por kilómetros o fecha. Que tenga buen aspecto no quiere decir que no toque cambiarlo.',
  doneNoData:
    'Lo que has mirado está bien. Faltan datos del último cambio de algunas piezas: míralo en tu Plan de Salud.',
  doneLow: (count: number) =>
    count === 1
      ? 'Hay 1 punto que revisar. Ya sale en ámbar en tu Plan de Salud.'
      : `Hay ${count} puntos que revisar. Ya salen en ámbar en tu Plan de Salud.`,
  seePlan: 'Ver Plan de Salud',
} as const;
