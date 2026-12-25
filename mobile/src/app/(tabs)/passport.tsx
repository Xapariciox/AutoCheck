import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FileDown } from 'lucide-react-native';
import { endpoints } from '../../api/endpoints';
import { queryKeys, usePassport } from '../../api/hooks';
import type { Vehicle, VehicleStatus } from '../../api/types';
import {
  Button,
  Card,
  LicensePlateBadge,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  StatusPill,
  Text,
} from '../../components';
import { VehicleSheet } from '../../features/home/VehicleSheet';
import { RecordCard } from '../../features/records/RecordCard';
import { VehicleGate } from '../../features/shell/VehicleGate';
import { CarImage } from '../../features/vehicle/CarImage';
import { es } from '../../i18n/es';
import { theme } from '../../theme';
import { formatKm } from '../../utils/format';

const t = es.passport;

function Passport({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  const [showVehicles, setShowVehicles] = useState(false);
  const passport = usePassport(vehicle.id);
  const verify = useQuery({
    queryKey: queryKeys.verify(vehicle.id),
    queryFn: () => endpoints.passport.verify(vehicle.id),
  });
  return (
    <>
      <Card style={{ gap: 12 }}>
        <Text variant="h2">{`${vehicle.brand} ${vehicle.model}`}</Text>
        <CarImage vehicleId={vehicle.id} brand={vehicle.brand} />
        <View style={styles.row}>
          <LicensePlateBadge
            plate={vehicle.plate}
            onPress={() => setShowVehicles(true)}
          />
          {status.odometer && (
            <Text mono style={styles.km}>
              {formatKm(status.odometer.km)}
            </Text>
          )}
        </View>
        <StatusPill label={t.book} tone="success" />
      </Card>
      <QueryGate queries={[passport, verify]}>
        {() => {
          // Los corregidos siguen guardados, pero no cuentan como servicio
          const valid =
            passport.data?.filter((record) => !record.voidedByRecordId) ?? [];
          if (valid.length === 0) return <Notice text={t.empty} />;
          return (
            <>
              <Notice
                tone={verify.data?.valid ? 'success' : 'danger'}
                title={verify.data?.valid ? t.verified : t.broken}
                text={verify.data?.valid ? t.verifiedText : t.brokenText}
              />
              <Button
                title={t.export}
                Icon={FileDown}
                disabled={!verify.data?.valid}
                onPress={() => router.push('/passport-pdf')}
              />
              <Text variant="label" accessibilityRole="header">
                {`${t.timeline} · ${t.services(valid.length)}`}
              </Text>
              <View>
                {valid.map((record, index) => (
                  <View key={record.id} style={styles.step}>
                    <View aria-hidden style={styles.rail}>
                      <View style={styles.circle}>
                        <Text
                          allowFontScaling={false}
                          variant="label"
                          color={theme.colors.textInverse}
                        >
                          {index + 1}
                        </Text>
                      </View>
                      {index < valid.length - 1 && <View style={styles.line} />}
                    </View>
                    <View style={styles.record}>
                      <RecordCard
                        record={record}
                        powertrain={vehicle.powertrain}
                        onPress={() =>
                          router.push({
                            pathname: '/maintenance/[id]',
                            params: { id: record.id },
                          })
                        }
                      />
                    </View>
                  </View>
                ))}
              </View>
            </>
          );
        }}
      </QueryGate>
      <VehicleSheet
        visible={showVehicles}
        activeId={vehicle.id}
        onClose={() => setShowVehicles(false)}
      />
    </>
  );
}

export default function PassportRoute() {
  return (
    <Screen edges={['top']}>
      <ScreenHeader title={t.title} />
      <VehicleGate>
        {(vehicle, status) => (
          <Passport key={vehicle.id} vehicle={vehicle} status={status} />
        )}
      </VehicleGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  km: { fontWeight: theme.typography.fontWeight.bold },
  step: { flexDirection: 'row', gap: theme.spacing.sm },
  rail: { alignItems: 'center' },
  circle: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.primaryDark,
  },
  line: { flex: 1, width: 2, backgroundColor: theme.colors.border },
  record: { flex: 1, paddingBottom: theme.spacing.md },
});
