import React, { useEffect } from 'react';
import type { ErrorBoundaryProps } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { EmptyState, Screen } from '../../components';
import { lastSeen } from '../../store/lastSeen';
import { es } from '../../i18n/es';

/** Si una pantalla se rompe, en vez de cerrarse la app sale esto. */
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  // Si lo ha roto un dato guardado, volver a abrir la app fallaria siempre
  useEffect(() => {
    void lastSeen.forget();
  }, []);
  return (
    <SafeAreaProvider>
      <Screen>
        <EmptyState
          Icon={TriangleAlert}
          title={es.crash.title}
          text={es.crash.text}
          action={{ title: es.common.retry, onPress: () => void retry() }}
        />
      </Screen>
    </SafeAreaProvider>
  );
}
