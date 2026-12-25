import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  BookCheck,
  CarFront,
  Gauge,
  ShieldCheck,
  Wrench,
} from 'lucide-react-native';
import {
  useCurrentVehicle,
  useMe,
  useNotifications,
  useVehicleStatus,
} from '../../api/hooks';
import {
  ActionTile,
  Button,
  KmBar,
  LicensePlateBadge,
  Screen,
  Text,
} from '../../components';
import { BrandLogo } from '../../features/auth/AuthHeader';
import { HomeStatus } from '../../features/home/HomeStatus';
import { openWorkshops } from '../../features/home/openWorkshops';
import { VehicleSheet } from '../../features/home/VehicleSheet';
import { PendingBanner } from '../../features/shell/PendingBanner';
import { VehicleGate } from '../../features/shell/VehicleGate';
import { CarImage } from '../../features/vehicle/CarImage';
import { es } from '../../i18n/es';
import { theme } from '../../theme';
import { todayIso } from '../../utils/date';

const t = es.home;

/** Sin coche no se puede hacer nada todavia, pero se enseña lo que habra. */
const LOCKED_ACTIONS = [
  { title: t.kmTile, Icon: Gauge },
  { title: t.checklistTile, Icon: ShieldCheck },
  { title: t.tripTile, Icon: CarFront },
  { title: t.passportTile, Icon: BookCheck },
];

export default function HomeRoute() {
  const [showVehicles, setShowVehicles] = useState(false);
  const firstName = useMe()?.name.split(' ')[0];
  const { vehicle, data: vehicles } = useCurrentVehicle();
  const hasNoCar = vehicles?.length === 0;
  const status = useVehicleStatus(vehicle?.id).data;
  const unread =
    useNotifications().data?.filter((notice) => !notice.read).length ?? 0;

  const isPending = status?.needsOdometer || status?.needsInitialReview;
  const isCritical = !isPending && status?.status === 'CRITICAL';
  const subtitle = hasNoCar
    ? t.noVehicle
    : isPending
      ? t.firstSteps
      : isCritical
        ? t.urgent
        : t.subtitle;

  const bell = (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={t.notifications(unread)}
      onPress={() => router.push('/notifications')}
      style={styles.bell}
    >
      <Bell aria-hidden size={24} color={theme.colors.textPrimary} />
      {unread > 0 && (
        <View aria-hidden style={styles.badge}>
          <Text
            allowFontScaling={false}
            variant="caption"
            style={styles.badgeText}
          >
            {unread}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <Screen edges={['top']}>
      {hasNoCar && (
        <View style={styles.brandRow}>
          <BrandLogo small />
          {bell}
        </View>
      )}
      <View style={styles.header}>
        <View style={styles.texts}>
          <Text variant="h1" accessibilityRole="header">
            {firstName ? t.hello(firstName) : t.helloAnonymous}
          </Text>
          <Text
            variant="label"
            color={isCritical ? theme.colors.error : undefined}
          >
            {subtitle}
          </Text>
        </View>
        <View style={styles.corner}>
          {!hasNoCar && bell}
          {vehicle && (
            <LicensePlateBadge
              plate={vehicle.plate}
              onPress={() => setShowVehicles(true)}
            />
          )}
        </View>
      </View>

      <PendingBanner />
      <VehicleGate>
        {(current, state) => {
          const kmDue =
            !!state.odometer && state.odometer.nextCheckAt <= todayIso();
          // Sin km no hay nada que calcular; sin revision inicial, no hay semaforo del que fiarse
          const lock = state.needsOdometer
            ? t.lockedByKm
            : state.needsInitialReview
              ? t.lockedByReview
              : null;
          const tripLock =
            lock ?? (state.tripModeAllowed ? null : t.tripLocked);
          return (
            <>
              <CarImage vehicleId={current.id} brand={current.brand} />
              <HomeStatus vehicle={current} status={state} />
              {state.odometer && (
                <KmBar
                  km={state.odometer.km}
                  dailyAverage={state.odometer.dailyAverage}
                  onAdjust={() => router.push('/calibrate-km')}
                />
              )}
              <View style={styles.tiles}>
                <ActionTile
                  title={t.kmTile}
                  subtitle={kmDue ? t.kmDue : t.kmTileText}
                  Icon={Gauge}
                  alert={kmDue || state.needsOdometer ? 'warning' : undefined}
                  onPress={() => router.push('/calibrate-km')}
                />
                <ActionTile
                  title={t.checklistTile}
                  subtitle={lock ?? t.checklistTileText}
                  Icon={ShieldCheck}
                  locked={!!lock}
                  alert={isCritical ? 'danger' : undefined}
                  onPress={() => router.push('/preventive')}
                />
                <ActionTile
                  title={t.tripTile}
                  subtitle={tripLock ?? t.tripTileText}
                  Icon={CarFront}
                  locked={!!tripLock}
                  onPress={() => router.push('/trip')}
                />
                <ActionTile
                  title={t.passportTile}
                  subtitle={t.passportTileText}
                  Icon={BookCheck}
                  onPress={() => router.push('/passport')}
                />
              </View>
              {isCritical && (
                <Button
                  title={t.workshop}
                  Icon={Wrench}
                  variant="danger"
                  onPress={() => void openWorkshops()}
                />
              )}
              <VehicleSheet
                visible={showVehicles}
                activeId={current.id}
                onClose={() => setShowVehicles(false)}
              />
            </>
          );
        }}
      </VehicleGate>
      {hasNoCar && (
        <>
          <Text variant="h3" accessibilityRole="header">
            {t.quickActions}
          </Text>
          <View style={styles.tiles}>
            {LOCKED_ACTIONS.map(({ title, Icon }) => (
              <ActionTile
                key={title}
                title={title}
                subtitle={t.lockedByVehicle}
                Icon={Icon}
                locked
                onPress={() => undefined}
              />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  corner: { alignItems: 'flex-end' },
  texts: { flex: 1, gap: theme.spacing.xxs },
  bell: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.warning,
  },
  badgeText: {
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeight.bold,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
});
