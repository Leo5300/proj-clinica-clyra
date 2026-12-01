// src/testes/bluetoothFalso.js
//
// O monitor cardiaco "com defeito", para os testes. Os testes de Bluetooth
// trocam o servico real por este e sobrescrevem so o que importa.
// Nao e um teste (nao termina em .test.js).

export function servicoBleFalso(parcial = {}) {
  return {
    procurar: jest.fn().mockResolvedValue(undefined),
    pararBusca: jest.fn(),
    conectar: jest.fn().mockResolvedValue(undefined),
    monitorarFrequencia: jest.fn(),
    desconectar: jest.fn().mockResolvedValue(undefined),
    ...parcial,
  };
}

export const rotaDoPaciente = {
  params: { paciente: { id: '1', nome: 'Lucas Pereira' } },
};
