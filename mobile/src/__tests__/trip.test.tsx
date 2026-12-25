import { screen } from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { db } from '../api/mock/state';
import { powertrainConfig } from '../config/powertrainConfig';
import { partName } from '../i18n/parts';
import { choose, openApp, press, signInFresh } from '../testing';

const verify = async (engine: keyof typeof powertrainConfig) => {
  for (const code of powertrainConfig[engine].trip) {
    await press(`${partName(code, engine)}: Sin revisar`);
  }
};

describe('Modo Viaje', () => {
  beforeEach(signInFresh);
  afterEach(() => jest.restoreAllMocks());

  it('de principio a fin en frío: manda el trayecto y deja la revisión en el historial', async () => {
    const start = jest.spyOn(endpoints.checklists, 'start');
    await openApp('/trip');
    await choose(/^Largo/);
    await choose(/Coche cargado/);
    await press('Empezar revisión');
    await choose(/Más de 2 horas/);
    await press('Continuar');

    expect(
      await screen.findByText(/2,3 bar delante y 2,4 bar detrás/)
    ).toBeTruthy();
    await press('Guardar Revisión');
    expect(
      await screen.findByText('Faltan puntos por verificar.')
    ).toBeTruthy();
    await choose(/Entre MÍN y MÁX/);
    await verify('GASOLINE');
    await press('Guardar Revisión');

    expect(await screen.findByText('Revisión completada')).toBeTruthy();
    expect(screen.getByText(/Has marcado todos los puntos/)).toBeTruthy();
    expect(screen.queryByText(/listo para salir/i)).toBeNull();
    expect(start.mock.calls[0][1]).toMatchObject({
      type: 'TRIP',
      trip: { distance: 'LONG', load: 'FULL', nightOrRain: false },
    });
    expect(db.records['vehicle-1']).toHaveLength(5);
    await press('Ver en el Historial');
    expect(await screen.findByText('Revisión de salida')).toBeTruthy();
  });

  it('con el motor caliente frena el viaje entero', async () => {
    await openApp('/trip');
    await press('Empezar revisión');
    await choose(/recién apagado/);
    await press('Continuar');
    expect(await screen.findByText(/No abras el tapón/)).toBeTruthy();
    expect(screen.queryByText(/verificados/)).toBeNull();
    expect(Object.keys(db.checklists)).toHaveLength(0);
  });

  it('refrigerante bajo: no deja salir', async () => {
    await openApp('/trip');
    await press('Empezar revisión');
    await choose(/Más de 2 horas/);
    await press('Continuar');
    await choose(/Por debajo de MÍN/);
    expect(await screen.findByText('No salgas todavía')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Guardar Revisión' })
    ).toBeDisabled();
  });

  it('avisa si al aceite no le llega para el viaje', async () => {
    db.plans['vehicle-1'] = db.plans['vehicle-1'].map((part) =>
      part.code === 'ENGINE_OIL' ? { ...part, remainingKm: 450 } : part
    );
    await openApp('/trip');
    expect(
      await screen.findByText(/A tu aceite le quedan 450 km/)
    ).toBeTruthy();
    await choose(/^Medio/);
    expect(
      await screen.findByText('El aceite no llega a este viaje')
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Seguir de todas formas' })
    ).toBeTruthy();
  });

  it('en rojo está bloqueado', async () => {
    await openApp('/trip', 'vehicle-3');
    expect(await screen.findByText('Modo Viaje bloqueado')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Empezar revisión' })
    ).toBeNull();
  });

  it('el eléctrico no pregunta por el motor ni habla del aceite', async () => {
    Object.assign(db.statuses['vehicle-4'], {
      status: 'OK',
      needsOdometer: false,
      needsInitialReview: false,
      tripModeAllowed: true,
      odometer: db.statuses['vehicle-1'].odometer,
    });
    await openApp('/trip', 'vehicle-4');
    await press('Empezar revisión');
    expect(await screen.findByText('0 de 4 verificados')).toBeTruthy();
    expect(screen.queryByText(/aceite/)).toBeNull();
  });
});
