import { act, screen, waitFor } from '@testing-library/react-native';
import { db } from '../api/mock/state';
import { useAttachments } from '../store/attachments';
import { deviceFiles } from '../store/deviceFiles';
import { useOutbox } from '../store/outbox';
import { privateVehicles } from '../store/privateVehicle';
import { cleanSharedFiles, exportFile } from '../store/sharedFiles';
import { useSession } from '../store/session';
import { choose, fill, openApp, press, signInFresh } from '../testing';

const VIN = 'VF1JK0A0642189034';
const privateData = {
  vin: VIN,
  segment: null,
  ownerName: null,
  ownerRelation: null,
  itvFile: null,
  engineFile: null,
  enginePoints: {},
  insuranceFile: null,
};
const attachment = {
  hash: 'a'.repeat(64),
  fileName: 'a.pdf',
  name: 'factura.pdf',
  mimeType: 'application/pdf',
  size: 2_097_152,
  vehicleId: 'vehicle-1',
};
const reading = (km: number) => ({
  kind: 'ODOMETER' as const,
  body: { km, readAt: new Date().toISOString() },
  key: `clave-${km}`,
  userId: useSession.getState().user?.id ?? '',
  vehicleId: 'vehicle-1',
  createdAt: new Date().toISOString(),
  errorCode: null,
});

describe('perfil, ficha y avisos', () => {
  beforeEach(signInFresh);
  afterEach(() => jest.restoreAllMocks());

  it('cambia el nombre', async () => {
    await openApp('/profile');
    await press('Cambiar nombre');
    await fill('Nombre y apellidos', 'Ana Ruiz');
    await press('Guardar');
    expect(await screen.findByText('Ana Ruiz')).toBeTruthy();
    expect(db.user.name).toBe('Ana Ruiz');
  });

  it('fechas de ITV y seguro: valida y guarda', async () => {
    await openApp('/vehicle-docs');
    await fill(/Próxima ITV/, '31/02/2027');
    await press('Guardar fechas');
    expect(await screen.findByText(/una fecha que exista/)).toBeTruthy();
    await fill(/Próxima ITV/, '10/03/2030');
    await press('Guardar fechas');
    expect(await screen.findByText('Fechas guardadas.')).toBeTruthy();
    expect(db.statuses['vehicle-1'].deadlines).toMatchObject([
      { type: 'ITV', dueDate: '2030-03-10' },
    ]);
  });

  it('eliminar un coche pide confirmación y borra también lo del móvil', async () => {
    await privateVehicles.write('vehicle-1', privateData);
    useAttachments.setState({ items: { [attachment.hash]: attachment } });
    await openApp('/vehicle-docs');
    await press('Eliminar vehículo');
    expect(db.vehicles).toHaveLength(4);
    await press('Sí, eliminar este vehículo');

    await waitFor(() => expect(db.vehicles).toHaveLength(3));
    await waitFor(() => expect(useAttachments.getState().items).toEqual({}));
    expect((await privateVehicles.read('vehicle-1')).vin).toBeNull();
    expect(
      await screen.findByRole('button', { name: /Matrícula 5678/ })
    ).toBeTruthy();
  });

  it('si el servidor falla al eliminar, no se borra nada del móvil', async () => {
    await privateVehicles.write('vehicle-1', privateData);
    await openApp('/vehicle-docs');
    await screen.findByText(VIN);
    db.offline = true;
    await press('Eliminar vehículo');
    await press('Sí, eliminar este vehículo');
    expect(await screen.findByText(/No hay conexión/)).toBeTruthy();
    expect((await privateVehicles.read('vehicle-1')).vin).toBe(VIN);
  });

  it('eliminar la cuenta borra los datos y vuelve al acceso', async () => {
    await privateVehicles.write('vehicle-1', privateData);
    await openApp('/profile');
    await press('Borrar cuenta');
    expect(
      await screen.findByRole('button', { name: 'Borrar mi cuenta' })
    ).toBeDisabled();
    await fill('Escribe BORRAR para confirmar', 'BORRAR');
    await press('Borrar mi cuenta');
    expect(await screen.findByText('Bienvenido de nuevo')).toBeTruthy();
    expect((await privateVehicles.read('vehicle-1')).vin).toBeNull();
    expect(useSession.getState().tokens).toBeNull();
  });

  it('exportar: incluye lo que solo está en el móvil y la copia se borra al volver a abrir', async () => {
    await privateVehicles.write('vehicle-1', privateData);
    await openApp('/profile');
    await screen.findByRole('radio', { name: /Mégane/ }); // El boton espera a tener los coches
    await press('Exportar mis datos');
    expect(await screen.findByText('Archivo creado.')).toBeTruthy();
    expect(await exportFile().text()).toContain(VIN);
    await cleanSharedFiles();
    expect(exportFile().exists).toBe(false);
  });

  it('avisos: filtra, marca leídas y abre la ficha del coche del aviso', async () => {
    await openApp('/notifications');
    await choose('No leídas (2)');
    await press(/^ITV · en 28 días/);
    expect(await screen.findByText('Datos del vehículo')).toBeTruthy();
    expect(screen.getByText(/Golf/)).toBeTruthy();
    expect(db.notifications.filter(({ read }) => !read)).toHaveLength(1);
  });
});

describe('sin conexión', () => {
  beforeEach(signInFresh);
  afterEach(() => jest.useRealTimers());

  it('lo pendiente se ve en Inicio y se envía solo al volver la red', async () => {
    db.offline = false;
    await openApp('/');
    await screen.findByText('Todo en orden');
    db.offline = true;
    await act(() => useOutbox.getState().add(reading(125000)));
    expect(
      await screen.findByText('1 cambio pendiente de enviar')
    ).toBeTruthy();

    db.offline = false;
    await act(() => useOutbox.getState().add(reading(125100))); // sigue habiendo pendientes
    await waitFor(() => expect(useOutbox.getState().items).toHaveLength(0), {
      timeout: 40_000,
    });
    expect(await screen.findByText(/125\.100 km/)).toBeTruthy();
  });

  it('abre sin red con lo último visto, sin guardar el bastidor completo', async () => {
    await privateVehicles.write('vehicle-1', privateData);
    await openApp('/');
    await screen.findByText('Todo en orden');
    await waitFor(
      async () =>
        expect(await deviceFiles.read('ultimo-estado', null)).not.toBeNull(),
      { timeout: 5000 }
    );
    expect(
      JSON.stringify(await deviceFiles.read('ultimo-estado', null))
    ).not.toContain(VIN);

    await screen.unmount();
    db.offline = true;
    await openApp('/');
    expect(await screen.findByText('Todo en orden')).toBeTruthy();
    expect(await screen.findByText('Sin conexión con AutoCheck')).toBeTruthy();
  });

  it('al cerrar sesión se borra lo último visto', async () => {
    await deviceFiles.write('ultimo-estado', { userId: 'x', state: {} });
    await openApp('/profile');
    await press('Cerrar sesión');
    expect(await screen.findByText('Bienvenido de nuevo')).toBeTruthy();
    await waitFor(async () =>
      expect(await deviceFiles.read('ultimo-estado', null)).toBeNull()
    );
  });
});
