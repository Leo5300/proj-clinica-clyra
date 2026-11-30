// Cenario de falha: API lenta (acima de 10 s). Teste de regressao do bug #1
// do relatorio: antes do limite, a requisicao ficava pendurada para sempre.
// Relogio falso, por isso este arquivo e separado dos de relogio real.

import { buscarMedicos, TempoEsgotado } from './api';

jest.mock('./sessao', () => ({
  obterToken: jest.fn().mockResolvedValue('token'),
  limparSessao: jest.fn(),
  avisarSessaoExpirada: jest.fn(),
}));

beforeEach(() => {
  jest.useFakeTimers({
    doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask', 'requestAnimationFrame', 'cancelAnimationFrame'],
  });
});

afterEach(() => {
  jest.useRealTimers();
  delete global.fetch;
});

// fetch que nunca responde sozinho: so termina se a requisicao for abortada.
function fetchPendurado() {
  return jest.fn(
    (url, { signal }) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(new Error('abortado')));
      }),
  );
}

describe('API lenta', () => {
  it('cancela a requisicao depois de 10 segundos e avisa com um erro proprio', async () => {
    global.fetch = fetchPendurado();

    const pedido = buscarMedicos();
    const resultado = expect(pedido).rejects.toBeInstanceOf(TempoEsgotado);

    await jest.advanceTimersByTimeAsync(10000);

    await resultado;
  });

  it('nao cancela nada antes dos 10 segundos', async () => {
    global.fetch = fetchPendurado();

    const pedido = buscarMedicos().catch((e) => e);
    await jest.advanceTimersByTimeAsync(9000);

    const sinal = global.fetch.mock.calls[0][1].signal;
    expect(sinal.aborted).toBe(false);

    await jest.advanceTimersByTimeAsync(1000);
    expect(await pedido).toBeInstanceOf(TempoEsgotado);
  });

  it('resposta dentro do prazo passa normalmente', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [{ id: 1 }],
    });

    await expect(buscarMedicos()).resolves.toEqual([{ id: 1 }]);
  });
});
