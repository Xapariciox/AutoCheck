import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Building2,
  CarFront,
  Route,
  type LucideIcon,
} from 'lucide-react-native';
import { errorText, fieldText } from '../../api/errorText';
import { useSubmitKey } from '../../api/useSubmitKey';
import type { OdometerReadingResult, UsageProfile } from '../../api/types';
import {
  Button,
  IconOption,
  Input,
  Notice,
  Section,
  Text,
} from '../../components';
import { es } from '../../i18n/es';
import { useSaveOrQueue } from '../../store/useSaveOrQueue';
import { theme } from '../../theme';
import { goHome } from '../shell/goBack';
import { kmValue, maskKm } from './schemas';

const t = es.odometer;
const USAGE_ICON: Record<UsageProfile, LucideIcon> = {
  URBAN: Building2,
  MIXED: CarFront,
  INTENSIVE: Route,
};

export function FirstReading({ vehicleId }: { vehicleId: string }) {
  const [km, setKm] = useState('');
  const [usageProfile, setUsageProfile] = useState<UsageProfile>('MIXED');
  const [kmError, setKmError] = useState<string>();
  const [failure, setFailure] = useState<string | null>(null);
  // La hora de la lectura se fija al abrir: reintentar debe mandar exactamente lo mismo
  const [readAt] = useState(() => new Date().toISOString());
  const keyFor = useSubmitKey();
  const save = useSaveOrQueue<OdometerReadingResult>(vehicleId);

  const submit = async () => {
    setFailure(null);
    if (!km) return setKmError(es.vehicle.errors.km);
    const body = { km: kmValue(km), readAt, usageProfile };
    try {
      await save.mutateAsync({ kind: 'ODOMETER', body, key: keyFor(body) });
      goHome();
    } catch (error) {
      const kmText = fieldText(error, 'km');
      setKmError(kmText);
      if (!kmText) setFailure(errorText(error));
    }
  };

  return (
    <>
      <Text variant="label">{t.firstIntro}</Text>
      <Section title={t.reading}>
        <Input
          accessibilityLabel={t.reading}
          value={km}
          onChangeText={(text) => {
            setKm(maskKm(text));
            setKmError(undefined);
          }}
          placeholder="124.500"
          suffix="km"
          keyboardType="number-pad"
          error={kmError}
          helperText={t.readingHelp}
          style={styles.km}
        />
      </Section>
      <Text accessibilityRole="header" style={styles.heading}>
        {t.usage}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.usage}
        style={styles.options}
      >
        {t.usageOptions.map(({ value, title, description }) => (
          <IconOption
            key={value}
            Icon={USAGE_ICON[value]}
            title={title}
            description={description}
            selected={usageProfile === value}
            onPress={() => setUsageProfile(value)}
          />
        ))}
      </View>
      <Notice tone="success" title={t.nextTitle} text={t.nextText} />
      {failure && <Notice tone="danger" text={failure} />}
      <Button
        title={t.firstSubmit}
        isLoading={save.isPending}
        onPress={() => void submit()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  km: {
    fontSize: theme.typography.fontSize.xxl,
    fontFamily: theme.typography.fontFamily.mono['700'],
    minHeight: 60,
    textAlign: 'center',
  },
  heading: { fontWeight: theme.typography.fontWeight.bold },
  options: { flexDirection: 'row', gap: theme.spacing.sm },
});
