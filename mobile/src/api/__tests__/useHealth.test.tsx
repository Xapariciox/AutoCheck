/**
 * ==============================================================================
 * TEST: useHealth() [T-03.3]
 * ==============================================================================
 *
 * Cubre dos casos:
 * 1. El backend responde { status: 'UP' } → el hook devuelve ese valor.
 * 2. MSW fuerza un error de red → el hook expone un ApiError con status 0.
 *
 * NOTA SOBRE EL ADAPTADOR:
 * client.ts usa mockAdapter cuando EXPO_PUBLIC_API_MODE !== 'real'.
 * Para estos tests necesitamos la red real (interceptada por MSW), así que
 * sobreescribimos el adaptador de la instancia `api` con el adaptador http
 * nativo de Axios antes de cada test y lo restauramos al terminar.
 *
 * ==============================================================================
 */
import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import { api } from '../client';
import { useHealth } from '../useHealth';

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// Guardamos el adaptador original (mockAdapter) y lo restauramos tras cada test
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let originalAdapter: any;
beforeAll(() => {
  originalAdapter = api.defaults.adapter;
  // Forzamos el adaptador http nativo para que MSW intercepte las peticiones
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { default: httpAdapter } = require('axios/lib/adapters/http.js');
  api.defaults.adapter = httpAdapter;
});
afterAll(() => {
  api.defaults.adapter = originalAdapter;
});

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('useHealth()', () => {
  it('devuelve status UP cuando el backend responde correctamente', async () => {
    const { result } = await renderHook(() => useHealth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.status).toBe('UP');
  });

  it('expone un ApiError con status 0 ante un fallo de red', async () => {
    server.use(
      http.get('*/actuator/health', () => HttpResponse.error()),
    );

    const { result } = await renderHook(() => useHealth(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    // El interceptor de Axios convierte el fallo de red en ApiError con status 0
    expect(result.current.error?.status).toBe(0);
  });
});
