/**
 * DECISIONES DE NEGOCIO QUE PUEDEN CAMBIAR (AutoCheck Mobile)
 *
 * Estan juntas aqui para que cambiar una sea tocar una linea, no buscarla por las
 * pantallas. Lo ya decidido por Luaz (25/12/2026) va en "decisions"; lo que falta
 * por confirmar, en "assumptions".
 * El verde de los botones, tambien supuesto, vive en src/theme/colors.ts (primaryDark).
 */
export const decisions = {
  /** Al servidor van solo los 5 primeros caracteres del bastidor. */
  vinFragmentLength: 5,
  /** El motor caliente frena el Modo Viaje entero y, en la preventiva, solo estas piezas. */
  engineCheckInPreventive: 'COOLANT_ONLY',
  /** "Soy mecanico" deja pasar, pero tras estas ventanas de confirmacion. */
  mechanicOverrideConfirmations: 2,
  /** Con una espera en marcha, contestar otra cosa no la acorta. La guarda el servidor, por coche. */
  engineWaitSurvivesNewAnswer: true,
  /** La Revision de Salida guarda km estimados: no cuenta para comprobar el orden de los km. */
  tripKmCountForOrder: false,
  /** Los km y el uso se piden una vez: la calibracion inicial los enseña ya rellenos. */
  askKmAgainInInitialReview: false,
} as const;

export const assumptions = {
  /** En la preventiva, si la pieza la cambia el taller no se pregunta por el motor. */
  workshopSkipsEngineCheck: true,
  /** Opciones de carga del viaje: 2 como en Penpot (T-30 pide 3). */
  tripLoads: ['LIGHT', 'FULL'],
  /** "Buscar taller cercano" solo abre los mapas del movil, sin acuerdos con nadie. */
  findWorkshopOpensMaps: true,
  /** Con cualquier punto en ambar no se guarda la Revision de Salida. */
  tripNeedsAllOk: true,
} as const;

/** Supuestos con numeros o listas. */
export const approximations = {
  /** "Reciente" y "hace ~1 año" en la calibracion inicial: meses que se mandan. */
  recentMonths: 3,
  aYearMonths: 12,
  /** Km que se comparan con los que le quedan al aceite. En el largo, el minimo, como en Penpot. */
  tripKm: { SHORT: 250, MEDIUM: 600, LONG: 600 },
} as const;

/** Minutos que se mandan segun lo que contesta el usuario. Cuanto hay que esperar lo dice el servidor. */
export const engineOffOptions = [
  { value: 'COLD', minutes: 125 },
  { value: 'HOUR', minutes: 60 },
  { value: 'JUST_NOW', minutes: 0 },
] as const;
