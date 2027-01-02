/** Troca as partes nativas, que não existem fora do celular, por versões simuladas. */

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('@maplibre/maplibre-react-native', () => jest.requireActual('./mapaSimulado'));

// Por padrão, o aparelho tem internet.
jest.mock('expo-network', () => ({
  useNetworkState: jest.fn(() => ({ isConnected: true, isInternetReachable: true })),
}));

// Por padrão, a pessoa ainda não respondeu se permite usar a localização.
jest.mock('expo-location', () => ({
  Accuracy: { Balanced: 3 },
  getForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestForegroundPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  watchPositionAsync: jest.fn(async () => ({ remove: jest.fn() })),
}));

// Por padrão, a pessoa já viu o passo a passo e o app abre direto na lista.
jest.mock('../src/services/passoAPassoService', () => ({
  passoAPassoJaVisto: async () => true,
  marcarPassoAPassoComoVisto: async () => {},
}));
