import { Linking, Platform } from 'react-native';

const QUERY = encodeURIComponent('taller mecánico');

/** Abre los mapas del movil con talleres cerca. AutoCheck no recomienda ninguno ni ve tu ubicacion. */
export async function openWorkshops() {
  const web = `https://www.google.com/maps/search/?api=1&query=${QUERY}`;
  const native = Platform.select({
    ios: `maps:0,0?q=${QUERY}`,
    android: `geo:0,0?q=${QUERY}`,
  });
  try {
    await Linking.openURL(native ?? web);
  } catch {
    await Linking.openURL(web); // Sin app de mapas: en el navegador
  }
}
