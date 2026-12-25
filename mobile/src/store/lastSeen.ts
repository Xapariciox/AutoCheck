import {
  dehydrate,
  hydrate,
  type DehydratedState,
  type QueryClient,
} from '@tanstack/react-query';
import { deviceFiles } from './deviceFiles';
import { useSession } from './session';

/**
 * ULTIMO ESTADO VISTO. Permite abrir la app sin conexion con los datos de la ultima vez.
 * Solo coches y lo suyo; el bastidor completo nunca entra. Se borra al cerrar sesion.
 */
const FILE = 'ultimo-estado';
const SAVED_KEYS = ['vehicles', 'vehicle', 'notifications'];
const WAIT_MS = 1000;

interface LastSeen {
  userId: string;
  state: DehydratedState;
}

export const lastSeen = {
  restore: async (client: QueryClient) => {
    const saved = await deviceFiles.read<LastSeen | null>(FILE, null);
    if (!saved || saved.userId !== useSession.getState().user?.id) return;
    hydrate(client, saved.state);
    // Se enseña lo guardado, pero se vuelve a pedir: asi se sabe si hay conexion
    void client.invalidateQueries();
  },
  /** Guarda poco despues de cada cambio. Devuelve como dejar de hacerlo. */
  watch: (client: QueryClient) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const save = () => {
      timer = undefined;
      const userId = useSession.getState().user?.id;
      if (!userId) return;
      const state = dehydrate(client, {
        shouldDehydrateQuery: ({ queryKey, state: { status } }) =>
          status === 'success' && SAVED_KEYS.includes(String(queryKey[0])),
        shouldDehydrateMutation: () => false,
      });
      void deviceFiles.write(FILE, { userId, state } satisfies LastSeen);
    };
    const stop = client.getQueryCache().subscribe(({ type }) => {
      if (type === 'updated') timer ??= setTimeout(save, WAIT_MS);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  },
  forget: () => deviceFiles.remove(FILE),
};
