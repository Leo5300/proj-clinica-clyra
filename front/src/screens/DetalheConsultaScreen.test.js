// Fluxo critico: cancelar uma consulta. Regras da Aula 8 que o teste protege:
// pede confirmacao antes, o servidor vem primeiro e o lembrete so some depois
// que o servidor confirmou.

import { screen, fireEvent, waitFor } from '@testing-library/react-native';

import DetalheConsultaScreen from './DetalheConsultaScreen';
import { montarTela } from '../testes/montar';
import {
  buscarConsulta,
  buscarConsultas,
  buscarMedicos,
  buscarSinaisVitais,
  excluirConsulta,
  ErroDaApi,
} from '../services/api';
import { cancelarLembrete } from '../services/lembretes';

jest.mock('../services/api', () => ({
  ...jest.requireActual('../services/api'),
  buscarConsulta: jest.fn(),
  buscarConsultas: jest.fn(),
  buscarMedicos: jest.fn(),
  buscarPaciente: jest.fn(),
  buscarSinaisVitais: jest.fn(),
  excluirConsulta: jest.fn(),
}));

jest.mock('../services/lembretes', () => ({
  ...jest.requireActual('../services/lembretes'),
  cancelarLembrete: jest.fn(),
}));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { id: 7, perfil: 'paciente' } }),
}));

jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (efeito) => React.useEffect(efeito, [efeito]),
  };
});

// Bem distante de hoje: passa da regra das 24 horas de antecedencia.
const consulta = { id: 55, pacienteId: 7, medicoId: 1, data: '2099-03-10', hora: '10:00' };

beforeEach(() => {
  jest.clearAllMocks();
  buscarConsulta.mockResolvedValue(consulta);
  buscarConsultas.mockResolvedValue([consulta]);
  buscarMedicos.mockResolvedValue([{ id: 1, nome: 'João de Oliveira', area: 'Psicologia' }]);
  buscarSinaisVitais.mockResolvedValue([]);
  excluirConsulta.mockResolvedValue();
  cancelarLembrete.mockResolvedValue();
});

async function abrirEPedirParaCancelar() {
  await montarTela(DetalheConsultaScreen, { route: { params: { consultaId: '55' } } });
  await fireEvent.press(await screen.findByTestId('botao-cancelar'));
}

describe('Cancelamento de consulta', () => {
  it('pede confirmacao e nao cancela nada enquanto a pessoa nao confirma', async () => {
    await abrirEPedirParaCancelar();

    expect(await screen.findByTestId('botao-confirmar-cancelamento')).toBeTruthy();
    expect(excluirConsulta).not.toHaveBeenCalled();
    expect(cancelarLembrete).not.toHaveBeenCalled();
  });

  it('mantem a consulta e o lembrete quando a pessoa desiste', async () => {
    await abrirEPedirParaCancelar();

    await fireEvent.press(await screen.findByTestId('botao-manter-consulta'));

    expect(excluirConsulta).not.toHaveBeenCalled();
    expect(cancelarLembrete).not.toHaveBeenCalled();
    expect(screen.queryByTestId('consulta-cancelada')).toBeNull();
  });

  it('mantem o lembrete quando o servidor recusa o cancelamento', async () => {
    excluirConsulta.mockRejectedValue(new ErroDaApi(500, '/consultas/55', { erro: 'Falha no servidor' }));
    await abrirEPedirParaCancelar();

    await fireEvent.press(await screen.findByTestId('botao-confirmar-cancelamento'));

    expect(await screen.findByTestId('erro-cancelar')).toBeTruthy();
    expect(cancelarLembrete).not.toHaveBeenCalled();
    expect(screen.queryByTestId('consulta-cancelada')).toBeNull();
  });

  it('cancela no servidor, cancela o lembrete e mostra a confirmacao', async () => {
    await abrirEPedirParaCancelar();

    await fireEvent.press(await screen.findByTestId('botao-confirmar-cancelamento'));

    expect(await screen.findByTestId('consulta-cancelada')).toBeTruthy();
    expect(excluirConsulta).toHaveBeenCalledWith('55');
    await waitFor(() => expect(cancelarLembrete).toHaveBeenCalledWith('55'));
  });
});
