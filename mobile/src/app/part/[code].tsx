import React, { useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { endpoints } from '../../api/endpoints';
import { errorText } from '../../api/errorText';
import { useHealthPlan, useVehicleMutation } from '../../api/hooks';
import type { HealthItem, Vehicle } from '../../api/types';
import {
  Button,
  Fact,
  Input,
  Notice,
  QueryGate,
  Screen,
  ScreenHeader,
  Section,
  StatusCard,
} from '../../components';
import { goBack } from '../../features/shell/goBack';
import { VehicleGate } from '../../features/shell/VehicleGate';
import { kmValue, maskKm, onlyDigits } from '../../features/vehicle/schemas';
import { es } from '../../i18n/es';
import { dueText } from '../../i18n/health';
import { partName } from '../../i18n/parts';

const t = es.plan;

function PartDetail({ item, vehicle }: { item: HealthItem; vehicle: Vehicle }) {
  const isCustom = item.source === 'USER';
  const [km, setKm] = useState(
    isCustom && item.intervalKm ? maskKm(String(item.intervalKm)) : ''
  );
  const [months, setMonths] = useState(
    isCustom && item.intervalMonths ? String(item.intervalMonths) : ''
  );
  const [message, setMessage] = useState<{
    tone: 'success' | 'danger';
    text: string;
  } | null>(null);
  const save = useVehicleMutation(
    vehicle.id,
    (interval: [number | null, number | null]) =>
      endpoints.vehicles.customInterval(vehicle.id, item.code, {
        customIntervalKm: interval[0],
        customIntervalMonths: interval[1],
      })
  );
  const submit = async (interval: [number | null, number | null]) => {
    try {
      await save.mutateAsync(interval);
      setMessage({ tone: 'success', text: t.intervalSaved });
    } catch (error) {
      setMessage({ tone: 'danger', text: errorText(error) });
    }
  };

  return (
    <>
      <StatusCard
        status={item.status}
        title={t.pill[item.status]}
        subtitle={dueText(item)}
      />
      <Section
        title={t.interval}
        description={
          item.intervalKm === null && item.intervalMonths === null
            ? t.noInterval
            : t.source[item.source]
        }
      >
        <Fact
          label={t.interval}
          value={t.intervalText(item.intervalKm, item.intervalMonths)}
        />
        <Fact
          label={t.lastChange}
          value={t.changeText(item.lastChangeKm, item.lastChangeDate)}
        />
        <Fact
          label={t.nextChange}
          value={t.changeText(item.nextChangeKm, item.nextChangeDate)}
        />
      </Section>
      <Button
        title={t.register}
        onPress={() =>
          router.push({
            pathname: '/add-maintenance',
            params: { code: item.code },
          })
        }
      />
      <Section title={t.custom} description={t.customText}>
        <View>
          <Input
            label={t.everyKm}
            value={km}
            onChangeText={(text) => setKm(maskKm(text))}
            suffix="km"
            keyboardType="number-pad"
            placeholder="15.000"
          />
          <Input
            label={t.everyMonths}
            value={months}
            onChangeText={(text) => setMonths(onlyDigits(text))}
            suffix="meses"
            keyboardType="number-pad"
            maxLength={3}
            placeholder="12"
          />
        </View>
        {message && <Notice tone={message.tone} text={message.text} />}
        <Button
          title={t.saveInterval}
          variant="outline"
          isLoading={save.isPending}
          onPress={() => {
            if (!km && !months)
              return setMessage({ tone: 'danger', text: t.intervalEmpty });
            void submit([
              km ? kmValue(km) : null,
              months ? Number(months) : null,
            ]);
          }}
        />
        {isCustom && (
          <Button
            title={t.resetInterval}
            variant="outline"
            disabled={save.isPending}
            onPress={() => {
              setKm('');
              setMonths('');
              void submit([null, null]);
            }}
          />
        )}
      </Section>
    </>
  );
}

function PartLoader({ code, vehicle }: { code: string; vehicle: Vehicle }) {
  const plan = useHealthPlan(vehicle.id);
  const item = plan.data?.find((candidate) => candidate.code === code);
  return (
    <QueryGate queries={[plan]}>
      {() =>
        item ? (
          <PartDetail item={item} vehicle={vehicle} />
        ) : (
          <Notice tone="warning" text={t.notFound} />
        )
      }
    </QueryGate>
  );
}

export default function PartRoute() {
  const { code } = useLocalSearchParams<{ code: string }>();
  return (
    <Screen>
      <ScreenHeader title={partName(code)} onBack={goBack} />
      <VehicleGate>
        {(vehicle) => <PartLoader code={code} vehicle={vehicle} />}
      </VehicleGate>
    </Screen>
  );
}
