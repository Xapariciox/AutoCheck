import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveVehicle } from '../store/activeVehicle';
import { useSession } from '../store/session';
import { endpoints } from './endpoints';
import type { Powertrain, TripLoad } from './types';

/** Claves de cache en un solo sitio, para poder refrescar sin equivocarse de nombre. */
export const queryKeys = {
  me: ['me'] as const,
  notifications: ['notifications'] as const,
  catalog: (powertrain: Powertrain) => ['catalog', powertrain] as const,
  vehicles: ['vehicles'] as const,
  /** Todo lo de un coche cuelga de aqui: con refrescar esta clave se refresca entero. */
  vehicle: (vehicleId: string) => ['vehicle', vehicleId] as const,
  status: (vehicleId: string) => ['vehicle', vehicleId, 'status'] as const,
  healthPlan: (vehicleId: string) =>
    ['vehicle', vehicleId, 'health-plan'] as const,
  passport: (vehicleId: string) => ['vehicle', vehicleId, 'passport'] as const,
  verify: (vehicleId: string) => ['vehicle', vehicleId, 'verify'] as const,
  tirePressure: (vehicleId: string, load: TripLoad) =>
    ['vehicle', vehicleId, 'tire-pressure', load] as const,
};

/** El usuario. Al reabrir la app solo hay tokens, asi que se pide una vez y se guarda. */
export function useMe() {
  const user = useSession((state) => state.user);
  const setUser = useSession((state) => state.setUser);
  const query = useQuery({
    queryKey: queryKeys.me,
    queryFn: endpoints.me.get,
    enabled: !user,
  });
  useEffect(() => {
    if (query.data && !user) setUser(query.data);
  }, [query.data, user, setUser]);
  return user ?? query.data ?? null;
}

export const useVehicles = () =>
  useQuery({ queryKey: queryKeys.vehicles, queryFn: endpoints.vehicles.list });

/** El elegido por el usuario o, si no hay o ya no existe, el primero de la lista. */
export function useCurrentVehicle() {
  const vehicles = useVehicles();
  const vehicleId = useActiveVehicle((state) => state.vehicleId);
  const vehicle =
    vehicles.data?.find(({ id }) => id === vehicleId) ?? vehicles.data?.[0];
  return { ...vehicles, vehicle };
}

export const useVehicleStatus = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.status(vehicleId ?? ''),
    queryFn: () => endpoints.vehicles.status(vehicleId ?? ''),
    enabled: !!vehicleId,
  });

export const useHealthPlan = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.healthPlan(vehicleId ?? ''),
    queryFn: () => endpoints.vehicles.healthPlan(vehicleId ?? ''),
    enabled: !!vehicleId,
  });

export const usePassport = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: queryKeys.passport(vehicleId ?? ''),
    queryFn: () => endpoints.passport.list(vehicleId ?? ''),
    enabled: !!vehicleId,
  });

export const useNotifications = () =>
  useQuery({
    queryKey: queryKeys.notifications,
    queryFn: endpoints.me.notifications,
  });

export const useCatalog = (powertrain: Powertrain, enabled: boolean) =>
  useQuery({
    queryKey: queryKeys.catalog(powertrain),
    queryFn: () => endpoints.catalog.models(powertrain),
    enabled,
    staleTime: Infinity, // El catalogo no cambia mientras se usa la app
  });

/** Guardar algo de un coche cambia su semaforo, su plan y sus avisos: se vuelve a pedir todo. */
export function useVehicleMutation<Input, Output>(
  vehicleId: string,
  mutationFn: (input: Input) => Promise<Output>
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (result) =>
      // null: se ha quedado pendiente por falta de red, no hay nada nuevo que pedir
      result !== null &&
      Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.vehicle(vehicleId) }),
        client.invalidateQueries({ queryKey: queryKeys.notifications }),
      ]),
  });
}
