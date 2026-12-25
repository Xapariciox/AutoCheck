import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import {
  BellOff,
  CarFront,
  Gauge,
  HeartPulse,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { endpoints } from '../api/endpoints';
import { errorText } from '../api/errorText';
import { queryKeys, useNotifications, useVehicles } from '../api/hooks';
import type { AppNotification } from '../api/types';
import {
  Card,
  ChipGroup,
  EmptyState,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  StatusPill,
  Text,
  TextLink,
  type PillTone,
} from '../components';
import { goBack } from '../features/shell/goBack';
import { es } from '../i18n/es';
import { useActiveVehicle } from '../store/activeVehicle';
import { theme } from '../theme';
import { formatDate, formatDateTime } from '../utils/date';

const t = es.notifications;
const DESTINATION: Record<AppNotification['type'], Href> = {
  ITV: '/vehicle-docs',
  INSURANCE: '/vehicle-docs',
  ODOMETER: '/calibrate-km',
  TRIP: '/history',
  HEALTH: '/health-plan',
};
const LOOK: Record<
  AppNotification['type'],
  { Icon: LucideIcon; tone: PillTone; color: string }
> = {
  ITV: {
    Icon: TriangleAlert,
    tone: 'warning',
    color: theme.colors.trafficLight.yellow.main,
  },
  INSURANCE: {
    Icon: ShieldCheck,
    tone: 'DIESEL',
    color: theme.colors.info,
  },
  ODOMETER: {
    Icon: Gauge,
    tone: 'success',
    color: theme.colors.primaryDark,
  },
  TRIP: { Icon: CarFront, tone: 'success', color: theme.colors.primaryDark },
  HEALTH: { Icon: HeartPulse, tone: 'danger', color: theme.colors.error },
};

export default function NotificationsRoute() {
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');
  const [failure, setFailure] = useState<string | null>(null);
  const query = useNotifications();
  const { data: vehicles = [] } = useVehicles();
  const client = useQueryClient();
  const setVehicleId = useActiveVehicle((state) => state.setVehicleId);

  const all = query.data ?? [];
  const unread = all.filter((notice) => !notice.read);
  const shown = filter === 'ALL' ? all : unread;

  const markRead = async (notices: AppNotification[]) => {
    setFailure(null);
    try {
      await Promise.all(notices.map(({ id }) => endpoints.me.markRead(id)));
    } catch (error) {
      setFailure(errorText(error));
    }
    await client.invalidateQueries({ queryKey: queryKeys.notifications });
  };
  const open = (notice: AppNotification) => {
    if (!notice.read) void markRead([notice]);
    setVehicleId(notice.vehicleId); // El aviso puede ser de otro coche
    router.push(DESTINATION[notice.type]);
  };

  return (
    <Screen>
      <ScreenHeader
        title={t.title}
        onBack={goBack}
        right={
          unread.length > 0 ? (
            <TextLink title={t.markAll} onPress={() => void markRead(unread)} />
          ) : undefined
        }
      />
      <QueryGate queries={[query]}>
        {() =>
          all.length === 0 ? (
            <EmptyState
              Icon={BellOff}
              title={t.emptyTitle}
              text={t.emptyText}
            />
          ) : (
            <>
              <ChipGroup
                label={t.filter}
                showLabel={false}
                options={[
                  { value: 'ALL', label: t.all(all.length) },
                  { value: 'UNREAD', label: t.unread(unread.length) },
                ]}
                value={filter}
                onChange={setFilter}
              />
              {failure && <Notice tone="danger" text={failure} />}
              {shown.length === 0 && (
                <Text variant="label">{t.emptyUnread}</Text>
              )}
              {shown.map((notice) => {
                const { Icon, tone, color } = LOOK[notice.type];
                const plate = vehicles.find(
                  ({ id }) => id === notice.vehicleId
                )?.plate;
                const details = [
                  plate,
                  notice.dueDate && t.due(formatDate(notice.dueDate)),
                ]
                  .filter(Boolean)
                  .join(' · ');
                const sentAt = formatDateTime(notice.createdAt);
                return (
                  <TouchableOpacity
                    key={notice.id}
                    accessibilityRole="button"
                    accessibilityLabel={[
                      t.text(notice),
                      details,
                      sentAt,
                      !notice.read && t.isUnread,
                    ]
                      .filter(Boolean)
                      .join('. ')}
                    onPress={() => open(notice)}
                  >
                    <Card
                      style={[
                        styles.card,
                        !notice.read && [styles.unread, { borderColor: color }],
                      ]}
                    >
                      <Icon aria-hidden size={24} color={color} />
                      <View style={styles.texts}>
                        <StatusPill label={t.kind[notice.type]} tone={tone} />
                        <Text style={styles.title}>{t.text(notice)}</Text>
                        {!!details && <Text variant="label">{details}</Text>}
                        <Text variant="caption">{sentAt}</Text>
                      </View>
                      {!notice.read && (
                        <View
                          aria-hidden
                          style={[styles.dot, { backgroundColor: color }]}
                        />
                      )}
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </>
          )
        }
      </QueryGate>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: theme.spacing.md },
  unread: { borderLeftWidth: 4 },
  texts: { flex: 1, gap: theme.spacing.xs },
  dot: { width: 10, height: 10, borderRadius: theme.radii.full },
  title: { fontWeight: theme.typography.fontWeight.semibold },
});
