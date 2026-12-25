import React from 'react';
import { router } from 'expo-router';
import { CarFront } from 'lucide-react-native';
import { useCurrentVehicle, useVehicleStatus } from '../../api/hooks';
import type { Vehicle, VehicleStatus } from '../../api/types';
import { EmptyState, QueryGate } from '../../components';
import { es } from '../../i18n/es';

interface VehicleGateProps {
  children: (vehicle: Vehicle, status: VehicleStatus) => React.ReactNode;
}

/** Para las pantallas de un coche: espera a tenerlo y, si no hay ninguno, invita a añadirlo. */
export function VehicleGate({ children }: VehicleGateProps) {
  const current = useCurrentVehicle();
  const status = useVehicleStatus(current.vehicle?.id);
  if (current.data?.length === 0) {
    return (
      <EmptyState
        Icon={CarFront}
        title={es.home.emptyTitle}
        text={es.home.emptyText}
        action={{
          title: es.home.emptyAction,
          onPress: () => router.push('/add-vehicle'),
        }}
      />
    );
  }
  return (
    <QueryGate queries={[current, status]}>
      {() =>
        current.vehicle && status.data && children(current.vehicle, status.data)
      }
    </QueryGate>
  );
}
