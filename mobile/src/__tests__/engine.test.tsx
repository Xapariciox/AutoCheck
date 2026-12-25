import {
  act,
  renderHook,
  screen,
  userEvent,
} from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { ApiError } from '../api/errors';
import { db } from '../api/mock/state';
import type { EngineCheck, Trip } from '../api/types';
import { useEngineCheck } from '../features/engine/useEngineCheck';
import { choose, openApp, press, signInFresh } from '../testing';

const HOUR = 60 * 60_000;
const trip: Trip = { distance: 'SHORT', load: 'LIGHT', nightOrRain: false };
let key = 0;
const startTrip = async (engineCheck: EngineCheck) => {
  key += 1;
  await endpoints.checklists.start(
    'vehicle-1',
    { type: 'TRIP', trip, engineCheck },
    `motor-${key}`
  );
};

describe('motor caliente: manda el reloj del servidor', () => {
  const realNow = Date.now.bind(Date);
  let serverTime = 0;

  beforeEach(async () => {
    await signInFresh();
    serverTime = realNow();
    db.clock = () => serverTime;
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['2 horas atrasado', -2 * HOUR],
    ['5 horas adelantado', 5 * HOUR],
  ])(
    'con el móvil %s, recién apagado sigue bloqueado 2 horas',
    async (_name, offset) => {
      jest.spyOn(Date, 'now').mockImplementation(() => realNow() + offset);
      const start = jest.spyOn(endpoints.checklists, 'start');
      await openApp('/trip');
      await press('Empezar revisión');
      await choose(/recién apagado/);
      await press('Continuar');

      // La cuenta atras tampoco depende de la hora del movil
      expect(await screen.findByText('Podrás abrirlo en 2 h')).toBeTruthy();
      expect(Object.keys(db.checklists)).toHaveLength(0);
      expect(start.mock.calls[0][1]).toEqual({
        type: 'TRIP',
        trip,
        engineCheck: { minutesOff: 0, mechanicOverride: false },
      });
    }
  );

  it('al reintentar vale la hora que guardó el servidor, no los minutos del principio', async () => {
    const send = jest.fn(startTrip);
    const { result } = await renderHook(() => useEngineCheck(send));
    await act(() => result.current.check(60));
    expect(result.current.hot?.remainingMinutes).toBe(60);

    serverTime += 30 * 60_000;
    await act(() => result.current.retry());
    expect(result.current.hot?.remainingMinutes).toBe(30);

    serverTime += 30 * 60_000;
    await act(() => result.current.retry());
    expect(result.current.hot).toBeNull();
    expect(Object.keys(db.checklists)).toHaveLength(1);
    expect(send.mock.calls.map(([check]) => check.minutesOff)).toEqual([
      60,
      null,
      null,
    ]);
  });

  it('un reintento sin espera guardada se trata como recién apagado', async () => {
    const { result } = await renderHook(() => useEngineCheck(startTrip));
    await act(() => result.current.retry());
    expect(result.current.hot?.remainingMinutes).toBe(120);
  });

  it('si se pierde la respuesta al empezar el viaje, el reintento no crea otra revisión', async () => {
    const real = endpoints.checklists.start;
    const start = jest
      .spyOn(endpoints.checklists, 'start')
      .mockImplementationOnce(async (...args) => {
        await real(...args); // El servidor lo crea, pero la respuesta no llega
        throw new ApiError({ status: 0, code: 'NETWORK', message: '' });
      });
    await openApp('/trip');
    await press('Empezar revisión');
    await choose(/Más de 2 horas/);
    await press('Continuar');
    expect(await screen.findByText(/No hay conexión/)).toBeTruthy();
    await userEvent.press(screen.getByRole('button', { name: 'Continuar' }));

    expect(await screen.findByText('0 de 5 verificados')).toBeTruthy();
    expect(start.mock.calls[1][2]).toBe(start.mock.calls[0][2]);
    expect(Object.keys(db.checklists)).toHaveLength(1);
  });

  const KEPT = /La espera sigue aunque ahora contestes otra cosa/;
  const askTrip = async (answer: RegExp) => {
    await openApp('/trip');
    await press('Empezar revisión');
    await choose(answer);
    await press('Continuar');
  };
  const askCoolant = async (answer: RegExp) => {
    await openApp('/preventive');
    await press('Líquido refrigerante: Sin revisar');
    await choose(answer);
    await press('Continuar');
  };
  const passMechanic = async () => {
    await userEvent.press(
      await screen.findByRole('link', { name: 'Soy mecánico' })
    );
    await press('Soy mecánico, continuar');
    await userEvent.press(
      await screen.findByRole('checkbox', { name: /Entiendo el riesgo/ })
    );
    await press('Continuar igualmente');
  };
  const inTrip = () => screen.findByText('0 de 5 verificados');
  const coolantOpen = () =>
    screen.findByRole('button', { name: 'Líquido refrigerante: Correcto' });

  it('volver a entrar y contestar «más de 2 horas» no salta la espera, en ninguna de las dos pantallas', async () => {
    await askTrip(/recién apagado/);
    expect(await screen.findByText('Podrás abrirlo en 2 h')).toBeTruthy();
    expect(screen.queryByText(KEPT)).toBeNull();
    await press('Esperar a que enfríe');
    await screen.unmount();

    serverTime += 30 * 60_000;
    await askTrip(/Más de 2 horas/);
    expect(
      await screen.findByText('Podrás abrirlo en 1 h 30 min')
    ).toBeTruthy();
    expect(screen.getByText(KEPT)).toBeTruthy();
    expect(Object.keys(db.checklists)).toHaveLength(0);
    await screen.unmount();

    await askCoolant(/Sí, el motor está frío/);
    expect(
      await screen.findByText('Podrás abrirlo en 1 h 30 min')
    ).toBeTruthy();
    expect(screen.getByText(KEPT)).toBeTruthy();
    await screen.unmount();

    // Cumplida la espera, pasa
    serverTime += 90 * 60_000;
    await askTrip(/Más de 2 horas/);
    expect(await inTrip()).toBeTruthy();
  });

  it('un bloqueo en la preventiva también frena el viaje, y al cumplirse abre la pieza', async () => {
    await askCoolant(/No, o no estoy seguro/);
    expect(await screen.findByText('Podrás abrirlo en 2 h')).toBeTruthy();
    await screen.unmount();
    await askTrip(/Más de 2 horas/);
    expect(await screen.findByText(KEPT)).toBeTruthy();
    await screen.unmount();

    serverTime += 2 * HOUR;
    await askCoolant(/Sí, el motor está frío/);
    expect(await coolantOpen()).toBeTruthy();
  });

  it('la espera es de ese coche: otro no queda bloqueado', async () => {
    await startTrip({ minutesOff: 0, mechanicOverride: false }).catch(
      () => undefined
    );
    expect(db.engineUnlocksAt['vehicle-1']).toBeGreaterThan(serverTime);
    await expect(
      endpoints.checklists.start(
        'vehicle-2',
        {
          type: 'TRIP',
          trip,
          engineCheck: { minutesOff: 125, mechanicOverride: false },
        },
        'otro-coche'
      )
    ).resolves.toBeTruthy();
  });

  it('vale la hora más tardía: «recién apagado» alarga la espera y «1 hora» no la acorta', async () => {
    const { result } = await renderHook(() => useEngineCheck(startTrip));
    await act(() => result.current.check(0));
    serverTime += 30 * 60_000;
    await act(() => result.current.check(60));
    expect(result.current.hot).toMatchObject({
      remainingMinutes: 90,
      waitKept: true,
    });
    await act(() => result.current.check(0));
    expect(result.current.hot).toMatchObject({
      remainingMinutes: 120,
      waitKept: false,
    });
  });

  it('«Soy mecánico» pasa con la espera en marcha, en las dos pantallas, sin quitarla', async () => {
    await askTrip(/recién apagado/);
    await passMechanic();
    expect(await inTrip()).toBeTruthy();
    await screen.unmount();

    await askCoolant(/Sí, el motor está frío/);
    expect(await screen.findByText(KEPT)).toBeTruthy();
    await passMechanic();
    expect(await coolantOpen()).toBeTruthy();
  });
});
