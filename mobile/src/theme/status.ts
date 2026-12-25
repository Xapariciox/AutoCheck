import type { Status } from '../api/types';
import { colors } from './colors';

/** Une el estado que manda el servidor con su color. PENDING = sin calibrar todavia. */
export const trafficLightByStatus = {
  PENDING: colors.trafficLight.grey,
  OK: colors.trafficLight.green,
  WARNING: colors.trafficLight.yellow,
  CRITICAL: colors.trafficLight.red,
} as const satisfies Record<Status, unknown>;
