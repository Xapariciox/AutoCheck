import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { errorText, fieldText } from '../../api/errorText';
import { useSubmitKey } from '../../api/useSubmitKey';
import type { OdometerEstimate, OdometerReadingResult } from '../../api/types';
import { Button, Input, Notice, Section, Text } from '../../components';
import { es } from '../../i18n/es';
import { useSaveOrQueue } from '../../store/useSaveOrQueue';
import { theme } from '../../theme';
import { formatKm } from '../../utils/format';
import { goHome } from '../shell/goBack';
import { kmValue, maskKm } from './schemas';

const t = es.odometer;

interface ReadingReminderProps {
  vehicleId: string;
  estimate: OdometerEstimate;
}

/** Cada 15-20 dias: "es correcto" con un toque, o escribir lo que marca el cuadro. */
export function ReadingReminder({
  vehicleId,
  estimate: current,
}: ReadingReminderProps) {
  // Se queda con la estimacion de antes: al guardar, la pantalla compara con ella
  const [estimate] = useState(current);
  const [readAt] = useState(() => new Date().toISOString());
  const [km, setKm] = useState('');
  const [kmError, setKmError] = useState<string>();
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<OdometerReadingResult | 'queued' | null>(
    null
  );
  const keyFor = useSubmitKey();
  const save = useSaveOrQueue<OdometerReadingResult>(vehicleId);

  const submit = async (value: number) => {
    setFailure(null);
    const body = { km: value, readAt };
    try {
      setResult(
        (await save.mutateAsync({
          kind: 'ODOMETER',
          body,
          key: keyFor(body),
        })) ?? 'queued'
      );
    } catch (error) {
      const kmText = fieldText(error, 'km');
      setKmError(kmText);
      if (!kmText) setFailure(errorText(error));
    }
  };

  if (result) {
    return (
      <>
        {result === 'queued' ? (
          <Notice
            tone="warning"
            title={es.outbox.savedTitle}
            text={es.outbox.savedText}
          />
        ) : (
          <Notice
            tone="success"
            title={t.doneTitle}
            text={t.doneText(result)}
          />
        )}
        <Button title={es.common.goHome} onPress={goHome} />
      </>
    );
  }

  return (
    <>
      <Text variant="label">{t.reminderIntro}</Text>
      <Section title={t.estimated}>
        <Text mono style={styles.km}>
          {formatKm(estimate.km)}
        </Text>
        <Text variant="label">{t.average(estimate.dailyAverage)}</Text>
        <Button
          title={t.isCorrect}
          isLoading={save.isPending && !km}
          disabled={save.isPending}
          onPress={() => void submit(estimate.km)}
        />
      </Section>
      <Section title={t.correct}>
        <Input
          accessibilityLabel={t.correct}
          value={km}
          onChangeText={(text) => {
            setKm(maskKm(text));
            setKmError(undefined);
          }}
          suffix="km"
          keyboardType="number-pad"
          error={kmError}
          helperText={t.correctHelp}
          style={styles.km}
        />
        <Button
          title={t.confirm}
          variant="outline"
          disabled={!km || save.isPending}
          onPress={() => void submit(kmValue(km))}
        />
      </Section>
      {failure && <Notice tone="danger" text={failure} />}
    </>
  );
}

const styles = StyleSheet.create({
  km: {
    fontSize: theme.typography.fontSize.xxl,
    lineHeight: 40,
    fontFamily: theme.typography.fontFamily.mono['700'],
    fontWeight: theme.typography.fontWeight.bold,
  },
});
