import React from 'react';
import { router } from 'expo-router';
import { Wrench } from 'lucide-react-native';
import { useHealthPlan } from '../api/hooks';
import type { Vehicle, VehicleStatus } from '../api/types';
import {
  Button,
  QueryGate,
  Screen,
  ScreenHeader,
  StatusCard,
  Text,
} from '../components';
import { HealthItemCard } from '../features/health/HealthItemCard';
import { openWorkshops } from '../features/home/openWorkshops';
import { goBack } from '../features/shell/goBack';
import { VehicleGate } from '../features/shell/VehicleGate';
import { es } from '../i18n/es';
import { deadlineText } from '../i18n/health';
import { formatDate } from '../utils/date';

const t = es.plan;

function Plan({
  vehicle,
  status,
}: {
  vehicle: Vehicle;
  status: VehicleStatus;
}) {
  const plan = useHealthPlan(vehicle.id);
  const isPending = status.needsOdometer || status.needsInitialReview;
  const summary =
    !isPending && status.status === 'PENDING'
      ? { title: t.noDataTitle, text: t.noDataText }
      : t.summary[isPending ? 'PENDING' : status.status];
  return (
    <>
      {status.odometer && (
        <Text variant="label">
          {t.subtitle(status.odometer.km, status.odometer.dailyAverage)}
        </Text>
      )}
      <StatusCard
        status={isPending ? 'PENDING' : status.status}
        title={summary.title}
        subtitle={summary.text}
      />
      {isPending ? (
        <Button
          title={t.startReview}
          onPress={() =>
            router.push(
              status.needsOdometer ? '/calibrate-km' : '/initial-review'
            )
          }
        />
      ) : (
        <QueryGate queries={[plan]}>
          {() => (
            <>
              {status.deadlines.map((deadline) => (
                <StatusCard
                  key={deadline.type}
                  status={deadline.status}
                  title={deadlineText(deadline)}
                  subtitle={formatDate(deadline.dueDate)}
                  onPress={() => router.push('/vehicle-docs')}
                />
              ))}
              {plan.data?.map((item) => (
                <HealthItemCard
                  key={item.code}
                  item={item}
                  powertrain={vehicle.powertrain}
                  onPress={() =>
                    router.push({
                      pathname: '/part/[code]',
                      params: { code: item.code },
                    })
                  }
                />
              ))}
            </>
          )}
        </QueryGate>
      )}
      {status.status === 'CRITICAL' && (
        <Button
          title={es.home.workshop}
          Icon={Wrench}
          variant="danger"
          onPress={() => void openWorkshops()}
        />
      )}
      <Text variant="caption">{t.disclaimer}</Text>
    </>
  );
}

export default function HealthPlanRoute() {
  return (
    <Screen>
      <ScreenHeader title={t.title} onBack={goBack} />
      <VehicleGate>
        {(vehicle, status) => <Plan vehicle={vehicle} status={status} />}
      </VehicleGate>
    </Screen>
  );
}
