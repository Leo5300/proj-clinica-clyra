// Cenarios de falha da biometria: aparelho sem sensor e pessoa que cancela.
// A biblioteca expo-local-authentication e trocada por uma falsa. Esta tela a
// chama direto (nao existe um service de biometria), entao o teste troca o
// modulo da biblioteca -- e isso fica registrado no relatorio como divida de
// arquitetura.

import { screen, fireEvent, waitFor } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';

import LoginBiometricoScreen from './LoginBiometricoScreen';
import { montarTela } from '../testes/montar';
import { obterToken, obterUsuario, limparSessao } from '../services/sessao';

jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(),
  isEnrolledAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

// useUsuario tambem entra: o tema do app le o perfil da pessoa por ele.
jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: null }),
  obterToken: jest.fn(),
  obterUsuario: jest.fn(),
  limparSessao: jest.fn().mockResolvedValue(undefined),
}));

const equipe = { id: 1, perfil: 'recepcao', trocarSenha: false };
const paciente = { id: 5, perfil: 'paciente', trocarSenha: false };

function sessaoDe(usuario) {
  obterToken.mockResolvedValue('token-de-teste');
  obterUsuario.mockResolvedValue(usuario);
}

describe('Login biometrico', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    LocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
    LocalAuthentication.isEnrolledAsync.mockResolvedValue(true);
  });

  it('sem sensor, a equipe nao ve o botao de biometria e entra com e-mail e senha', async () => {
    sessaoDe(equipe);
    LocalAuthentication.hasHardwareAsync.mockResolvedValue(false);

    await montarTela(LoginBiometricoScreen);

    expect(await screen.findByTestId('aviso-equipe-sem-biometria')).toBeOnTheScreen();
    expect(screen.queryByTestId('botao-biometria')).toBeNull();
    expect(screen.getByTestId('botao-senha')).toBeOnTheScreen();
  });

  it('sem sensor, o paciente segue direto para a Home', async () => {
    sessaoDe(paciente);
    LocalAuthentication.hasHardwareAsync.mockResolvedValue(false);

    const navigation = await montarTela(LoginBiometricoScreen);

    await waitFor(() =>
      expect(navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      }),
    );
  });

  it('se a pessoa cancela a biometria, fica na tela, sem erro, e ainda pode usar a senha', async () => {
    sessaoDe(equipe);
    LocalAuthentication.authenticateAsync.mockResolvedValue({
      success: false,
      error: 'user_cancel',
    });

    const navigation = await montarTela(LoginBiometricoScreen);
    await fireEvent.press(await screen.findByTestId('botao-biometria'));

    await waitFor(() =>
      expect(LocalAuthentication.authenticateAsync).toHaveBeenCalledTimes(1),
    );
    expect(screen.queryByTestId('mensagem-aviso')).toBeNull();
    expect(navigation.reset).not.toHaveBeenCalled();
    expect(screen.getByTestId('botao-senha')).toBeOnTheScreen();
  });

  it('se a biometria nao reconhece a pessoa, avisa e deixa tentar de novo', async () => {
    sessaoDe(equipe);
    LocalAuthentication.authenticateAsync.mockResolvedValue({
      success: false,
      error: 'authentication_failed',
    });

    await montarTela(LoginBiometricoScreen);
    await fireEvent.press(await screen.findByTestId('botao-biometria'));

    expect(await screen.findByTestId('mensagem-aviso')).toHaveTextContent(
      /Não foi possível confirmar/,
    );
    expect(screen.getByTestId('botao-biometria')).toBeOnTheScreen();
  });

  it('com a biometria confirmada, abre a Home', async () => {
    sessaoDe(equipe);
    LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });

    const navigation = await montarTela(LoginBiometricoScreen);
    await fireEvent.press(await screen.findByTestId('botao-biometria'));

    await waitFor(() =>
      expect(navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      }),
    );
  });
});
