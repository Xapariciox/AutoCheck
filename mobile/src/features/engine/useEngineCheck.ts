import { useState } from 'react';
import { errorText } from '../../api/errorText';
import { toApiError } from '../../api/errors';
import type { EngineCheck } from '../../api/types';

/** Bloqueo que ha contestado el servidor. receivedAt solo sirve para la cuenta atras. */
export interface HotEngine {
  remainingMinutes: number;
  receivedAt: number;
  /** Manda una espera anterior: lo que se acaba de contestar no la acorta. */
  waitKept: boolean;
}

/**
 * MOTOR CALIENTE. Una sola logica para el Modo Viaje y para el refrigerante de la
 * inspeccion. Quien decide si se puede abrir es el servidor, y con su reloj: con la hora
 * del movil, un telefono atrasado haria pasar por frio un motor recien apagado.
 */
export function useEngineCheck(send: (check: EngineCheck) => Promise<void>) {
  const [hot, setHot] = useState<HotEngine | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const attempt = async (check: EngineCheck) => {
    setIsSending(true);
    setFailure(null);
    try {
      await send(check);
      setHot(null);
    } catch (error) {
      const { code, details } = toApiError(error);
      const { remainingMinutes, waitKept } = details;
      if (code === 'ENGINE_HOT' && typeof remainingMinutes === 'number') {
        setHot({
          remainingMinutes,
          receivedAt: Date.now(),
          waitKept: waitKept === true,
        });
      } else {
        setHot(null);
        setFailure(errorText(error));
      }
    } finally {
      setIsSending(false);
    }
  };

  return {
    isSending,
    failure,
    /** Nulo si no esta bloqueado. */
    hot,
    check: (minutesOff: number) =>
      attempt({ minutesOff, mechanicOverride: false }),
    retry: () => attempt({ minutesOff: null, mechanicOverride: false }),
    override: () => attempt({ minutesOff: null, mechanicOverride: true }),
    dismiss: () => setHot(null),
  };
}
