import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { CircleCheck } from 'lucide-react-native';
import type { Vehicle } from '../../api/types';
import { LicensePlateBadge, StatusPill, Text } from '../../components';
import { es } from '../../i18n/es';
import { usePrivateVehicle } from '../../store/privateVehicle';
import { theme } from '../../theme';
import { CarImage } from './CarImage';

/** Un coche de la lista: dibujo, matricula y de quien es. Tocarlo lo pone activo. */
export function VehicleOption({
  vehicle,
  selected,
  onPress,
}: {
  vehicle: Vehicle;
  selected: boolean;
  onPress: () => void;
}) {
  const { ownerName } = usePrivateVehicle(vehicle.id);
  const name = `${vehicle.brand} ${vehicle.model}`;
  const isOwn = vehicle.ownership === 'OWN';
  const owner = isOwn
    ? es.home.own
    : [es.home.thirdParty, ownerName].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity
      accessibilityRole="radio"
      accessibilityLabel={`${name}, ${vehicle.plate}, ${owner}`}
      aria-checked={selected}
      onPress={onPress}
      style={[styles.card, selected && styles.selected]}
    >
      <CarImage vehicleId={vehicle.id} small />
      <View style={styles.texts}>
        <Text style={styles.name}>{name}</Text>
        <LicensePlateBadge plate={vehicle.plate} size="sm" />
        <StatusPill label={owner} tone={isOwn ? 'success' : 'DIESEL'} />
      </View>
      {selected && (
        <CircleCheck aria-hidden size={24} color={theme.colors.primaryDark} />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.lg,
    backgroundColor: theme.colors.surface,
  },
  selected: {
    borderColor: theme.colors.primaryDark,
    backgroundColor: theme.colors.trafficLight.green.bg,
  },
  texts: { flex: 1, gap: theme.spacing.xs },
  name: { fontWeight: theme.typography.fontWeight.bold },
});
