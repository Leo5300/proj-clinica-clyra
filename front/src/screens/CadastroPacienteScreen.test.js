// Cenarios de falha da camera no cadastro de paciente. O service camera.js e
// trocado por um falso que "cancela" ou "nega" sem camera nenhuma. O que o app
// precisa garantir: o cadastro termina mesmo sem foto.

import { Alert } from 'react-native';
import { screen, fireEvent, waitFor } from '@testing-library/react-native';

import CadastroPacienteScreen from './CadastroPacienteScreen';
import { montarTela } from '../testes/montar';
import { tirarFoto, CameraNegada } from '../services/camera';
import { criarPaciente } from '../services/api';

jest.mock('../services/camera', () => ({
  ...jest.requireActual('../services/camera'),
  tirarFoto: jest.fn(),
}));

jest.mock('../services/api', () => ({
  ...jest.requireActual('../services/api'),
  criarPaciente: jest.fn(),
}));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { perfil: 'recepcao' } }),
}));

const route = { params: {} };

async function preencherDadosValidos() {
  await fireEvent.changeText(screen.getByTestId('campo-nome'), 'Ana Souza');
  await fireEvent.changeText(screen.getByTestId('campo-cpf'), '52998224725');
  await fireEvent.changeText(screen.getByTestId('campo-nascimento'), '12041990');
}

describe('Cadastro de paciente: camera', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    criarPaciente.mockResolvedValue({ id: 99 });
  });

  it('com a camera cancelada, nada muda e o cadastro termina sem foto', async () => {
    tirarFoto.mockResolvedValue(null);

    await montarTela(CadastroPacienteScreen, { route });
    await preencherDadosValidos();
    await fireEvent.press(screen.getByTestId('botao-foto'));
    await fireEvent.press(screen.getByTestId('botao-salvar'));

    await waitFor(() => expect(criarPaciente).toHaveBeenCalledTimes(1));
    expect(criarPaciente.mock.calls[0][0]).toMatchObject({
      nome: 'Ana Souza',
      cpf: '529.982.247-25',
      fotoUri: null,
    });
    // Cancelar nao e erro: nenhum aviso sobre a camera.
    expect(Alert.alert).not.toHaveBeenCalledWith(
      expect.stringMatching(/Câmera/),
      expect.anything(),
    );
  });

  it('com a permissao de camera negada, avisa e deixa cadastrar sem foto', async () => {
    tirarFoto.mockRejectedValue(new CameraNegada(true));

    await montarTela(CadastroPacienteScreen, { route });
    await preencherDadosValidos();
    await fireEvent.press(screen.getByTestId('botao-foto'));

    await waitFor(() =>
      expect(Alert.alert).toHaveBeenCalledWith(
        'Câmera não liberada',
        expect.stringMatching(/sem ela/),
      ),
    );
    // O formulario continua com o que a pessoa ja digitou.
    expect(screen.getByTestId('campo-nome').props.value).toBe('Ana Souza');

    await fireEvent.press(screen.getByTestId('botao-salvar'));
    await waitFor(() => expect(criarPaciente).toHaveBeenCalledTimes(1));
  });

  it('com a foto tirada, envia a foto junto', async () => {
    tirarFoto.mockResolvedValue('file:///foto-de-teste.jpg');

    await montarTela(CadastroPacienteScreen, { route });
    await preencherDadosValidos();
    await fireEvent.press(screen.getByTestId('botao-foto'));
    await fireEvent.press(screen.getByTestId('botao-salvar'));

    await waitFor(() => expect(criarPaciente).toHaveBeenCalledTimes(1));
    expect(criarPaciente.mock.calls[0][0].fotoUri).toBe('file:///foto-de-teste.jpg');
  });

  it('com o formulario incompleto, barra o envio e mostra o erro no campo', async () => {
    await montarTela(CadastroPacienteScreen, { route });
    await fireEvent.press(screen.getByTestId('botao-salvar'));

    expect(await screen.findByTestId('campo-nome-erro')).toBeOnTheScreen();
    expect(criarPaciente).not.toHaveBeenCalled();
  });
});
