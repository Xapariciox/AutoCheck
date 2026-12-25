import { create } from 'zustand';

interface ConnectionState {
  /** "back": acaba de volver. Dura unos segundos, lo justo para avisar. */
  status: 'online' | 'offline' | 'back';
  reached: () => void;
  lost: () => void;
  settle: () => void;
}

/**
 * CONEXION. Sin libreria de red: lo dice cada peticion, segun llegue o no al servidor.
 * Asi tambien se entera cuando hay wifi pero AutoCheck no responde.
 */
export const useConnection = create<ConnectionState>((set, get) => ({
  status: 'online',
  reached: () => {
    if (get().status === 'offline') set({ status: 'back' });
  },
  lost: () => {
    if (get().status !== 'offline') set({ status: 'offline' });
  },
  settle: () => {
    if (get().status === 'back') set({ status: 'online' });
  },
}));
