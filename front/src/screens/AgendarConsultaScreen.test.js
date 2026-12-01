// Fluxo critico: agendar uma consulta. O caminho de erro vem primeiro: o que
// nao pode acontecer e o app confirmar um horario que o servidor recusou, ou
// deixar confirmar sem horario escolhido.

import { screen, fireEvent, waitFor } from '@testing-library/react-native';

import AgendarConsultaScreen from './AgendarConsultaScreen';
import { montarTela } from '../testes/montar';
import {
  buscarMedicos,
  buscarDisponibilidade,
  criarConsulta,
  ErroDaApi,
} from '../services/api';
import { agendarLembrete } from '../services/lembretes';

jest.mock('../services/api', () => ({
  ...jest.requireActual('../services/api'),
  buscarMedicos: jest.fn(),
  buscarPacientes: jest.fn(),
  buscarDisponibilidade: jest.fn(),
  criarConsulta: jest.fn(),
  atualizarConsulta: jest.fn(),
}));

jest.mock('../services/lembretes', () => ({
  ...jest.requireActual('../services/lembretes'),
  agendarLembrete: jest.fn(),
}));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { id: 7, perfil: 'paciente' } }),
}));

const medicos = [
  { id: 1, nome: 'João de Oliveira', especialidade: 'Psicologia clínica', area: 'Psicologia' },
];

const agenda = [{ data: '2026-12-07', horarios: ['09:00', '10:00', '14:00'] }];

beforeEach(() => {
  jest.clearAllMocks();
  buscarMedicos.mockResolvedValue(medicos);
  buscarDisponibilidade.mockResolvedValue(agenda);
  agendarLembrete.mockResolvedValue({ agendado: true, horarioLembrete: new Date('2026-12-07T13:00:00') });
});

async function abrirNoHorario() {
  await montarTela(AgendarConsultaScreen, { route: { params: {} } });
  await fireEvent.press(await screen.findByTestId('medico-1'));
  await fireEvent.press(await screen.findByTestId('dia-2026-12-07'));
}

describe('Agendamento de consulta', () => {
  it('nao deixa confirmar enquanto nenhum horario foi escolhido', async () => {
    await abrirNoHorario();

    await fireEvent.press(await screen.findByTestId('botao-confirmar'));

    expect(criarConsulta).not.toHaveBeenCalled();
    expect(screen.queryByTestId('agendamento-sucesso')).toBeNull();
  });

  it('avisa e nao confirma quando o horario foi ocupado por outra pessoa', async () => {
    criarConsulta.mockRejectedValue(new ErroDaApi(409, '/consultas', { erro: 'Horário ocupado' }));
    await abrirNoHorario();

    await fireEvent.press(await screen.findByTestId('hora-09:00'));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('aviso-conflito')).toBeTruthy();
    expect(screen.queryByTestId('agendamento-sucesso')).toBeNull();
    expect(agendarLembrete).not.toHaveBeenCalled();
  });

  it('mostra erro e nao confirma quando a API esta fora do ar', async () => {
    criarConsulta.mockRejectedValue(new Error('rede'));
    await abrirNoHorario();

    await fireEvent.press(await screen.findByTestId('hora-10:00'));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('aviso-conflito')).toBeTruthy();
    expect(screen.queryByTestId('agendamento-sucesso')).toBeNull();
  });

  it('confirma o agendamento, mostra o resumo e agenda o lembrete', async () => {
    criarConsulta.mockResolvedValue({ id: 99 });
    await abrirNoHorario();

    await fireEvent.press(await screen.findByTestId('hora-14:00'));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    expect(await screen.findByTestId('agendamento-sucesso')).toBeTruthy();
    expect(criarConsulta).toHaveBeenCalledWith({ medicoId: '1', data: '2026-12-07', hora: '14:00' });
    await waitFor(() => expect(agendarLembrete).toHaveBeenCalledTimes(1));
    expect(agendarLembrete.mock.calls[0][0]).toMatchObject({ id: 99, hora: '14:00' });
  });

  it('sem permissao de notificacao, confirma a consulta e avisa que nao havera lembrete', async () => {
    criarConsulta.mockResolvedValue({ id: 99 });
    agendarLembrete.mockResolvedValue({ agendado: false, motivo: 'sem-permissao' });
    await abrirNoHorario();

    await fireEvent.press(await screen.findByTestId('hora-09:00'));
    await fireEvent.press(screen.getByTestId('botao-confirmar'));

    const resumo = await screen.findByTestId('agendamento-sucesso');
    expect(resumo).toHaveTextContent(/não haverá lembrete/);
    expect(resumo).not.toHaveTextContent(/Lembrete agendado/);
  });
});
