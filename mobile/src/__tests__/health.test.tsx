import { screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { endpoints } from '../api/endpoints';
import { ApiError } from '../api/errors';
import { mockSession } from '../api/mock/data';
import { db, resetMock } from '../api/mock/state';
import { useActiveVehicle } from '../store/activeVehicle';
import { useSession } from '../store/session';
import { monthsAgoIso } from '../utils/date';

const open = async (initialUrl: string, vehicleId = 'vehicle-1') => {
  useActiveVehicle.setState({ vehicleId });
  await renderRouter('./src/app', { initialUrl });
};
const press = (name: string | RegExp) =>
  userEvent.press(screen.getByRole('button', { name }));

describe('Inicio y Plan de Salud', () => {
  beforeEach(async () => {
    resetMock();
    await useSession.getState().signIn(mockSession);
  });
  afterEach(() => jest.restoreAllMocks());

  it('coche sin calibrar: pide los km y deja bloqueados el checklist y el viaje', async () => {
    await open('/', 'vehicle-4');
    expect(
      await screen.findByRole('button', {
        name: /Calibración inicial requerida/,
      })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Checklist Seguro.*Bloqueado/ })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /Modo Viaje.*Bloqueado/ })
    ).toBeDisabled();
  });

  it('ámbar: dice la pieza que toca, la ITV y el seguro', async () => {
    await open('/', 'vehicle-2');
    expect(
      await screen.findByRole('button', {
        name: /Aceite Low-SAPS.*ITV en 28 días/,
      })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Notificaciones, 2 sin leer' })
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Buscar taller cercano' })
    ).toBeNull();
  });

  it('rojo: bloquea el viaje y ofrece buscar taller', async () => {
    await open('/', 'vehicle-3');
    expect(
      await screen.findByRole('button', {
        name: /ESTADO ROJO.*2 piezas vencidas/,
      })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Modo Viaje.*Bloqueado/ })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Buscar taller cercano' })
    ).toBeTruthy();
  });

  it('cambia de coche desde la matrícula', async () => {
    await open('/');
    await userEvent.press(
      await screen.findByRole('button', { name: /Matrícula 1234-BCD/ })
    );
    await userEvent.press(await screen.findByRole('radio', { name: /Golf/ }));
    expect(
      await screen.findByRole('button', { name: /Matrícula 5678-FGH/ })
    ).toBeTruthy();
  });

  it('si el servidor falla, lo dice y deja reintentar', async () => {
    jest
      .spyOn(endpoints.vehicles, 'list')
      .mockRejectedValueOnce(
        new ApiError({ status: 400, code: 'UNKNOWN', message: '' })
      );
    await open('/');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    await userEvent.press(retry);
    expect(
      await screen.findByRole('button', { name: /Todo en orden/ })
    ).toBeTruthy();
  });

  it('revisión inicial: exige respuestas, manda "no lo sé" al resto y activa el semáforo', async () => {
    const start = jest.spyOn(endpoints.vehicles, 'startConsumables');
    db.statuses['vehicle-1'].needsInitialReview = true;
    await open('/initial-review');
    await screen.findByText('0 de 3 respondidas');
    await press('Generar Plan de Salud');
    expect(start).not.toHaveBeenCalled();

    await userEvent.press(
      screen.getAllByRole('radio', { name: 'Hace 1 año' })[0]
    );
    await userEvent.press(
      screen.getAllByRole('radio', { name: 'No lo sé' })[1]
    );
    await userEvent.press(
      screen.getAllByRole('radio', { name: 'Sé la fecha o los km' })[2]
    );
    await userEvent.type(screen.getByLabelText('Km del cambio'), '999999');
    expect(await screen.findByText(/más kilómetros que el coche/)).toBeTruthy();
    await userEvent.clear(screen.getByLabelText('Km del cambio'));
    await userEvent.type(screen.getByLabelText('Km del cambio'), '90000');
    await press('Generar Plan de Salud');

    expect(await screen.findByRole('tab', { name: 'Inicio' })).toBeTruthy();
    const sent = start.mock.calls[0][1];
    expect(sent.find(({ code }) => code === 'ENGINE_OIL')?.lastChangeDate).toBe(
      monthsAgoIso(12)
    );
    expect(sent.find(({ code }) => code === 'BRAKE_PADS')?.unknown).toBe(true);
    expect(sent.find(({ code }) => code === 'TIRES')?.lastChangeKm).toBe(90000);
    expect(sent.find(({ code }) => code === 'TIMING_BELT')?.unknown).toBe(true);
  });

  it('plan: lo urgente va primero y lo que no tiene dato dice "según fabricante"', async () => {
    await open('/health-plan', 'vehicle-3');
    await screen.findByText('Debes visitar un taller');
    const items = await screen.findAllByRole('button', {
      name: /usado|Según fabricante/,
    });
    expect(items[0].props.accessibilityLabel).toMatch(/Urgente/);
    expect(
      screen.getByRole('button', { name: /Batería de 12 V.*Según fabricante/ })
    ).toBeTruthy();
  });

  it('detalle: pone un intervalo propio y vuelve al de serie', async () => {
    const patch = jest.spyOn(endpoints.vehicles, 'customInterval');
    await open('/part/TIMING_BELT');
    expect(
      await screen.findByText(/No tenemos un intervalo fiable/)
    ).toBeTruthy();
    await press('Guardar intervalo');
    expect(await screen.findByText(/al menos los km o los meses/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText('Cada cuántos km'), '120000');
    await press('Guardar intervalo');
    expect(
      await screen.findByText('Intervalo que has puesto tú.')
    ).toBeTruthy();
    expect(patch.mock.calls[0][2]).toEqual({
      customIntervalKm: 120000,
      customIntervalMonths: null,
    });

    await press('Volver al de serie');
    expect(
      await screen.findByText('Intervalo habitual para tu tipo de motor.')
    ).toBeTruthy();
  });
});
