import React from 'react';
import { router } from 'expo-router';
import type { Vehicle, VehicleStatus } from '../../api/types';
import { StatusCard } from '../../components';
import { es } from '../../i18n/es';
import { deadlineText, dueText } from '../../i18n/health';
import { partName } from '../../i18n/parts';

const t = es.home;

/** La tarjeta grande de Inicio: dice que hay que hacer ahora. */
export function HomeStatus({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  if (status.needsOdometer) {
    return (
      <StatusCard
        status="PENDING"
        subtitle={t.needsKm}
        onPress={() => router.push('/calibrate-km')}
      />
    );
  }
  if (status.needsInitialReview) {
    return (
      <StatusCard
        status="WARNING"
        title={t.reviewTitle}
        subtitle={t.reviewText}
        onPress={() => router.push('/initial-review')}
      />
    );
  }
  if (status.status === 'PENDING') {
    return (
      <StatusCard
        status="PENDING"
        title={t.noDataTitle}
        subtitle={t.noDataText}
        onPress={() => router.push('/health-plan')}
      />
    );
  }
  const { mostUrgent, criticalItems, deadlines } = status;
  const lines =
    status.status === 'CRITICAL'
      ? [
          criticalItems > 0 && t.critical(criticalItems),
          // Tambien puede estar en rojo por la ITV o el seguro
          ...deadlines
            .filter((deadline) => deadline.status === 'CRITICAL')
            .map(deadlineText),
        ].filter(Boolean)
      : [
          mostUrgent &&
            t.next(
              partName(mostUrgent.code, vehicle.powertrain),
              dueText(mostUrgent)
            ),
          ...deadlines
            .filter((deadline) => deadline.status !== 'OK')
            .map(deadlineText),
        ].filter(Boolean);
  return (
    <StatusCard
      status={status.status}
      subtitle={lines.join(' · ') || t.noPlan}
      onPress={() => router.push('/health-plan')}
    />
  );
}
