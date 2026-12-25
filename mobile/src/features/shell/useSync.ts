import { useEffect } from 'react';
import { AppState } from 'react-native';
import type { QueryClient } from '@tanstack/react-query';
import { endpoints } from '../../api/endpoints';
import { queryKeys } from '../../api/hooks';
import { useActiveVehicle } from '../../store/activeVehicle';
import { useAttachments } from '../../store/attachments';
import { useConnection } from '../../store/connection';
import { lastSeen } from '../../store/lastSeen';
import { useOutbox } from '../../store/outbox';
import { cleanSharedFiles } from '../../store/sharedFiles';
import { useSession } from '../../store/session';

const RETRY_MS = 30_000;
const PROBE_MS = 10_000;

/** Envia lo pendiente y vuelve a pedir los datos de los coches que han cambiado. */
export async function sendPending(client: QueryClient) {
  const changed = await useOutbox.getState().flush();
  changed.forEach(
    (id) => void client.invalidateQueries({ queryKey: queryKeys.vehicle(id) })
  );
}

/** Al abrir: primero lo guardado en el movil y despues la sesion, que es la que da paso. */
async function openApp(client: QueryClient) {
  await Promise.allSettled([
    useOutbox.getState().load(),
    useAttachments.getState().load(),
    useActiveVehicle.getState().load(),
    cleanSharedFiles(),
  ]);
  await useSession.getState().restore();
  await lastSeen.restore(client);
}

/**
 * SINCRONIZACION. Sin libreria que avise de la red, se prueba al abrir, al volver a la app
 * y cada 30 segundos mientras quede algo por enviar. Sin conexion se pregunta cada 10
 * segundos si ha vuelto, y entonces se envia lo pendiente y se refresca todo.
 */
export function useSync(client: QueryClient) {
  const status = useSession((state) => state.status);
  const connection = useConnection((state) => state.status);
  const hasPending = useOutbox((state) =>
    state.items.some((item) => !item.errorCode)
  );

  useEffect(() => {
    void openApp(client);
  }, [client]);

  useEffect(() => {
    if (status === 'signedOut') {
      // El siguiente usuario no debe ver datos del anterior
      client.clear();
      void lastSeen.forget();
    }
    return status === 'signedIn' ? lastSeen.watch(client) : undefined;
  }, [status, client]);

  useEffect(() => {
    if (status !== 'signedIn' || !hasPending) return undefined;
    void sendPending(client);
    const timer = setInterval(() => void sendPending(client), RETRY_MS);
    const listener = AppState.addEventListener('change', (next) => {
      if (next === 'active') void sendPending(client);
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [status, hasPending, client]);

  useEffect(() => {
    if (connection !== 'offline') return undefined;
    // La respuesta da igual: la capa de API apunta si se ha llegado al servidor
    const probe = () => void endpoints.me.get().catch(() => undefined);
    const timer = setInterval(probe, PROBE_MS);
    const listener = AppState.addEventListener('change', (next) => {
      if (next === 'active') probe();
    });
    return () => {
      clearInterval(timer);
      listener.remove();
    };
  }, [connection]);

  useEffect(() => {
    if (connection !== 'back' || status !== 'signedIn') return;
    void sendPending(client).then(() => client.invalidateQueries());
  }, [connection, status, client]);
}
