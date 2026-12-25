import React from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useVehicles } from '../../api/hooks';
import { AppBottomSheet, Button, Text } from '../../components';
import { es } from '../../i18n/es';
import { useActiveVehicle } from '../../store/activeVehicle';
import { theme } from '../../theme';
import { VehicleOption } from '../vehicle/VehicleOption';

const t = es.home;

interface VehicleSheetProps {
  visible: boolean;
  activeId: string;
  onClose: () => void;
}

export function VehicleSheet({
  visible,
  activeId,
  onClose,
}: VehicleSheetProps) {
  const { data: vehicles = [] } = useVehicles();
  const setVehicleId = useActiveVehicle((state) => state.setVehicleId);
  return (
    <AppBottomSheet
      visible={visible}
      title={`${t.myVehicles} (${vehicles.length})`}
      onClose={onClose}
    >
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.myVehicles}
        style={styles.list}
      >
        {vehicles.map((vehicle) => (
          <VehicleOption
            key={vehicle.id}
            vehicle={vehicle}
            selected={vehicle.id === activeId}
            onPress={() => {
              setVehicleId(vehicle.id);
              onClose();
            }}
          />
        ))}
      </View>
      <Text variant="caption">{t.myVehiclesText}</Text>
      <Button
        title={t.emptyAction}
        variant="outline"
        onPress={() => {
          onClose();
          router.push('/add-vehicle');
        }}
      />
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: theme.spacing.sm },
});
