import * as ImagePicker from 'expo-image-picker';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { BAY_POINTS } from '../features/preventive/EngineBay';
import { partLook } from '../i18n/parts';
import { useAttachments } from '../store/attachments';
import { privateVehicles } from '../store/privateVehicle';
import { openApp, press, signInFresh } from '../testing';

const pickPhoto = (uri: string) =>
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
    canceled: false,
    assets: [
      { uri, fileName: uri, mimeType: 'image/jpeg', width: 400, height: 300 },
    ],
  } as never);
const saved = () => privateVehicles.read('vehicle-1');

describe('foto del motor', () => {
  it('toda pieza que se coloca explica cómo reconocerla', () => {
    const codes = Object.values(BAY_POINTS).flatMap(Object.keys);
    expect(codes.filter((code) => !partLook[code])).toEqual([]);
  });

  beforeEach(async () => {
    await signInFresh();
    await privateVehicles.remove('vehicle-1');
  });
  afterEach(() => jest.restoreAllMocks());

  it('coloca los numeros donde se toca, los guarda y se pueden quitar', async () => {
    pickPhoto('motor.jpg');
    await openApp('/engine-photo');
    await press('Elegir de la galería');
    const photo = await screen.findByLabelText(/Foto de tu motor/);
    await fireEvent(photo, 'layout', {
      nativeEvent: { layout: { width: 200, height: 150 } },
    });
    await fireEvent.press(photo, {
      nativeEvent: { locationX: 50, locationY: 75 },
    });
    expect(await screen.findByText('1 de 6 colocadas')).toBeTruthy();
    // Pasa sola a la siguiente pieza y dice como reconocerla
    expect(screen.getByText(partLook.COOLANT)).toBeTruthy();
    expect(
      screen.getByRole('radio', { name: '2 · Líquido refrigerante' })
    ).toBeChecked();
    await fireEvent.press(photo, {
      nativeEvent: { locationX: 400, locationY: -5 },
    });
    expect(await screen.findByText('2 de 6 colocadas')).toBeTruthy();
    expect((await saved()).enginePoints).toEqual({
      ENGINE_OIL: [0.25, 0.5],
      COOLANT: [1, 0], // Nunca fuera de la foto
    });
    await fireEvent.press(
      screen.getByRole('radio', { name: '1 · Aceite de motor y filtro' })
    );
    await press('Quitar este número');
    expect(await screen.findByText('1 de 6 colocadas')).toBeTruthy();
  });

  it('al quitarla borra el archivo y los numeros', async () => {
    pickPhoto('motor2.jpg');
    await openApp('/engine-photo');
    await press('Elegir de la galería');
    await press('Quitar la foto');
    expect(await screen.findByText(/Haz una foto desde arriba/)).toBeTruthy();
    await waitFor(() => expect(useAttachments.getState().items).toEqual({}));
    expect((await saved()).engineFile).toBeNull();
  });

  it('sin permiso de cámara lo dice', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as never);
    await openApp('/engine-photo');
    await press('Hacer foto');
    expect(await screen.findByText(/cámara/)).toBeTruthy();
  });
});
