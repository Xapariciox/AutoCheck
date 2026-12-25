import {
  create,
  isAxiosError,
  isCancel,
  type InternalAxiosRequestConfig,
} from 'axios';
import { useConnection } from '../store/connection';
import { useSession } from '../store/session';
import { apiConfig } from './config';
import { toApiError } from './errors';
import { mockAdapter } from './mock/adapter';
import type { Tokens } from './types';

/**
 * CLIENTE HTTP UNICO. Las pantallas nunca llaman a axios: usan src/api/endpoints.
 * 1. Añade el token a cada peticion.
 * 2. Ante un 401 renueva la sesion una vez y repite; si no puede, la cierra.
 * 3. Convierte cualquier fallo en ApiError.
 * En modo simulado solo cambia el "adapter": lo demas es el mismo codigo.
 */
export const api = create({
  baseURL: apiConfig.baseURL,
  timeout: apiConfig.timeoutMs,
  ...(apiConfig.isSimulated ? { adapter: mockAdapter } : {}),
});

type RetriableConfig = InternalAxiosRequestConfig & {
  alreadyRetried?: boolean;
};

const isAuthCall = (url = '') => url.startsWith('/auth/');

api.interceptors.request.use((config) => {
  const token = useSession.getState().tokens?.accessToken;
  if (token && !isAuthCall(config.url)) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Si caducan varias peticiones a la vez, todas esperan a la misma renovacion:
// el refresh token rota y usarlo dos veces cerraria la sesion.
let refreshing: Promise<Tokens> | null = null;

async function refreshTokens(refreshToken: string): Promise<Tokens> {
  const { data } = await api.post<Tokens>('/auth/refresh', { refreshToken });
  await useSession.getState().setTokens(data);
  return data;
}

const noteConnection = (error?: unknown) => {
  const { reached, lost } = useConnection.getState();
  // Un 404 o un 500 tambien son respuesta: hay conexion
  if (!error || (isAxiosError(error) && error.response)) reached();
  else if (isAxiosError(error) && !isCancel(error)) lost();
};

api.interceptors.response.use(
  (response) => {
    noteConnection();
    return response;
  },
  async (error: unknown) => {
    noteConnection(error);
    const config = isAxiosError(error)
      ? (error.config as RetriableConfig | undefined)
      : undefined;
    const apiError = toApiError(error);
    const refreshToken = useSession.getState().tokens?.refreshToken;

    const canRetry =
      apiError.status === 401 &&
      config &&
      refreshToken &&
      !config.alreadyRetried &&
      !isAuthCall(config.url);
    if (!canRetry) throw apiError;

    try {
      refreshing ??= refreshTokens(refreshToken).finally(() => {
        refreshing = null;
      });
      await refreshing;
    } catch (refreshError) {
      // Sin red no se cierra la sesion: solo si el servidor la rechaza
      if (toApiError(refreshError).status === 401) {
        await useSession.getState().signOut();
      }
      throw apiError;
    }

    config.alreadyRetried = true;
    return api.request(config);
  }
);
