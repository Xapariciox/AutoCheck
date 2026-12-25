import { screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { endpoints } from '../api/endpoints';
import { mockSession } from '../api/mock/data';
import { db, resetMock } from '../api/mock/state';
import { useActiveVehicle } from '../store/activeVehicle';
import { useOutbox } from '../store/outbox';
import { privateVehicles } from '../store/privateVehicle';
import { useSession } from '../store/session';

const type = (label: string | RegExp, text: string) =>
  userEvent.type(screen.getByLabelText(label), text);
const press = (name: string | RegExp) =>
  userEvent.press(screen.getByRole('button', { name }));
const choose = (name: string | RegExp) =>
  userEvent.press(screen.getByRole('radio', { name }));

describe('coche y kilómetros', () => {
  beforeEach(async () => {
    resetMock();
    useActiveVehicle.setState({ vehicleId: null });
    useOutbox.setState({ items: [] });
    await useSession.getState().signIn(mockSession);
  });
  afterEach(() => jest.restoreAllMocks());

  it('alta: señala lo que falta y no llama al servidor', async () => {
    const create = jest.spyOn(endpoints.vehicles, 'create');
    await renderRouter('./src/app', { initialUrl: '/add-vehicle' });
    await screen.findByRole('header', { name: 'Añadir vehículo' });
    await type(/^Matrícula ·/, '12a');
    await press('Guardar y continuar');

    expect(await screen.findByText(/4 números y 3 letras/)).toBeTruthy();
    expect(screen.getByText('Elige el combustible.')).toBeTruthy();
    expect(create).not.toHaveBeenCalled();
  });

  it('alta de un coche de otra persona: al servidor no llegan ni el dueño ni el bastidor entero', async () => {
    const create = jest.spyOn(endpoints.vehicles, 'create');
    await renderRouter('./src/app', { initialUrl: '/add-vehicle' });
    await screen.findByRole('header', { name: 'Añadir vehículo' });
    await choose(/^De terceros/);
    await type('Nombre del propietario', 'María López');
    await choose('Familiar');
    await type(/^Matrícula ·/, '7777xyz');
    await type(/^Bastidor/, 'wvwzzz1kz6w123456');
    await choose('Diésel');
    await press('Elegir del catálogo');
    await userEvent.press(
      await screen.findByRole('button', { name: /Peugeot 308/ })
    );
    expect(screen.getByLabelText('Marca').props.value).toBe('Peugeot');
    await type('Año', '2020');
    await press('Guardar y continuar');

    // Despues del alta se piden los kilometros
    expect(
      await screen.findByRole('header', { name: 'Calibrar odómetro' })
    ).toBeTruthy();
    const sent = JSON.stringify(create.mock.calls[0][0]);
    expect(create.mock.calls[0][0]).toMatchObject({
      plate: '7777-XYZ',
      vinFragment: 'WVWZZ',
    });
    expect(sent).not.toContain('María');
    expect(sent).not.toContain('WVWZZZ1KZ6W123456');

    const id = db.vehicles.at(-1)?.id ?? '';
    expect(await privateVehicles.read(id)).toMatchObject({
      vin: 'WVWZZZ1KZ6W123456',
      ownerName: 'María López',
      ownerRelation: 'FAMILY',
    });
  });

  it('alta: la matrícula repetida sale junto a su campo', async () => {
    await renderRouter('./src/app', { initialUrl: '/add-vehicle' });
    await screen.findByRole('header', { name: 'Añadir vehículo' });
    await type(/^Matrícula ·/, '1234bcd');
    await type(/^Bastidor/, 'WVWZZZ1KZ6W123456');
    await choose('Gasolina');
    await type('Marca', 'Seat');
    await type('Modelo', 'Ibiza');
    await type('Año', '2020');
    await press('Guardar y continuar');

    expect(
      await screen.findByText('Ya tienes un coche con esta matrícula.')
    ).toBeTruthy();
  });

  it('primera lectura: manda km y uso, y vuelve a Inicio', async () => {
    useActiveVehicle.setState({ vehicleId: 'vehicle-4' });
    const add = jest.spyOn(endpoints.vehicles, 'addReading');
    await renderRouter('./src/app', { initialUrl: '/calibrate-km' });
    await screen.findByText('Uso habitual estimado');
    await type('Lectura actual del cuadro de mandos', '35000');
    await choose(/Autovía/);
    await press('Guardar y activar semáforo');

    expect(await screen.findByRole('tab', { name: 'Inicio' })).toBeTruthy();
    expect(add.mock.calls[0][1]).toMatchObject({
      km: 35000,
      usageProfile: 'INTENSIVE',
    });
  });

  it('recordatorio: "Es correcto" confirma con un toque y cuenta lo andado', async () => {
    const add = jest.spyOn(endpoints.vehicles, 'addReading');
    await renderRouter('./src/app', { initialUrl: '/calibrate-km' });
    await userEvent.press(
      await screen.findByRole('button', { name: 'Es correcto' })
    );

    expect(await screen.findByText(/esperábamos/)).toBeTruthy();
    expect(add.mock.calls[0][1]).toMatchObject({ km: 124500 });
    expect(add.mock.calls[0][1]).not.toHaveProperty('usageProfile');
  });

  it('recordatorio: menos km que la última vez se avisa en el campo', async () => {
    await renderRouter('./src/app', { initialUrl: '/calibrate-km' });
    await screen.findByRole('button', { name: 'Es correcto' });
    await type('Kilometraje real en el cuadro hoy', '1000');
    await press('Confirmar calibración');

    expect(await screen.findByText(/Son menos kilómetros/)).toBeTruthy();
  });

  it('sin conexión: se queda pendiente, y al volver se envía una sola vez con la misma clave', async () => {
    const add = jest.spyOn(endpoints.vehicles, 'addReading');
    await renderRouter('./src/app', { initialUrl: '/calibrate-km' });
    await screen.findByRole('button', { name: 'Es correcto' });
    db.offline = true;
    await press('Es correcto');
    expect(await screen.findByText('Guardado en tu móvil')).toBeTruthy();
    expect(useOutbox.getState().items).toHaveLength(1);

    db.offline = false;
    expect(await useOutbox.getState().flush()).toEqual(['vehicle-1']);
    expect(useOutbox.getState().items).toHaveLength(0);
    expect(add.mock.calls[1][2]).toBe(add.mock.calls[0][2]);
  });

  it('garaje vacío: invita a añadir el primero', async () => {
    resetMock(true);
    await renderRouter('./src/app', { initialUrl: '/calibrate-km' });
    const action = await screen.findByRole('button', {
      name: '+ Añadir vehículo',
    });
    expect(screen.getByText('¡Comienza vinculando tu coche!')).toBeTruthy();
    await userEvent.press(action);
    expect(
      await screen.findByRole('header', { name: 'Identifica tu vehículo' })
    ).toBeTruthy();
  });
});
