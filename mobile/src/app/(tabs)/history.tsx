import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Clock, Plus } from 'lucide-react-native';
import { usePassport } from '../../api/hooks';
import type { Vehicle, VehicleStatus } from '../../api/types';
import {
  Button,
  ChipGroup,
  EmptyState,
  LicensePlateBadge,
  QueryGate,
  Screen,
  ScreenHeader,
  StatusCard,
  Text,
} from '../../components';
import { VehicleSheet } from '../../features/home/VehicleSheet';
import { RecordCard } from '../../features/records/RecordCard';
import { sendPending } from '../../features/shell/useSync';
import { VehicleGate } from '../../features/shell/VehicleGate';
import { es } from '../../i18n/es';
import { deadlineText } from '../../i18n/health';
import { useMyOutbox, useOutbox } from '../../store/outbox';
import { formatDate } from '../../utils/date';

const t = es.records;
type Filter = (typeof t.filters)[number]['value'];

function History({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [showVehicles, setShowVehicles] = useState(false);
  const passport = usePassport(vehicle.id);
  const waiting = useMyOutbox().filter((item) => item.vehicleId === vehicle.id);
  const isSending = useOutbox((state) => state.isSending);
  const client = useQueryClient();
  const add = () => router.push('/add-maintenance');

  return (
    <>
      <LicensePlateBadge
        plate={vehicle.plate}
        onPress={() => setShowVehicles(true)}
      />
      {status.deadlines.map((deadline) => (
        <StatusCard
          key={deadline.type}
          status={deadline.status}
          title={deadlineText(deadline)}
          subtitle={formatDate(deadline.dueDate)}
          onPress={() => router.push('/vehicle-docs')}
        />
      ))}
      {waiting.map(
        (item) =>
          item.kind === 'RECORD' && (
            <RecordCard
              key={item.key}
              record={item.body}
              powertrain={vehicle.powertrain}
              state={item.errorCode ? 'rejected' : 'pending'}
              onPress={() => router.push('/pending')}
            />
          )
      )}
      {waiting.some((item) => !item.errorCode) && (
        <Button
          title={es.outbox.sendNow}
          variant="outline"
          isLoading={isSending}
          onPress={() => void sendPending(client)}
        />
      )}
      <QueryGate queries={[passport]}>
        {() => {
          const all = passport.data ?? [];
          const shown = all.filter(
            ({ kind }) => filter === 'ALL' || kind === filter
          );
          if (all.length === 0) {
            return (
              <EmptyState
                Icon={Clock}
                title={t.emptyTitle}
                text={t.emptyText}
                action={{ title: t.newTitle, onPress: add }}
              />
            );
          }
          return (
            <>
              <ChipGroup
                label={t.filterLabel}
                showLabel={false}
                options={t.filters}
                value={filter}
                onChange={setFilter}
              />
              <Text variant="label">
                {shown.length > 0 ? t.count(shown.length) : t.emptyFilter}
              </Text>
              {shown.map((record) => (
                <RecordCard
                  key={record.id}
                  record={record}
                  powertrain={vehicle.powertrain}
                  state={record.voidedByRecordId ? 'corrected' : undefined}
                  onPress={() =>
                    router.push({
                      pathname: '/maintenance/[id]',
                      params: { id: record.id },
                    })
                  }
                />
              ))}
              <Button title={t.newTitle} Icon={Plus} onPress={add} />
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

export default function HistoryRoute() {
  return (
    <Screen edges={['top']}>
      <ScreenHeader title={t.history} />
      <VehicleGate>
        {(vehicle, status) => (
          <History key={vehicle.id} vehicle={vehicle} status={status} />
        )}
      </VehicleGate>
    </Screen>
  );
}
