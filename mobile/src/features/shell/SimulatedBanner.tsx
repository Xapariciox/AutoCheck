import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiConfig } from '../../api/config';
import { Text } from '../../components/Text';
import { es } from '../../i18n/es';
import { theme } from '../../theme';

/** Franja fija mientras responde el simulador: nadie debe tomar esos datos por reales. */
export function SimulatedBanner() {
  if (!apiConfig.isSimulated) return null;
  return (
    <SafeAreaView edges={['bottom']} style={styles.bar}>
      <View
        accessible
        accessibilityLabel={es.simulated}
        testID="simulated-banner"
      >
        <Text
          variant="caption"
          color={theme.colors.secondary}
          style={styles.text}
        >
          {es.simulated}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: theme.colors.warning },
  text: {
    textAlign: 'center',
    paddingVertical: theme.spacing.xxs,
    fontWeight: theme.typography.fontWeight.bold,
  },
});
