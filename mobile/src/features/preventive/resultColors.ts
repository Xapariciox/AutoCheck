import type { StepResult } from '../../api/types';
import { theme } from '../../theme';

const { colors } = theme;

/** Color del numero de cada pieza, igual en el dibujo y en la lista. */
export const resultColors = (result: StepResult | undefined) => {
  if (result === 'OK')
    return { background: colors.primaryDark, text: colors.textInverse };
  if (result === 'LOW')
    return {
      background: colors.trafficLight.yellow.main,
      text: colors.textPrimary,
    };
  return { background: colors.secondary, text: colors.textInverse };
};
