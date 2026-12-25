import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Wifi, WifiOff } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { apiConfig } from '../../api/config';
import { Text } from '../../components/Text';
import { es } from '../../i18n/es';
import { useConnection } from '../../store/connection';
import { theme } from '../../theme';

const BACK_MS = 4000;

/** Franja de abajo: fija mientras no hay conexion y unos segundos cuando vuelve. */
export function ConnectionBanner() {
  const status = useConnection((state) => state.status);
  const settle = useConnection((state) => state.settle);

  useEffect(() => {
    if (status !== 'back') return undefined;
    const timer = setTimeout(settle, BACK_MS);
    return () => clearTimeout(timer);
  }, [status, settle]);

  if (status === 'online') return null;
  const isOffline = status === 'offline';
  const Icon = isOffline ? WifiOff : Wifi;
  return (
    // Debajo puede ir la franja de datos simulados, que ya deja el margen del movil
    <SafeAreaView
      edges={apiConfig.isSimulated ? [] : ['bottom']}
      style={isOffline ? styles.offline : styles.back}
    >
      <View
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={
          isOffline ? es.connection.offline : es.connection.back
        }
        style={styles.row}
      >
        <Icon aria-hidden size={16} color={theme.colors.textInverse} />
        <Text
          variant="caption"
          color={theme.colors.textInverse}
          style={styles.text}
        >
          {isOffline ? es.connection.offline : es.connection.back}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  offline: { backgroundColor: theme.colors.secondary },
  back: { backgroundColor: theme.colors.primaryDark },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  text: { fontWeight: theme.typography.fontWeight.bold },
});
