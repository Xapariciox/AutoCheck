// ==============================================================================
// CONFIGURACION MAESTRA DE JEST - TESTING UNITARIO (AutoCheck Mobile)
// ==============================================================================
//
// ¿QUE HAGO EN ESTE ARCHIVO?
// Aqui defino como corre Jest cuando lanzo npm test en la terminal.
// Configure una estrategia hibrida para tener la maxima velocidad posible:
// 
// 1. Tomo el preset oficial de jest-expo (...jestExpoPreset) para que Babel se
//    encargue de los modulos de React Native y librerias externas de node_modules.
// 2. Para todo el codigo que escribo en TypeScript dentro de src/ (.ts y .tsx),
//    uso el compilador @swc/jest escrito en Rust. Esto hace que mis componentes
//    se transformen al instante sin la lentitud tipica de Babel.
// 3. Conecto este archivo con jest.setup.js para limpiar estado antes de cada prueba.
//
// ==============================================================================

const jestExpoPreset = require('jest-expo/jest-preset');

module.exports = {
  // 1. Heredo el entorno base de Expo con mocks nativos (fuentes, plataforma, etc.)
  ...jestExpoPreset,

  transform: {
    // Mantengo los transformadores de Babel que Expo necesita para librerias externas
    ...jestExpoPreset.transform,

    // Uso SWC en Rust para compilar mi codigo TypeScript a velocidad maxima
    '^.+\\.(ts|tsx)$': [
      '@swc/jest',
      {
        jsc: {
          parser: {
            syntax: 'typescript',
            tsx: true,
          },
          transform: {
            react: {
              runtime: 'automatic', // JSX automatico sin obligarme a importar React en cada archivo
            },
          },
        },
      },
    ],

    // MSW v3 y algunas de sus dependencias (rettime, @mswjs) publican solo
    // archivos .mjs sin fallback CommonJS. Babel los transforma a CJS para
    // que Jest pueda requerirlos. Reutilizamos el mismo babel-jest + preset
    // de Expo que ya usa jest-expo internamente para archivos .js/.ts.
    '^.+\\.mjs$': [
      require.resolve('jest-expo/node_modules/babel-jest'),
      {
        presets: [
          // Ruta absoluta directa para evitar que el campo "exports" de expo
          // bloquee el acceso a su node_modules/babel-preset-expo interno.
          `${__dirname}/node_modules/expo/node_modules/babel-preset-expo/build/index.js`,
        ],
      },
    ],
  },

  // 2. Archivo de arranque que limpio antes de cada suite de pruebas
  // Los iconos publican dos versiones y Jest elige la moderna (ESM), que no sabe leer
  moduleNameMapper: {
    ...jestExpoPreset.moduleNameMapper,
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },

  // Un proceso por nucleo satura el equipo y los tests que abren la app entera caducan
  maxWorkers: '40%',

  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],

  // 5. MSW v3, @tanstack/react-query y sus dependencias son paquetes ESM puros.
  //    Babel necesita transformarlos para que Jest (CommonJS) pueda cargarlos.
  //    La lista cubre toda la cadena de dependencias de MSW identificada en
  //    el proyecto (no añadir paquetes sin verificar).
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|standard-navigation|msw|@mswjs/interceptors|@msw/url|@open-draft/until|until-async|cookie|rettime|headers-polyfill|set-cookie-parser|@tanstack/query-core|@tanstack/react-query|axios))',
    '/node_modules/react-native-reanimated/plugin/',
    '/node_modules/@react-native/babel-preset/',
  ],

  // 3. Carpetas que excluyo para no malgastar memoria ni tiempo de CPU
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.expo/'],

  // 4. Archivos que tomo en cuenta para medir la cobertura de codigo
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/testing.tsx', // Ayudas de los tests, no es codigo de la app
  ],
};
