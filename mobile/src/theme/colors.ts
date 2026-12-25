/**
 * ==============================================================================
 * DESIGN TOKENS: PALETA DE COLORES (AutoCheck Mobile)
 * ==============================================================================
 *
 * ¿QUE HAGO EN ESTE ARCHIVO?
 * Aqui centralizo todos los colores oficiales de la app movil.
 * En ninguna pantalla pongo colores hexadecimales sueltos a mano; todo lo saco
 * de este objeto para mantener coherencia en todo el proyecto.
 *
 * ¿COMO LO CONFIGURE?
 * Uso un objeto con "as const" para que TypeScript detecte cada color como un
 * tipo literal inmutable y me de autocompletado en el editor.
 *
 * Incluyo:
 * 1. Colores principales de marca (verde esmeralda AutoCheck).
 * 2. Secundarios para fondos oscuros y contrastes (azul pizarra).
 * 3. Los 4 estados oficiales del semaforo de salud vehicular (verde, amarillo, rojo, gris).
 * 4. Superficies, textos, bordes y estados de alerta.
 *
 * ¿CON QUIEN CONECTA?
 * - Lo exporto a traves de src/theme/index.ts.
 * - Lo consumo en Button, Card, Input, Text y en las pantallas de Login, Home y Vehiculos.
 *
 * ==============================================================================
 */

export const colors = {
  // 1. Marca principal (Verde Esmeralda AutoCheck)
  primary: '#00B050',
  // Blanco sobre #00B050 solo da 2,87 de contraste y T-45 pide 4,5.
  // Los botones y enlaces usan este verde mas oscuro (4,8). SUPUESTO: cambiarlo solo aqui.
  primaryDark: '#00843C',
  primaryLight: '#ECFDF5',

  // 2. Secundario y contraste (Azul Pizarra Oscuro)
  secondary: '#0F172A',
  secondaryLight: '#1E293B',

  // 3. Semaforo oficial de salud del vehiculo (4 estados)
  trafficLight: {
    green: {
      main: '#00B050',
      bg: '#ECFDF5',
      text: '#047857',
      label: 'Al día',
    },
    yellow: {
      main: '#F59E0B',
      bg: '#FFFBEB',
      text: '#92400E',
      label: 'Atención Próxima',
    },
    red: {
      main: '#EF4444',
      bg: '#FEF2F2',
      text: '#B91C1C',
      label: 'Mantenimiento vencido',
    },
    grey: {
      main: '#94A3B8',
      bg: '#F1F5F9',
      text: '#475569',
      label: 'Sin calibrar',
    },
  },

  // 4. Fondos y superficies
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',

  // 5. Textos
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',

  // 6. Bordes y divisores
  border: '#E2E8F0',
  borderFocus: '#00B050',

  // 7. Estados genericos de alerta
  error: '#DC2626',
  warning: '#F59E0B',
  success: '#00843C',
  info: '#0B57D0',

  // 7. Acentos por motor (guia, seccion 1). Solo para insignias, nunca para botones
  powertrain: {
    GASOLINE: { text: '#475569', bg: '#F1F5F9' },
    DIESEL: { text: '#0B57D0', bg: '#EFF6FF' },
    HYBRID: { text: '#0F766E', bg: '#F0FDFA' },
    ELECTRIC: { text: '#0369A1', bg: '#F0F9FF' },
  },

  // 8. Banda azul de la matricula europea
  euBlue: '#0B57D0',

  // 9. Fondo oscurecido detras de las hojas inferiores
  overlay: 'rgba(15, 23, 42, 0.5)',
} as const;

export type Colors = typeof colors;
