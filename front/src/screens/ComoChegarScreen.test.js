// Cenario de falha: o GPS nao libera a posicao. O que o app precisa
// garantir: a pessoa nunca fica sem saber onde fica a clinica.

import { screen, fireEvent } from '@testing-library/react-native';

import ComoChegarScreen from './ComoChegarScreen';
import { montarTela } from '../testes/montar';
import { obterPosicaoAtual } from '../services/localizacao';

// O mesmo caminho que a tela usa no import. So a funcao que fala com o
// aparelho e trocada; CLINICA, PermissaoNegada e distanciaKm continuam reais.
jest.mock('../services/localizacao', () => ({
  ...jest.requireActual('../services/localizacao'),
  obterPosicaoAtual: jest.fn(),
}));

// O mapa nativo nao existe fora do celular. Um View vazio basta aqui.
jest.mock('../components/MapaDaClinica', () => {
  const React = require('react');
  const { View } = require('react-native');
  return React.forwardRef(() => <View testID="mapa-falso" />);
});

const { PermissaoNegada } = jest.requireActual('../services/localizacao');

async function tocarEmLocalizar() {
  await montarTela(ComoChegarScreen);
  await fireEvent.press(screen.getByTestId('botao-localizar'));
}

describe('Como chegar', () => {
  beforeEach(() => obterPosicaoAtual.mockReset());

  it('com a permissao negada, avisa e continua mostrando o endereco da clinica', async () => {
    obterPosicaoAtual.mockRejectedValue(new PermissaoNegada(true));

    await tocarEmLocalizar();

    expect(await screen.findByTestId('aviso-permissao')).toBeOnTheScreen();
    expect(screen.getByTestId('endereco-clinica')).toHaveTextContent(/Rua/);
    // Ainda da para perguntar de novo: nao manda a pessoa para os ajustes.
    expect(screen.getByTestId('botao-permitir')).toBeOnTheScreen();
    expect(screen.queryByTestId('link-ajustes')).toBeNull();
  });

  it('com a permissao negada de vez, oferece o caminho para os ajustes', async () => {
    obterPosicaoAtual.mockRejectedValue(new PermissaoNegada(false));

    await tocarEmLocalizar();

    expect(await screen.findByTestId('link-ajustes')).toBeOnTheScreen();
    expect(screen.queryByTestId('botao-permitir')).toBeNull();
    expect(screen.getByTestId('endereco-clinica')).toBeOnTheScreen();
  });

  it('com o GPS falhando por outro motivo, mostra o erro e deixa tentar de novo', async () => {
    obterPosicaoAtual.mockRejectedValue(new Error('timeout'));

    await tocarEmLocalizar();

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(
      /Não foi possível/,
    );
    expect(screen.getByTestId('botao-tentar-de-novo')).toBeOnTheScreen();
    // O requisito que importa: nao ficou preso em "Localizando...".
    expect(screen.queryByTestId('indicador-carregando')).toBeNull();
  });

  it('com a posicao disponivel, mostra a distancia ate a clinica', async () => {
    obterPosicaoAtual.mockResolvedValue({
      latitude: -22.0105,
      longitude: -47.8901,
      precisaoM: 12,
    });

    await tocarEmLocalizar();

    expect(await screen.findByTestId('distancia')).toHaveTextContent(/km|m/);
    expect(obterPosicaoAtual).toHaveBeenCalledTimes(1);
  });
});
