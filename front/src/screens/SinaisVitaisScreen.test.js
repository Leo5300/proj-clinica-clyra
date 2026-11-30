// Cenario de falha do Bluetooth: o app nao recebeu permissao. O servico real
// (bluetooth.js) e trocado por um falso; a tela nao percebe a troca, porque
// ela so chama criarServicoBle().

import { screen, fireEvent } from '@testing-library/react-native';

import SinaisVitaisScreen from './SinaisVitaisScreen';
import { montarTela } from '../testes/montar';
import { servicoBleFalso, rotaDoPaciente } from '../testes/bluetoothFalso';
import { criarServicoBle } from '../services/bluetooth';

jest.mock('../services/bluetooth', () => ({
  MODO_SIMULADO: true,
  criarServicoBle: jest.fn(),
}));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { perfil: 'medico', vinculoId: '1' } }),
}));

describe('Sinais vitais: Bluetooth sem permissao', () => {
  it('mostra o erro e continua deixando digitar o valor manualmente', async () => {
    // A tela reconhece o erro pelo nome, como faz com o erro real.
    const negada = Object.assign(new Error('negada'), {
      name: 'PermissaoBluetoothNegada',
    });
    criarServicoBle.mockReturnValue(
      servicoBleFalso({ procurar: jest.fn().mockRejectedValue(negada) }),
    );

    await montarTela(SinaisVitaisScreen, { route: rotaDoPaciente });
    await fireEvent.press(screen.getByTestId('botao-procurar'));

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(
      /permissão de Bluetooth/,
    );
    expect(screen.getByTestId('botao-manual')).toBeOnTheScreen();
  });
});
