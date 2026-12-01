// Cenarios de falha do Bluetooth que dependem do RELOGIO: nenhum aparelho
// aparece depois de 8 s de busca, e o monitor conectado para de emitir.
// O relogio e simulado: o teste "avanca" o tempo em vez de esperar.
//
// Fica num arquivo separado porque relogio simulado e relogio real nao devem
// dividir o mesmo arquivo de teste: um deixa o outro esperando para sempre.

import { act, screen, fireEvent } from '@testing-library/react-native';

import SinaisVitaisScreen from './SinaisVitaisScreen';
import { montarTela } from '../testes/montar';
import { servicoBleFalso, rotaDoPaciente } from '../testes/bluetoothFalso';
import { criarServicoBle } from '../services/bluetooth';

jest.mock('../services/bluetooth', () => ({
  MODO_SIMULADO: true,
  criarServicoBle: jest.fn(),
}));

// "Reduzir movimento" ligado: o numero muda sem a animacao de pulso. A
// animacao depende de quadros de tela que o relogio simulado nao gera.
jest.mock('react-native-reanimated', () => {
  const reanimated = jest.requireActual('react-native-reanimated');
  reanimated.useReducedMotion = () => true;
  return reanimated;
});

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { perfil: 'medico', vinculoId: '1' } }),
}));

async function avancar(ms) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

describe('Sinais vitais: Bluetooth e o tempo', () => {
  beforeEach(() =>
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame'],
    }),
  );
  afterEach(() => jest.useRealTimers());

  it('sem aparelhos por perto, diz o que fazer e deixa digitar o valor', async () => {
    criarServicoBle.mockReturnValue(servicoBleFalso());

    await montarTela(SinaisVitaisScreen, { route: rotaDoPaciente });
    await fireEvent.press(screen.getByTestId('botao-procurar'));
    await avancar(9000);

    expect(screen.getByTestId('aviso-sem-aparelhos')).toBeOnTheScreen();
    expect(screen.getByTestId('botao-manual')).toBeOnTheScreen();
    expect(screen.queryByTestId('indicador-procurando')).toBeNull();
  });

  it('com a conexao instavel, percebe a queda e nao mostra o ultimo valor como atual', async () => {
    let aoLer;
    criarServicoBle.mockReturnValue(
      servicoBleFalso({
        procurar: jest.fn(async (aoAchar) =>
          aoAchar({ id: 'm1', nome: 'Monitor de teste' }),
        ),
        monitorarFrequencia: jest.fn((callback) => {
          aoLer = callback;
        }),
      }),
    );

    await montarTela(SinaisVitaisScreen, { route: rotaDoPaciente });
    await fireEvent.press(screen.getByTestId('botao-procurar'));
    await avancar(0);
    await fireEvent.press(screen.getByTestId('aparelho-m1'));
    await avancar(0);
    await act(async () => aoLer(72));

    expect(screen.getByTestId('bpm-ao-vivo')).toHaveTextContent('72');
    expect(screen.queryByTestId('aviso-sinal-perdido')).toBeNull();

    // O monitor para de emitir. Passam 6 s, mais que o limite de 5 s.
    await avancar(6000);

    expect(screen.getByTestId('aviso-sinal-perdido')).toBeOnTheScreen();
    expect(screen.getByTestId('bpm-ao-vivo')).toHaveTextContent('--');
  });
});
