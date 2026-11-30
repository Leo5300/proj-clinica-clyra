// Fluxo critico: login. O caminho de ERRO vem antes do caminho feliz.
// A API e trocada por uma falsa em memoria: nao ha servidor nem rede.

import { screen, waitFor } from '@testing-library/react-native';

import LoginScreen from './LoginScreen';
import { montarTela } from '../testes/montar';
import { entrarNoApp } from '../testes/entrar';
import { autenticar } from '../services/api';
import { salvarSessao } from '../services/sessao';

jest.mock('../services/api', () => ({
  ...jest.requireActual('../services/api'),
  autenticar: jest.fn(),
}));

jest.mock('../services/push', () => ({ manterRegistroAtualizado: jest.fn() }));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: null }),
  salvarSessao: jest.fn().mockResolvedValue(undefined),
}));

describe('Login', () => {
  beforeEach(() => jest.clearAllMocks());

  it('com campos vazios, pede e-mail e senha e nem chama a API', async () => {
    await montarTela(LoginScreen);
    await entrarNoApp('', '');

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(
      /Preencha e-mail e senha/,
    );
    expect(autenticar).not.toHaveBeenCalled();
  });

  it('com credencial invalida, mostra o erro e nao abre a sessao', async () => {
    autenticar.mockRejectedValue(
      Object.assign(new Error('401'), { credencialInvalida: true }),
    );

    const navigation = await montarTela(LoginScreen);
    await entrarNoApp('lucas@exemplo.com', 'senha-errada');

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(
      /inválidos/,
    );
    expect(salvarSessao).not.toHaveBeenCalled();
    expect(navigation.reset).not.toHaveBeenCalled();
  });

  it('com a API fora do ar, diz que nao conseguiu entrar e libera o botao', async () => {
    autenticar.mockRejectedValue(new Error('Network request failed'));

    await montarTela(LoginScreen);
    await entrarNoApp('lucas@exemplo.com', 'paciente123');

    expect(await screen.findByTestId('mensagem-erro')).toHaveTextContent(
      /Não foi possível entrar/,
    );
    // O botao nao ficou preso em "carregando".
    expect(screen.getByTestId('botao-entrar').props.accessibilityState.busy).toBe(false);
  });

  it('com credencial valida, guarda a sessao e abre a Home', async () => {
    autenticar.mockResolvedValue({
      token: 'token-de-teste',
      usuario: { id: 5, perfil: 'paciente', trocarSenha: false },
    });

    const navigation = await montarTela(LoginScreen);
    await entrarNoApp('lucas@exemplo.com', 'paciente123');

    await waitFor(() =>
      expect(navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      }),
    );
    expect(salvarSessao).toHaveBeenCalledWith(
      'token-de-teste',
      expect.objectContaining({ perfil: 'paciente' }),
    );
  });

  it('com senha temporaria, manda trocar a senha antes de entrar', async () => {
    autenticar.mockResolvedValue({
      token: 't',
      usuario: { id: 2, perfil: 'medico', trocarSenha: true },
    });

    const navigation = await montarTela(LoginScreen);
    await entrarNoApp('joao@clinica.com', 'senha-temporaria');

    await waitFor(() =>
      expect(navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'TrocarSenha', params: { obrigatorio: true } }],
      }),
    );
  });
});
