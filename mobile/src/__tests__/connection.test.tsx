import { act, screen } from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { db } from '../api/mock/state';
import { useConnection } from '../store/connection';
import { useOutbox } from '../store/outbox';
import { useSession } from '../store/session';
import { openApp, signInFresh } from '../testing';

const ask = () =>
  act(async () => {
    await endpoints.me.get().catch(() => undefined);
  });

describe('aviso de conexión', () => {
  beforeEach(signInFresh);
  afterEach(() => {
    db.offline = false;
    jest.useRealTimers();
  });

  it('avisa al perderla, avisa al volver y luego se quita', async () => {
    await openApp('/');
    await screen.findByText('Todo en orden');
    expect(screen.queryByText('Modo sin conexión')).toBeNull();

    db.offline = true;
    await ask();
    expect(await screen.findByText('Modo sin conexión')).toBeTruthy();

    db.offline = false;
    await ask();
    expect(await screen.findByText('Ya tienes conexión')).toBeTruthy();
    expect(screen.queryByText('Modo sin conexión')).toBeNull();
    // expo-router usa relojes simulados en los tests
    await act(async () => {
      jest.advanceTimersByTime(4500);
    });
    expect(screen.queryByText('Ya tienes conexión')).toBeNull();
  });

  it('al volver envía lo pendiente sin que nadie toque nada', async () => {
    await openApp('/');
    await screen.findByText('Todo en orden');
    db.offline = true;
    await ask();
    await act(() =>
      useOutbox.getState().add({
        kind: 'ODOMETER',
        body: { km: 125000, readAt: new Date().toISOString() },
        key: 'clave-1',
        userId: useSession.getState().user?.id ?? '',
        vehicleId: 'vehicle-1',
        createdAt: new Date().toISOString(),
        errorCode: null,
      })
    );
    expect(useOutbox.getState().items).toHaveLength(1);

    db.offline = false;
    await ask();
    expect(await screen.findByText(/125\.000 km/)).toBeTruthy();
    expect(useOutbox.getState().items).toHaveLength(0);
  });

  it('un error del servidor no es estar sin conexión', async () => {
    await endpoints.vehicles.status('no-existe').catch(() => undefined);
    expect(useConnection.getState().status).toBe('online');
  });
});
