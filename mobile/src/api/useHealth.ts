/**
 * ==============================================================================
 * HOOK: useHealth() [T-03.3]
 * ==============================================================================
 *
 * Llama a GET /actuator/health del backend Spring Boot y devuelve el estado
 * del servidor junto con los flags de carga y error de TanStack Query.
 *
 * /actuator/health responde { "status": "UP" } cuando el servidor está operativo.
 * Lo usamos como smoke-test de conectividad en la pantalla de Inicio.
 *
 * USO:
 *   const { data, isLoading, isError, error } = useHealth();
 *
 * ==============================================================================
 */
import { useQuery } from '@tanstack/react-query';
import { api } from './client';
import type { ApiError } from './errors';

export interface HealthResponse {
  status: 'UP' | 'DOWN' | string;
}

async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await api.get<HealthResponse>('/actuator/health');
  return data;
}

export function useHealth() {
  return useQuery<HealthResponse, ApiError>({
    queryKey: ['health'],
    queryFn: fetchHealth,
    // Refresca cada 30 s — suficiente para detectar caídas sin saturar el backend
    refetchInterval: 30_000,
  });
}
