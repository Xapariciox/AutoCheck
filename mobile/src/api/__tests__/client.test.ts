import {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from 'axios';
import { useSession } from '../../store/session';
import { api } from '../client';
import { endpoints } from '../endpoints';
import { ApiError } from '../errors';
import { newIdempotencyKey } from '../idempotency';
import { mockSession } from '../mock/data';
import { resetMock } from '../mock/state';

const simulator = api.defaults.adapter;

const reply = (
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown
) => {
  const response = {
    status,
    data,
    statusText: '',
    headers: new AxiosHeaders(),
    config,
  };
  if (status >= 400)
    throw new AxiosError('x', undefined, config, undefined, response);
  return response;
};

describe('cliente de la API', () => {
  beforeEach(() => {
    resetMock();
    return useSession.getState().signIn(mockSession);
  });
  afterEach(() => {
    api.defaults.adapter = simulator;
  });

  it('manda el token en las rutas privadas y no en las de acceso', async () => {
    const seen: Record<string, unknown> = {};
    api.defaults.adapter = async (config) => {
      seen[config.url ?? ''] = config.headers.get('Authorization');
      return reply(config, 200, {});
    };
    await api.get('/me');
    await api.post('/auth/login', {});

    expect(seen['/me']).toBe('Bearer simulado-access');
    expect(seen['/auth/login']).toBeFalsy();
  });

  it('con el token caducado renueva UNA vez, repite todas las peticiones y guarda el nuevo', async () => {
    let refreshes = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') {
        refreshes += 1;
        return reply(config, 200, {
          accessToken: 'nuevo',
          refreshToken: 'nuevo-r',
        });
      }
      const fresh = config.headers.get('Authorization') === 'Bearer nuevo';
      return reply(
        config,
        fresh ? 200 : 401,
        fresh ? 'ok' : { code: 'TOKEN_EXPIRED' }
      );
    };

    const results = await Promise.all([
      api.get('/a'),
      api.get('/b'),
      api.get('/c'),
    ]);

    expect(results.map((r) => r.data)).toEqual(['ok', 'ok', 'ok']);
    expect(refreshes).toBe(1);
    expect(useSession.getState().tokens?.refreshToken).toBe('nuevo-r');
  });

  it('si el servidor rechaza la renovación, cierra la sesión', async () => {
    api.defaults.adapter = async (config) =>
      reply(config, 401, { code: 'TOKEN_EXPIRED' });

    await expect(api.get('/me')).rejects.toMatchObject({ status: 401 });
    expect(useSession.getState().status).toBe('signedOut');
  });

  it('si la renovación falla por falta de red, NO cierra la sesión', async () => {
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh')
        throw new AxiosError('Network Error', 'ERR_NETWORK', config);
      return reply(config, 401, {});
    };

    await expect(api.get('/me')).rejects.toBeInstanceOf(ApiError);
    expect(useSession.getState().status).toBe('signedIn');
  });

  it('sin red devuelve un error NETWORK', async () => {
    api.defaults.adapter = async (config) => {
      throw new AxiosError('Network Error', 'ERR_NETWORK', config);
    };
    await expect(api.get('/me')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK',
    });
  });

  it('el simulador rechaza km menores con el error del contrato', async () => {
    await expect(
      endpoints.vehicles.addReading(
        'vehicle-1',
        { km: 1000, readAt: '2026-12-25T10:00:00Z' },
        'k-0'
      )
    ).rejects.toMatchObject({
      status: 422,
      fields: { km: 'ODOMETER_LOWER_THAN_LAST' },
      details: { lastKm: 123940 },
    });
  });

  it('una ruta sin simular falla a la vista, no devuelve datos inventados', async () => {
    await expect(api.get('/no-existe')).rejects.toMatchObject({
      status: 501,
      code: 'NOT_SIMULATED',
    });
  });

  it('la lectura nueva devuelve lo andado y la estimación ajustada', async () => {
    const reading = { km: 125100, readAt: '2026-12-25T10:00:00Z' };
    const result = await endpoints.vehicles.addReading(
      'vehicle-1',
      reading,
      newIdempotencyKey()
    );

    expect(result.estimate.lastReadingAt).toBe(reading.readAt);
    expect(result.comparison?.drivenKm).toBe(1160);
  });

  it('reintentar con la misma clave devuelve lo mismo, sin guardar otra vez', async () => {
    const key = newIdempotencyKey();
    const readAt = '2026-12-25T10:00:00Z';
    const first = await endpoints.vehicles.addReading(
      'vehicle-1',
      { km: 125100, readAt },
      key
    );
    const retry = await endpoints.vehicles.addReading(
      'vehicle-1',
      { km: 125100, readAt },
      key
    );
    const other = await endpoints.vehicles.addReading(
      'vehicle-1',
      { km: 126000, readAt },
      newIdempotencyKey()
    );

    expect(retry).toEqual(first);
    expect(other).not.toEqual(first);
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
  });
});
