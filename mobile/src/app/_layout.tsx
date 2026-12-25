import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError } from '../api/errors';
import { ConnectionBanner } from '../features/shell/ConnectionBanner';
import { SimulatedBanner } from '../features/shell/SimulatedBanner';
import { useSync } from '../features/shell/useSync';
import { es } from '../i18n/es';
import { useSession } from '../store/session';
import { theme } from '../theme';
import { fontFiles } from '../theme/fonts';

export { CrashScreen as ErrorBoundary } from '../features/shell/CrashScreen';

/**
 * RAIZ DE LA APP. Sin sesion solo existen las pantallas de acceso; con sesion, las
 * pestañas y las que se abren encima. Al cambiar la sesion, Expo Router redirige solo.
 */
const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: Infinity, // Se guarda para abrir sin conexion; se vacia al cerrar sesion
        // Repetir un 404 o un 422 da lo mismo: solo se reintenta sin red o con fallo del servidor
        retry: (count, error) =>
          count < 2 &&
          !(
            error instanceof ApiError &&
            error.status >= 400 &&
            error.status < 500
          ),
      },
    },
  });

export default function RootLayout() {
  const [queryClient] = useState(createQueryClient);
  const [fontsLoaded, fontsError] = useFonts(fontFiles);
  const status = useSession((state) => state.status);
  useSync(queryClient);

  // Si una letra falla se sigue con la del sistema: no es motivo para no abrir la app
  if (status === 'loading' || (!fontsLoaded && !fontsError)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          accessibilityLabel={es.opening}
          size="large"
          color={theme.colors.primaryDark}
        />
      </View>
    );
  }

  const signedIn = status === 'signedIn';
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        {/* Proveedor propio: con la franja debajo, las pantallas no repiten el margen inferior */}
        <SafeAreaProvider style={styles.app}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={signedIn} redirectTo="(auth)">
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="add-vehicle" />
              <Stack.Screen name="calibrate-km" />
              <Stack.Screen name="initial-review" />
              <Stack.Screen name="health-plan" />
              <Stack.Screen name="part/[code]" />
              <Stack.Screen name="preventive" />
              <Stack.Screen name="engine-photo" />
              <Stack.Screen name="trip" />
              <Stack.Screen name="add-maintenance" />
              <Stack.Screen name="maintenance/[id]" />
              <Stack.Screen name="vehicle-docs" />
              <Stack.Screen name="notifications" />
              <Stack.Screen name="pending" />
              <Stack.Screen name="delete-account" />
              <Stack.Screen name="passport-pdf" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn} redirectTo="(tabs)">
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
            <Stack.Protected guard={__DEV__}>
              <Stack.Screen name="catalog" />
            </Stack.Protected>
          </Stack>
        </SafeAreaProvider>
        <ConnectionBanner />
        <SimulatedBanner />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.background,
  },
});
