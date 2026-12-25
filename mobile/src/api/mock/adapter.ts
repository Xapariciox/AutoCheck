import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
} from 'axios';
import { fail, routes, type MockReply } from './routes';
import { useSession } from '../../store/session';
import { db, openAccount } from './state';

/** Respuestas ya dadas a cada Idempotency-Key: un reintento no se guarda dos veces. */
const answered = new Map<string, MockReply>();

function answer(
  method: string,
  url: string,
  request: { body: unknown; query: Record<string, string> }
) {
  for (const [routeMethod, pattern, handler] of routes) {
    const match = routeMethod === method ? pattern.exec(url) : null;
    if (match) return handler({ params: match.slice(1), ...request });
  }
  return fail(501, 'NOT_SIMULATED');
}

/** Sustituye a la red: axios cree que ha hablado con el servidor. */
export const mockAdapter: AxiosAdapter = async (config) => {
  if (db.offline)
    throw new AxiosError('Network Error', AxiosError.ERR_NETWORK, config);

  // Al volver a abrir la app, el simulador empieza de cero: se pone en la cuenta que sigue dentro
  const { user } = useSession.getState();
  if (user && !config.url?.startsWith('/auth/')) openAccount(user);

  const key = config.headers.get('Idempotency-Key');
  const previous = key ? answered.get(String(key)) : undefined;
  const reply =
    previous ??
    answer((config.method ?? 'get').toUpperCase(), config.url ?? '', {
      query: (config.params as Record<string, string> | undefined) ?? {},
      body:
        typeof config.data === 'string' && config.data
          ? JSON.parse(config.data)
          : {},
    });
  if (key && reply.status < 400) answered.set(String(key), reply);

  const response: AxiosResponse = {
    // Copia: lo que la app guarde no debe cambiar cuando cambie el simulador
    data:
      reply.data === undefined
        ? undefined
        : JSON.parse(JSON.stringify(reply.data)),
    status: reply.status,
    statusText: '',
    headers: new AxiosHeaders(),
    config,
  };
  if (reply.status >= 400) {
    throw new AxiosError(
      `Simulado ${reply.status}`,
      AxiosError.ERR_BAD_REQUEST,
      config,
      undefined,
      response
    );
  }
  return response;
};
