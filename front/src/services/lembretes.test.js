// Cenarios de falha das notificacoes: o app nao pode prometer um lembrete que
// nao vai acontecer. As funcoes do expo-notifications sao trocadas por falsas;
// o AsyncStorage em memoria vem do jest.setup.js.

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  agendarLembrete,
  cancelarLembrete,
  garantirPermissao,
} from './lembretes';

import {
  getPermissionsAsync,
  requestPermissionsAsync,
} from 'expo-notifications/build/NotificationPermissions';
import { scheduleNotificationAsync } from 'expo-notifications/build/scheduleNotificationAsync';
import { cancelScheduledNotificationAsync } from 'expo-notifications/build/cancelScheduledNotificationAsync';

jest.mock('expo-notifications/build/NotificationsHandler', () => ({
  setNotificationHandler: jest.fn(),
}));
jest.mock('expo-notifications/build/NotificationsEmitter', () => ({
  addNotificationResponseReceivedListener: jest.fn(),
  getLastNotificationResponseAsync: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(),
}));
jest.mock('expo-notifications/build/NotificationPermissions', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
}));
jest.mock('expo-notifications/build/setNotificationChannelAsync', () => ({
  setNotificationChannelAsync: jest.fn(),
}));
jest.mock('expo-notifications/build/scheduleNotificationAsync', () => ({
  scheduleNotificationAsync: jest.fn(),
}));
jest.mock('expo-notifications/build/getAllScheduledNotificationsAsync', () => ({
  getAllScheduledNotificationsAsync: jest.fn().mockResolvedValue([]),
}));
jest.mock('expo-notifications/build/cancelScheduledNotificationAsync', () => ({
  cancelScheduledNotificationAsync: jest.fn(),
}));
jest.mock('expo-notifications/build/NotificationChannelManager.types', () => ({
  AndroidImportance: { HIGH: 4 },
}));
jest.mock('expo-notifications/build/Notifications.types', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const consultaFutura = { id: 7, data: '2099-03-10', hora: '10:00' };

const permitida = { status: 'granted', canAskAgain: true };
const negadaMasPodePerguntar = { status: 'denied', canAskAgain: true };
const negadaParaSempre = { status: 'denied', canAskAgain: false };

describe('Lembretes de consulta', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await AsyncStorage.clear();
    scheduleNotificationAsync.mockResolvedValue('id-do-sistema-1');
  });

  it('sem permissao, nao agenda nada e diz o motivo para a tela avisar', async () => {
    getPermissionsAsync.mockResolvedValue(negadaParaSempre);

    const resultado = await agendarLembrete(consultaFutura);

    expect(resultado.motivo).toBe('sem-permissao');
    expect(resultado.identificador).toBeNull();
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('negada para sempre, nao insiste em pedir de novo', async () => {
    getPermissionsAsync.mockResolvedValue(negadaParaSempre);

    expect(await garantirPermissao()).toBe(false);
    expect(requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('negada mas com chance de perguntar, pede e respeita a resposta', async () => {
    getPermissionsAsync.mockResolvedValue(negadaMasPodePerguntar);
    requestPermissionsAsync.mockResolvedValue({ status: 'denied' });

    expect(await garantirPermissao()).toBe(false);
    expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('consulta cujo lembrete ja passou do horario nao agenda e diz que e passado', async () => {
    getPermissionsAsync.mockResolvedValue(permitida);

    const resultado = await agendarLembrete({ id: 8, data: '2000-01-01', hora: '10:00' });

    expect(resultado.motivo).toBe('passado');
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('com permissao, agenda um lembrete e guarda o vinculo com a consulta', async () => {
    getPermissionsAsync.mockResolvedValue(permitida);

    const resultado = await agendarLembrete(consultaFutura);

    expect(resultado.motivo).toBeNull();
    expect(resultado.identificador).toBe('id-do-sistema-1');
    expect(scheduleNotificationAsync).toHaveBeenCalledTimes(1);
    // A tela bloqueada e publica: o texto nao traz nome nem especialidade.
    const { content } = scheduleNotificationAsync.mock.calls[0][0];
    expect(content.body).toMatch(/Você tem uma consulta às 10:00/);
  });

  it('cancelar a consulta cancela o lembrete dela no sistema e esquece o vinculo', async () => {
    getPermissionsAsync.mockResolvedValue(permitida);
    await agendarLembrete(consultaFutura);

    await cancelarLembrete(7);

    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('id-do-sistema-1');

    // Cancelar de novo nao cancela nada no sistema: o vinculo ja foi apagado.
    cancelScheduledNotificationAsync.mockClear();
    await cancelarLembrete(7);
    expect(cancelScheduledNotificationAsync).not.toHaveBeenCalled();
  });

  it('remarcar nunca deixa dois lembretes para a mesma consulta', async () => {
    getPermissionsAsync.mockResolvedValue(permitida);
    scheduleNotificationAsync
      .mockResolvedValueOnce('primeiro')
      .mockResolvedValueOnce('segundo');

    await agendarLembrete(consultaFutura);
    await agendarLembrete({ ...consultaFutura, hora: '15:00' });

    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('primeiro');
  });
});
