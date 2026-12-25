import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { TriangleAlert } from 'lucide-react-native';
import { Button, Checkbox, StatusPill, Text, TextLink } from '../../components';
import { decisions } from '../../config/assumptions';
import { es } from '../../i18n/es';
import { theme } from '../../theme';
import type { HotEngine } from './useEngineCheck';

const t = es.engine;
/** Lo que falta segun el servidor menos lo pasado aqui: da igual que hora marque el movil. */
const minutesLeft = ({ remainingMinutes, receivedAt }: HotEngine) => {
  const passed = Math.max(0, Math.floor((Date.now() - receivedAt) / 60_000));
  return Math.max(0, remainingMinutes - passed);
};

interface HotEngineModalProps {
  hot: HotEngine;
  isSending: boolean;
  onRetry: () => void;
  onOverride: () => void;
  onWait: () => void;
}

/** Bloqueo por motor caliente, con cuenta atras y la salida para mecanicos (dos confirmaciones). */
export function HotEngineModal({
  hot,
  isSending,
  onRetry,
  onOverride,
  onWait,
}: HotEngineModalProps) {
  const [minutes, setMinutes] = useState(() => minutesLeft(hot));
  /** 0: el bloqueo. 1 y 2: las confirmaciones de "Soy mecanico". */
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setMinutes(minutesLeft(hot)), 10_000);
    return () => clearInterval(timer);
  }, [hot]);

  const total = decisions.mechanicOverrideConfirmations;
  const isLast = step === total;
  const [isAccepted, setIsAccepted] = useState(false);
  const confirm = step > 0 ? t.confirm[step - 1] : null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onWait}>
      <View style={styles.overlay}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View accessibilityViewIsModal style={styles.box}>
            <View aria-hidden style={styles.icon}>
              <TriangleAlert size={36} color={theme.colors.textInverse} />
            </View>
            {confirm ? (
              <>
                <Text
                  variant="h2"
                  accessibilityRole="header"
                  style={styles.center}
                >
                  {confirm.title}
                </Text>
                <View style={styles.pill}>
                  <StatusPill
                    label={t.confirmStep(step, total)}
                    tone={isLast ? 'danger' : 'warning'}
                  />
                </View>
                <Text style={styles.center}>{confirm.text}</Text>
                {isLast && (
                  <Checkbox
                    label={t.accept}
                    checked={isAccepted}
                    onChange={setIsAccepted}
                  />
                )}
                <Button
                  title={t.goBackAndWait}
                  variant="secondary"
                  onPress={onWait}
                />
                <Button
                  title={confirm.action}
                  variant="outline"
                  disabled={isLast && !isAccepted}
                  isLoading={isSending}
                  onPress={() => (isLast ? onOverride() : setStep(step + 1))}
                />
                {isLast && (
                  <Text variant="caption" style={styles.center}>
                    {t.logged}
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text
                  variant="h2"
                  accessibilityRole="header"
                  style={styles.center}
                >
                  {`${t.hotTitle} ${t.hotSubtitle}`}
                </Text>
                <Text style={styles.center}>{t.hotText}</Text>
                {hot.waitKept && minutes > 0 && (
                  <Text style={styles.center}>{t.waitKept}</Text>
                )}
                <Text accessibilityLiveRegion="polite" style={styles.timer}>
                  {minutes > 0 ? t.hotLeft(minutes) : t.hotDone}
                </Text>
                {minutes === 0 && (
                  <Button
                    title={t.retry}
                    isLoading={isSending}
                    onPress={onRetry}
                  />
                )}
                <Button title={t.wait} variant="secondary" onPress={onWait} />
                <TextLink title={t.mechanic} onPress={() => setStep(1)} />
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.85)' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: theme.spacing.md },
  box: {
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderWidth: 2,
    borderColor: theme.colors.trafficLight.red.main,
    borderRadius: theme.radii.xl,
    backgroundColor: theme.colors.surface,
  },
  icon: {
    alignSelf: 'center',
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radii.full,
    backgroundColor: theme.colors.error,
  },
  pill: { alignSelf: 'center' },
  center: { textAlign: 'center' },
  timer: {
    textAlign: 'center',
    color: theme.colors.trafficLight.red.text,
    fontSize: theme.typography.fontSize.lg,
    fontWeight: theme.typography.fontWeight.bold,
  },
});
