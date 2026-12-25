// ==============================================================================
// CONFIGURACION PREVIA Y LIMPIEZA DE JEST (jest.setup.js)
// ==============================================================================
//
// ¿QUE HAGO EN ESTE ARCHIVO?
// Este script lo configure para que Jest lo ejecute automaticamente antes de cada
// suite de pruebas (gracias a setupFilesAfterEnv en jest.config.js).
//
// Mis dos objetivos aqui son:
// 1. Limpiar los mocks y funciones espias despues de cada prueba individual. Si en
//    el test 1 simulo que toco un boton 2 veces, en el test 2 el contador vuelve a 0
//    para no tener resultados falsos.
// 2. Filtrar warnings de consola que no son errores reales. Node no tiene pantalla
//    ni GPU, asi que React Native suelta advertencias con useNativeDriver que solo
//    ensucian la salida. Con este filtro la terminal se mantiene limpia.
//
// ==============================================================================

/* global jest, afterEach */

// 1. Reseteo de funciones espias y mocks despues de cada prueba
afterEach(() => {
  jest.clearAllMocks();
});

// 2. Filtro advertencias cosmeticas de animaciones nativas en Node
const originalWarn = console.warn;
console.warn = (...args) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('Animated: `useNativeDriver`') ||
     args[0].includes('Sending `onAnimatedValueUpdate`'))
  ) {
    return;
  }
  originalWarn(...args);
};

// expo-secure-store es codigo nativo: en los tests lo sustituyo por un almacen en memoria
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: async (key) => store.get(key) ?? null,
    setItemAsync: async (key, value) => void store.set(key, value),
    deleteItemAsync: async (key) => void store.delete(key),
  };
});

// expo-file-system tambien es nativo: archivos en memoria con lo poco que usa la app
jest.mock('expo-file-system', () => {
  const files = new Map();
  const join = (parts) =>
    parts.map((part) => (typeof part === 'string' ? part : part.uri)).join('/');
  class File {
    constructor(...parts) {
      this.uri = join(parts);
    }
    get exists() {
      return files.has(this.uri);
    }
    get size() {
      return this.exists ? files.get(this.uri).length : 0;
    }
    get name() {
      return this.uri.split('/').pop();
    }
    text() {
      return Promise.resolve(files.get(this.uri));
    }
    bytes() {
      return Promise.resolve(new TextEncoder().encode(files.get(this.uri) ?? ''));
    }
    writeSync(content) {
      files.set(this.uri, content);
    }
    copy(target) {
      files.set(target.uri, files.get(this.uri) ?? 'contenido');
      return Promise.resolve();
    }
    delete() {
      files.delete(this.uri);
    }
  }
  class Directory {
    constructor(...parts) {
      this.uri = join(parts);
      this.exists = true;
    }
    create() {}
    delete() {
      for (const uri of files.keys()) if (uri.startsWith(this.uri + '/')) files.delete(uri);
    }
  }
  return { File, Directory, Paths: { document: { uri: 'documentos' }, cache: { uri: 'cache' } } };
});

// Los tests que abren la app entera tardan mas de 1 s (el limite de serie) si el equipo va cargado
require('@testing-library/react-native').configure({ asyncUtilTimeout: 30000 });

// Camara, galeria, documentos, PDF y compartir: cada test decide lo que devuelven
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(async () => ({ canceled: true, assets: null })),
  launchImageLibraryAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));
jest.mock('expo-document-picker', () => ({
  getDocumentAsync: jest.fn(async () => ({ canceled: true, assets: null })),
}));
jest.mock('expo-print', () => ({ printToFileAsync: jest.fn(async () => ({ uri: 'cache/informe.pdf' })) }));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  digest: async (_algorithm, bytes) =>
    new Uint8Array(require('crypto').createHash('sha256').update(bytes).digest()).buffer,
}));
jest.mock('react-native-qrcode-svg', () => ({
  __esModule: true,
  default: ({ getRef }) => {
    getRef?.({ toDataURL: (callback) => callback('UVI=') });
    return null;
  },
}));
// La primera vez, o tras tocar la configuracion, Jest traduce todas las librerias y tarda
jest.setTimeout(120000);

// Fuerzo el adaptador HTTP nativo de Axios en el entorno de test.
// jest-expo registra el XMLHttpRequest de React Native como global, y Axios v1
// lo detecta y lo prioriza sobre el adaptador 'http'. El XHR de RN en Node no
// es funcional, por lo que MSW no puede interceptar las peticiones.
// Importamos el adaptador 'http' directamente para que MSW (setupServer)
// pueda interceptar las peticiones vía http.request de Node.
const { default: httpAdapter } = require('axios/lib/adapters/http.js');
const axios = require('axios');
axios.defaults.adapter = httpAdapter;

