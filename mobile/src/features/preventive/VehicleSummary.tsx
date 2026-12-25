import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Vehicle } from '../../api/types';
import { Card, Text } from '../../components';
import { es } from '../../i18n/es';
import { usePrivateVehicle } from '../../store/privateVehicle';
import { theme } from '../../theme';
import { formatKm } from '../../utils/format';
import { CarImage } from '../vehicle/CarImage';

/** Que coche se esta mirando: el dibujo de su carroceria, la matricula, los km y el motor. */
export function VehicleSummary({
  vehicle,
  km,
}: {
  vehicle: Vehicle;
  km: number;
}) {
  const { segment } = usePrivateVehicle(vehicle.id);
  const body = es.vehicle.segmentOptions.find(({ value }) => value === segment);
  return (
    <Card style={styles.card}>
      <CarImage vehicleId={vehicle.id} small />
      <View style={styles.texts}>
        <Text
          variant="label"
          color={theme.colors.textPrimary}
          style={styles.title}
        >
          {`${vehicle.plate} · ${formatKm(km)}`}
        </Text>
        <Text variant="caption">
          {[body?.label, es.vehicle.powertrainName[vehicle.powertrain]]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.sm,
  },
  texts: { flex: 1, gap: theme.spacing.xxs },
  title: { fontWeight: theme.typography.fontWeight.semibold },
});
