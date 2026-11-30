// jest.setup.js - roda antes de cada arquivo de teste.
//
// Aqui so entram os dubles de modulos NATIVOS que o app inteiro usa e que
// nao existem fora do celular. Mock de periferico (camera, GPS,
// biometria, Bluetooth) NAO fica aqui: cada teste de cenario de falha
// declara o seu, para dar para ler o teste sozinho.

// AsyncStorage guarda preferencias e o mapa dos lembretes. A propria
// biblioteca traz uma versao em memoria para testes.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
