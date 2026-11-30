// Jornada completa, de ponta a ponta e em memoria: abre o app, entra como
// paciente, escolhe profissional e horario, confirma e ve o resumo. So a
// API, o cofre do aparelho e as notificacoes sao falsos; navegacao, telas e
// regras sao as de verdade.

import { screen, render, fireEvent, waitFor } from '@testing-library/react-native';

import App from './App';
import { entrarNoApp } from './src/testes/entrar';
import {
  autenticar,
  obterMe,
  buscarConsultas,
  buscarMedicos,
  buscarPacientes,
  buscarDisponibilidade,
  criarConsulta,
} from './src/services/api';
import { agendarLembrete } from './src/services/lembretes';

// Cofre do sistema em memoria.
jest.mock('expo-secure-store', () => {
  const guardado = new Map();
  return {
    setItemAsync: jest.fn(async (chave, valor) => void guardado.set(chave, valor)),
    getItemAsync: jest.fn(async (chave) => guardado.get(chave) ?? null),
    deleteItemAsync: jest.fn(async (chave) => void guardado.delete(chave)),
  };
});

// O mapa e nativo: o Jest nao tem o modulo. Aqui ele vira nada.
jest.mock('./src/components/MapaDaClinica', () => () => null);

jest.mock('./src/services/tarefaBackground', () => ({}));
jest.mock('./src/services/push', () => ({ manterRegistroAtualizado: jest.fn() }));

jest.mock('./src/services/lembretes', () => ({
  ...jest.requireActual('./src/services/lembretes'),
  configurarHandler: jest.fn(),
  prepararCanal: jest.fn(),
  ouvirToqueEmLembrete: jest.fn(() => ({ remove: jest.fn() })),
  obterToqueQueAbriuOApp: jest.fn().mockResolvedValue(null),
  sincronizarLembretes: jest.fn(),
  agendarLembrete: jest.fn(),
}));

jest.mock('./src/services/api', () => ({
  ...jest.requireActual('./src/services/api'),
  autenticar: jest.fn(),
  obterMe: jest.fn(),
  buscarConsultas: jest.fn(),
  buscarMedicos: jest.fn(),
  buscarPacientes: jest.fn(),
  buscarDisponibilidade: jest.fn(),
  criarConsulta: jest.fn(),
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

const paciente = { id: 5, nome: 'Lucas', perfil: 'paciente', trocarSenha: false };

beforeEach(() => {
  jest.clearAllMocks();
  autenticar.mockResolvedValue({ token: 'token-de-teste', usuario: paciente });
  obterMe.mockResolvedValue(paciente);
  buscarConsultas.mockResolvedValue([]);
  buscarPacientes.mockResolvedValue([]);
  buscarMedicos.mockResolvedValue([
    { id: 1, nome: 'João de Oliveira', especialidade: 'Psicologia clínica', area: 'Psicologia' },
  ]);
  buscarDisponibilidade.mockResolvedValue([{ data: '2026-12-07', horarios: ['09:00', '10:00'] }]);
  criarConsulta.mockResolvedValue({ id: 99 });
  agendarLembrete.mockResolvedValue({ agendado: true, horarioLembrete: new Date('2026-12-07T08:00:00') });
});

describe('Jornada do paciente', () => {
  it('entra, agenda uma consulta e ve o resumo', async () => {
    await render(<App />);

    await entrarNoApp('lucas@exemplo.com', 'paciente123');

    await fireEvent.press(await screen.findByTestId('botao-mais'));
    await fireEvent.press(await screen.findByTestId('medico-1'));
    await fireEvent.press(await screen.findByTestId('dia-2026-12-07'));
    await fireEvent.press(await screen.findByTestId('hora-10:00'));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('agendamento-sucesso')).toBeTruthy();
    expect(criarConsulta).toHaveBeenCalledWith({ medicoId: '1', data: '2026-12-07', hora: '10:00' });
    await waitFor(() => expect(agendarLembrete).toHaveBeenCalledTimes(1));

    // "Agendar outra" volta ao inicio, sem sobra da escolha anterior.
    await fireEvent.press(screen.getByTestId('botao-agendar-outra'));
    expect(await screen.findByTestId('medico-1')).toBeTruthy();
    expect(screen.queryByTestId('hora-10:00')).toBeNull();
  });
});
