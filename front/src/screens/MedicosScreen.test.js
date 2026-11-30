// Cenario de falha: a API fora do ar. O que o app precisa garantir: nenhuma
// tela fica presa em "carregando", e a pessoa consegue tentar de novo.

import { screen, fireEvent } from '@testing-library/react-native';

import MedicosScreen from './MedicosScreen';
import { montarTela } from '../testes/montar';
import { buscarMedicos } from '../services/api';

jest.mock('../services/api', () => ({
  ...jest.requireActual('../services/api'),
  buscarMedicos: jest.fn(),
}));

jest.mock('../services/sessao', () => ({
  useUsuario: () => ({ usuario: { perfil: 'recepcao' } }),
}));

// useFocusEffect precisa de um navegador de verdade em volta. Aqui ele vira
// um useEffect simples: roda uma vez, ao abrir a tela.
jest.mock('@react-navigation/native', () => {
  const React = require('react');
  return {
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (efeito) => React.useEffect(efeito, [efeito]),
  };
});

const medicos = [
  {
    id: 1,
    nome: 'João de Oliveira',
    especialidade: 'Psicologia clínica',
    area: 'Psicologia',
    conselho: 'CRP',
    crm: '04/12345',
  },
];

describe('Lista de profissionais com a API fora do ar', () => {
  beforeEach(() => jest.clearAllMocks());

  it('mostra o erro, sai do carregando e deixa tentar de novo', async () => {
    buscarMedicos.mockRejectedValue(new Error('Network request failed'));

    await montarTela(MedicosScreen);

    expect(await screen.findByTestId('estado-erro')).toBeOnTheScreen();
    expect(screen.queryByTestId('indicador-carregando')).toBeNull();
    expect(screen.getByTestId('botao-tentar-de-novo')).toBeOnTheScreen();
  });

  it('depois que a API volta, tentar de novo mostra a lista', async () => {
    buscarMedicos.mockRejectedValueOnce(new Error('Network request failed'));
    buscarMedicos.mockResolvedValueOnce(medicos);

    await montarTela(MedicosScreen);
    await fireEvent.press(await screen.findByTestId('botao-tentar-de-novo'));

    expect(await screen.findByTestId('medico-1')).toBeOnTheScreen();
    expect(screen.queryByTestId('estado-erro')).toBeNull();
    expect(buscarMedicos).toHaveBeenCalledTimes(2);
  });

  it('com a API respondendo, mostra o profissional com o titulo e o registro', async () => {
    buscarMedicos.mockResolvedValue(medicos);

    await montarTela(MedicosScreen);

    expect(await screen.findByTestId('medico-1')).toHaveTextContent(
      /Psicóloga\(o\) · CRP 04\/12345/,
    );
  });
});
