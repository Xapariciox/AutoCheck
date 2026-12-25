import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Notice, OptionCard, Text } from '../../components';
import { engineOffOptions } from '../../config/assumptions';
import { es } from '../../i18n/es';
import { theme } from '../../theme';
import { HotEngineModal } from './HotEngineModal';
import type { useEngineCheck } from './useEngineCheck';

const t = es.engine;

interface EngineQuestionProps {
  engine: ReturnType<typeof useEngineCheck>;
  /** Que hacer si decide esperar: salir del viaje o cerrar la pieza. */
  onWait: () => void;
  /** En la inspeccion basta con si o no; en el viaje hay tres tiempos. */
  isShort?: boolean;
}

export function EngineQuestion({
  engine,
  onWait,
  isShort = false,
}: EngineQuestionProps) {
  const [minutes, setMinutes] = useState<number | null>(null);
  const options = engineOffOptions.filter(
    ({ value }) => !isShort || value !== 'HOUR'
  );
  return (
    <>
      {!isShort && <Text style={styles.question}>{t.question}</Text>}
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t.question}
        style={styles.options}
      >
        {options.map((option) => (
          <OptionCard
            key={option.value}
            title={
              isShort
                ? t.coolantOptions[option.value as 'COLD' | 'JUST_NOW']
                : t.options[option.value].title
            }
            description={isShort ? undefined : t.options[option.value].text}
            tone={option.value === 'COLD' ? 'default' : 'danger'}
            selected={minutes === option.minutes}
            onPress={() => setMinutes(option.minutes)}
          />
        ))}
      </View>
      {engine.failure && <Notice tone="danger" text={engine.failure} />}
      <Button
        title={t.continue}
        disabled={minutes === null}
        isLoading={engine.isSending}
        onPress={() => minutes !== null && void engine.check(minutes)}
      />
      {engine.hot && (
        <HotEngineModal
          key={engine.hot.receivedAt}
          hot={engine.hot}
          isSending={engine.isSending}
          onRetry={() => void engine.retry()}
          onOverride={() => void engine.override()}
          onWait={() => {
            engine.dismiss();
            onWait();
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  question: { fontWeight: theme.typography.fontWeight.bold },
  options: { gap: theme.spacing.sm },
});
