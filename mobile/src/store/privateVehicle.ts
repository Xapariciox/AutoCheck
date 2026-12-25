import { useQuery } from '@tanstack/react-query';
import { secureStorage } from './secureStorage';

export type Segment = 'COMPACT' | 'SEDAN' | 'SUV' | 'CITY';
export type OwnerRelation =
  'FAMILY' | 'PARTNER' | 'CLIENT' | 'COMPANY' | 'OTHER';

/** Lo del coche que NO sale del movil (contrato, apartado 2). Va al almacen cifrado. */
export interface PrivateVehicle {
  vin: string | null;
  segment: Segment | null;
  ownerName: string | null;
  ownerRelation: OwnerRelation | null;
  /** Huellas de los documentos guardados en este movil. */
  itvFile: string | null;
  insuranceFile: string | null;
  /** Foto de su motor y donde esta cada pieza, en tanto por uno de la foto. */
  engineFile: string | null;
  enginePoints: Partial<Record<string, readonly [number, number]>>;
}

const EMPTY: PrivateVehicle = {
  vin: null,
  segment: null,
  ownerName: null,
  ownerRelation: null,
  itvFile: null,
  insuranceFile: null,
  engineFile: null,
  enginePoints: {},
};
const keyFor = (vehicleId: string) => `autocheck.vehicle.${vehicleId}`;

export const privateVehicles = {
  read: async (vehicleId: string): Promise<PrivateVehicle> => {
    const raw = await secureStorage.get(keyFor(vehicleId));
    return raw
      ? { ...EMPTY, ...(JSON.parse(raw) as Partial<PrivateVehicle>) }
      : EMPTY;
  },
  write: (vehicleId: string, data: Partial<PrivateVehicle>) =>
    secureStorage.set(keyFor(vehicleId), JSON.stringify({ ...EMPTY, ...data })),
  remove: (vehicleId: string) => secureStorage.remove(keyFor(vehicleId)),
};

export const privateVehicleKey = (vehicleId: string) =>
  ['private-vehicle', vehicleId] as const;

export const usePrivateVehicle = (vehicleId: string | undefined) =>
  useQuery({
    queryKey: privateVehicleKey(vehicleId ?? ''),
    queryFn: () => privateVehicles.read(vehicleId ?? ''),
    enabled: !!vehicleId,
  }).data ?? EMPTY;
