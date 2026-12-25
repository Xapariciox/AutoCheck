import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { act, screen, waitFor } from '@testing-library/react-native';
import { endpoints } from '../api/endpoints';
import { db } from '../api/mock/state';
import { useAttachments } from '../store/attachments';
import { useOutbox } from '../store/outbox';
import { todayIso } from '../utils/date';
import { choose, fill, openApp, press, signInFresh } from '../testing';

describe('historial y Pasaporte', () => {
  beforeEach(signInFresh);
  afterEach(() => jest.restoreAllMocks());

  it('filtra por tipo y abre el detalle', async () => {
    await openApp('/history');
    expect(await screen.findByText('4 registros')).toBeTruthy();
    await choose('ITV');
    expect(await screen.findByText('1 registro')).toBeTruthy();
    await press(/85\.000.*ITV/);
    expect(await screen.findByText('ITV Madrid')).toBeTruthy();
    expect(screen.getByText('45 €')).toBeTruthy();
  });

  it('coche sin registros: invita a apuntar el primero', async () => {
    await openApp('/history', 'vehicle-3');
    expect(await screen.findByText('Tu historial empieza aquí')).toBeTruthy();
  });

  it('avisa de lo que falta y no guarda', async () => {
    const add = jest.spyOn(endpoints.passport, 'add');
    await openApp('/add-maintenance');
    await fill('Fecha (DD/MM/AAAA)', '31/02/2026');
    await fill('Coste (opcional)', '12,345');
    await press('Guardar en Historial');
    expect(await screen.findByText('Elige qué se ha hecho.')).toBeTruthy();
    expect(screen.getByText(/una fecha que exista/)).toBeTruthy();
    expect(screen.getByText(/145 o 145,50/)).toBeTruthy();
    expect(add).not.toHaveBeenCalled();
  });

  it('con foto: al servidor solo va la huella, nunca el archivo ni su nombre', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        {
          uri: 'galeria/a.jpg',
          fileName: 'factura_carlos.jpg',
          mimeType: 'image/jpeg',
          width: 1,
          height: 1,
        },
      ],
    } as never);
    const add = jest.spyOn(endpoints.passport, 'add');
    await openApp('/add-maintenance');
    await choose('Frenos');
    await press('Galería');
    expect(await screen.findByText('factura_carlos.jpg')).toBeTruthy();
    await press('Guardar en Historial');

    expect(await screen.findByText('5 registros')).toBeTruthy();
    const sent = add.mock.calls[0][1];
    expect(sent.invoiceHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(sent)).not.toContain('factura_carlos');
  });

  it('quitar la foto sin guardar la borra del móvil', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [
        { uri: 'galeria/b.jpg', fileName: 'otra.jpg', width: 1, height: 1 },
      ],
    } as never);
    await openApp('/history'); // Deja cargados los registros
    await press('Nuevo registro');
    await press('Galería');
    await screen.findByText('otra.jpg');
    expect(Object.keys(useAttachments.getState().items)).toHaveLength(1);
    await press('Quitar');
    await waitFor(() => expect(useAttachments.getState().items).toEqual({}));
  });

  it('corregir un registro y quitarle la factura no borra el archivo del original', async () => {
    const hash = 'b'.repeat(64);
    db.records['vehicle-1'].filter(
      ({ id }) => id === 'record-2'
    )[0].invoiceHash = hash;
    await openApp('/maintenance/record-2');
    await screen.findByText(/no está en este móvil/);
    await act(async () =>
      useAttachments.setState({
        items: {
          [hash]: {
            hash,
            fileName: 'b.pdf',
            name: 'frenos.pdf',
            mimeType: 'application/pdf',
            size: 1,
            vehicleId: 'vehicle-1',
          },
        },
      })
    );
    await press('Corregir este registro');
    await press('Quitar');
    expect(await screen.findByRole('button', { name: 'Galería' })).toBeTruthy();
    expect(useAttachments.getState().items[hash]).toBeDefined();
  });

  it('sin permiso de cámara lo explica', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);
    await openApp('/add-maintenance');
    await press('Cámara');
    expect(
      await screen.findByText(/Sin permiso no podemos abrir la cámara/)
    ).toBeTruthy();
  });

  it('corregir no borra: el viejo queda marcado y enlazado', async () => {
    await openApp('/maintenance/record-2');
    await press('Corregir este registro');
    expect((await screen.findByLabelText('Coste (opcional)')).props.value).toBe(
      '62'
    );
    await fill('Coste (opcional)', '70');
    await press('Guardar en Historial');

    expect(await screen.findByText('5 registros')).toBeTruthy();
    expect(screen.getByText('Corregido')).toBeTruthy();
    const [old] = db.records['vehicle-1'].filter(({ id }) => id === 'record-2');
    expect(old.costCents).toBe(6200);
    expect(old.voidedByRecordId).toBeTruthy();
  });

  it('sin conexión: queda a la vista como pendiente; si el servidor lo rechaza, se corrige y se reenvía', async () => {
    await openApp('/add-maintenance');
    await choose('Neumáticos');
    await fill('Kilometraje', '900000');
    db.offline = true;
    await press('Guardar en Historial');
    expect(await screen.findByText('Guardado en tu móvil')).toBeTruthy();

    db.offline = false;
    await useOutbox.getState().flush();
    expect(useOutbox.getState().items[0].errorCode).toBe('KM_INVALID');

    await screen.unmount();
    await openApp('/pending');
    expect(
      await screen.findByText(/no cuadran con los de tu coche/)
    ).toBeTruthy();
    // El ultimo cambio real fue con 122.000: no deja reenviarlo asi
    await fill('Kilometraje', '121000');
    await press('Guardar y reenviar');
    expect(
      await screen.findByText(/hay un registro con 122\.000/)
    ).toBeTruthy();
    expect(db.records['vehicle-1']).toHaveLength(4);
    await fill('Kilometraje', '124600');
    await press('Guardar y reenviar');
    expect(await screen.findByText('Todo enviado')).toBeTruthy();
    expect(
      db.records['vehicle-1'].filter(({ km }) => km === 124600)
    ).toHaveLength(1);
  });

  it('no guarda km menores que los de un registro anterior, y lo dice en el campo', async () => {
    const add = jest.spyOn(endpoints.passport, 'add');
    await openApp('/history');
    await press('Nuevo registro');
    await choose('Frenos');
    await fill('Kilometraje', '5');
    await press('Guardar en Historial');
    expect(
      await screen.findByText(/hay un registro con 122\.000/)
    ).toBeTruthy();
    expect(add).not.toHaveBeenCalled();

    // El mismo dato con una fecha antigua si vale
    const [oldest] = db.records['vehicle-1'].slice(-1);
    const [year, month, day] = oldest.date.split('-');
    await fill('Fecha (DD/MM/AAAA)', `${day}/${month}/${Number(year) - 1}`);
    await press('Guardar en Historial');
    expect(await screen.findByText('5 registros')).toBeTruthy();
    expect(add.mock.calls[0][1].km).toBe(5);
  });

  it('al corregir se compara con los demás, no con el que se corrige', async () => {
    await openApp('/maintenance/record-2');
    await press('Corregir este registro');
    await fill('Kilometraje', '125000');
    await press('Guardar en Historial');
    expect(
      await screen.findByText(/hay un registro con 122\.000/)
    ).toBeTruthy();
    // Menos que el corregido (105.200), que ya no cuenta
    await fill('Kilometraje', '104000');
    await press('Guardar en Historial');
    expect(await screen.findByText('5 registros')).toBeTruthy();
  });

  it('un registro real puede tener menos km que una Revisión de Salida anterior', async () => {
    const [certificate] = db.records['vehicle-1'];
    expect(certificate).toMatchObject({ kind: 'TRIP_CERTIFICATE', km: 124500 });
    await openApp('/add-maintenance');
    await choose('Frenos');
    await fill('Kilometraje', '124100');
    await press('Guardar en Historial');
    expect(await screen.findByText('5 registros')).toBeTruthy();
    expect(db.records['vehicle-1'][0].km).toBe(124100);
  });

  it('desde la cola, el servidor rechaza los km que no encajan y se explica', async () => {
    const [{ id: _id, hash: _hash, voidedByRecordId: _voided, ...body }] =
      db.records['vehicle-1'].filter(({ id }) => id === 'record-3');
    await useOutbox.getState().add({
      kind: 'RECORD',
      body: { ...body, date: todayIso(), km: 5 },
      key: 'cola-1',
      userId: db.user.id,
      vehicleId: 'vehicle-1',
      createdAt: new Date().toISOString(),
      errorCode: null,
    });
    await useOutbox.getState().flush();
    expect(useOutbox.getState().items[0].errorCode).toBe('KM_OUT_OF_ORDER');
    expect(db.records['vehicle-1']).toHaveLength(4);
    await openApp('/pending');
    expect(
      await screen.findByText(/no encajan con otros registros/)
    ).toBeTruthy();
  });

  it('PDF: sale con el título acordado, avisa de que es simulado y escapa lo que escribe el usuario', async () => {
    db.records['vehicle-1'][1].workshop = '<b>Taller</b>';
    await openApp('/passport');
    expect(await screen.findByText('Historial registrado')).toBeTruthy();
    await press('Exportar informe en PDF');
    await press('Crear PDF y compartir');
    expect(await screen.findByText('Informe creado.')).toBeTruthy();

    const html =
      jest.mocked(Print.printToFileAsync).mock.calls[0][0]?.html ?? '';
    expect(html).toContain('Informe de mantenimiento AutoCheck');
    expect(html).toContain('DATOS SIMULADOS');
    expect(html).toContain('&#60;b&#62;Taller');
    expect(html).not.toMatch(/certificad|oficial|garantizad|íntegro/i);
    expect(Sharing.shareAsync).toHaveBeenCalled();
  });

  it('si el historial no cuadra, no deja exportar', async () => {
    jest
      .spyOn(endpoints.passport, 'verify')
      .mockResolvedValue({ valid: false, records: 4 });
    await openApp('/passport');
    expect(await screen.findByText('El historial no cuadra')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Exportar informe en PDF' })
    ).toBeDisabled();
  });
});
