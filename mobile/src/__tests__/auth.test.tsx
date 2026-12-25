import { screen, userEvent } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { endpoints } from '../api/endpoints';
import { mockSession, mockUser } from '../api/mock/data';
import { resetMock } from '../api/mock/state';
import { useSession } from '../store/session';

const type = (label: string, text: string) =>
  userEvent.type(screen.getByLabelText(label), text);
const press = (name: string | RegExp) =>
  userEvent.press(screen.getByRole('button', { name }));

describe('acceso', () => {
  beforeEach(async () => {
    await useSession.getState().signOut();
  });
  afterEach(() => jest.restoreAllMocks());

  it('login: avisa de los campos mal y no llama al servidor', async () => {
    const login = jest.spyOn(endpoints.auth, 'login');
    await renderRouter('./src/app', { initialUrl: '/login' });
    await screen.findByRole('header', { name: 'Bienvenido de nuevo' });
    await type('Correo electrónico', 'sin-arroba');
    await press('Iniciar sesión');

    expect(await screen.findByText('Escribe un correo válido.')).toBeTruthy();
    expect(screen.getByText('Escribe tu contraseña.')).toBeTruthy();
    expect(login).not.toHaveBeenCalled();
  });

  it('login: con la contraseña mal lo dice sin aclarar si el correo existe', async () => {
    await renderRouter('./src/app', { initialUrl: '/login' });
    await screen.findByRole('header', { name: 'Bienvenido de nuevo' });
    await type('Correo electrónico', 'carlos@ejemplo.com');
    await type('Contraseña', 'incorrecta');
    await press('Iniciar sesión');

    expect(
      await screen.findByText('El correo o la contraseña no son correctos.')
    ).toBeTruthy();
    expect(useSession.getState().status).toBe('signedOut');
  });

  it('login: con los datos bien entra a Inicio', async () => {
    await renderRouter('./src/app', { initialUrl: '/login' });
    await screen.findByRole('header', { name: 'Bienvenido de nuevo' });
    await type('Correo electrónico', 'carlos@ejemplo.com');
    await type('Contraseña', 'Simulada1');
    await press('Iniciar sesión');

    expect(await screen.findByRole('tab', { name: 'Inicio' })).toBeTruthy();
  });

  it('login: los coches de ejemplo son solo de Carlos', async () => {
    await renderRouter('./src/app', { initialUrl: '/login' });
    await screen.findByRole('header', { name: 'Bienvenido de nuevo' });
    await type('Correo electrónico', 'ana@ejemplo.com');
    await type('Contraseña', 'Simulada1');
    await press('Iniciar sesión');

    expect(
      await screen.findByText('¡Comienza vinculando tu coche!')
    ).toBeTruthy();
    expect(await endpoints.vehicles.list()).toEqual([]);
  });

  it('una cuenta nueva sigue sin coches ajenos al volver a abrir la app', async () => {
    resetMock();
    await useSession.getState().signIn({
      ...mockSession,
      user: {
        ...mockUser,
        id: 'user-ana',
        name: 'Ana',
        email: 'ana@ejemplo.com',
      },
    });
    resetMock(); // La app se cierra: el simulador vuelve a empezar

    expect(await endpoints.vehicles.list()).toEqual([]);
    await useSession.getState().signIn(mockSession);
    expect(await endpoints.vehicles.list()).toHaveLength(4);
  });

  it('registro: marca las reglas y exige aceptar la privacidad', async () => {
    const register = jest.spyOn(endpoints.auth, 'register');
    await renderRouter('./src/app', { initialUrl: '/register' });
    await screen.findByRole('header', { name: 'Crea tu cuenta' });
    await type('Nombre y apellidos', 'Ana Ruiz');
    await type('Correo electrónico', 'ana@ejemplo.com');
    await type('Contraseña', 'abcdefg1');

    expect(screen.getByLabelText('1 número: cumplida')).toBeTruthy();
    expect(screen.getByLabelText('1 mayúscula: falta')).toBeTruthy();

    await press('Crear cuenta');
    expect(await screen.findByText(/no cumple las tres reglas/)).toBeTruthy();
    expect(screen.getByText(/Tienes que aceptar la privacidad/)).toBeTruthy();
    expect(register).not.toHaveBeenCalled();
  });

  it('registro: el correo repetido sale junto a su campo', async () => {
    await renderRouter('./src/app', { initialUrl: '/register' });
    await screen.findByRole('header', { name: 'Crea tu cuenta' });
    await type('Nombre y apellidos', 'Ana Ruiz');
    await type('Correo electrónico', 'repetido@ejemplo.com');
    await type('Contraseña', 'Abcdefg1');
    await userEvent.press(screen.getByRole('checkbox'));
    await press('Crear cuenta');

    expect(
      await screen.findByText('Ya hay una cuenta con este correo.')
    ).toBeTruthy();
    expect(useSession.getState().status).toBe('signedOut');
  });

  it('recuperar: responde lo mismo exista o no el correo', async () => {
    await renderRouter('./src/app', { initialUrl: '/forgot-password' });
    await screen.findByRole('header', { name: 'Recupera tu contraseña' });
    await type('Correo electrónico', 'nadie@ejemplo.com');
    await press('Enviar enlace');

    expect(
      await screen.findByText(/Si hay una cuenta con ese correo/)
    ).toBeTruthy();
  });

  it('contraseña nueva: tienen que coincidir y luego se guarda', async () => {
    await renderRouter('./src/app', {
      initialUrl: '/reset-password?token=abc',
    });
    await screen.findByRole('header', { name: 'Nueva contraseña' });
    await type('Contraseña nueva', 'Abcdefg1');
    await type('Repite la contraseña', 'Abcdefg2');
    await press('Guardar contraseña');
    expect(
      await screen.findByText('Las dos contraseñas no coinciden.')
    ).toBeTruthy();

    await userEvent.clear(screen.getByLabelText('Repite la contraseña'));
    await type('Repite la contraseña', 'Abcdefg1');
    await press('Guardar contraseña');
    expect(await screen.findByText(/Contraseña cambiada/)).toBeTruthy();
  });

  it('contraseña nueva: sin enlace válido ofrece pedir otro', async () => {
    await renderRouter('./src/app', { initialUrl: '/reset-password' });
    expect(await screen.findByText(/Este enlace ha caducado/)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Pedir otro enlace' })
    ).toBeTruthy();
  });
});
