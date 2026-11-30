// faixas.teste.js - testes da logica de escolha de horarios
//
// Rode na pasta front:  node --test src/services/faixas.teste.js

const { test } = require('node:test');
const assert = require('node:assert/strict');
const f = require('./faixas');

const horarios = [
  { id: '1', medicoId: '1', diaSemana: 'Segunda-feira', horaInicio: '14:00', horaFim: '18:00' },
  { id: '2', medicoId: 1, diaSemana: 'Segunda-feira', horaInicio: '08:00', horaFim: '12:00' },
  { id: '3', medicoId: '2', diaSemana: 'Segunda-feira', horaInicio: '09:00', horaFim: '13:00' },
  { id: '4', medicoId: '1', diaSemana: 'Quarta-feira', horaInicio: '08:00', horaFim: '12:00' },
];
const alvo = { medicoId: '1', diaSemana: 'Segunda-feira' };

test('ocupadas: so do mesmo profissional e dia, em ordem', () => {
  assert.deepEqual(f.faixasOcupadas(horarios, alvo).map((h) => h.id), ['2', '1']);
  assert.deepEqual(
    f.faixasOcupadas(horarios, { ...alvo, ignorarId: '2' }).map((h) => h.id),
    ['1'],
  );
});

test('inicio: dentro de faixa ocupada nao pode; no fim dela pode', () => {
  const opcoes = f.opcoesDeInicio(f.faixasOcupadas(horarios, alvo));
  const livre = (hora) => opcoes.find((o) => o.hora === hora).livre;

  assert.equal(livre('07:30'), true);
  assert.equal(livre('08:00'), false);
  assert.equal(livre('11:30'), false);
  assert.equal(livre('12:00'), true);
  assert.equal(opcoes.at(-1).hora, '21:30');
});

test('fim: depois do inicio e ate a proxima faixa, nunca alem', () => {
  const ocupadas = f.faixasOcupadas(horarios, alvo);

  assert.deepEqual(f.opcoesDeFim(ocupadas, '12:00'), ['12:30', '13:00', '13:30', '14:00']);
  assert.equal(f.opcoesDeFim(ocupadas, '07:00').at(-1), '08:00');
  assert.equal(f.opcoesDeFim(ocupadas, '18:00').at(-1), '22:00');
  assert.deepEqual(f.opcoesDeFim(ocupadas, ''), []);
});

test('nenhuma combinacao oferecida cruza com faixa ocupada', () => {
  const ocupadas = f.faixasOcupadas(horarios, alvo);

  for (const { hora, livre } of f.opcoesDeInicio(ocupadas)) {
    if (!livre) continue;

    for (const fim of f.opcoesDeFim(ocupadas, hora)) {
      assert.equal(f.faixaEmConflito(ocupadas, hora, fim), null, `${hora}-${fim}`);
    }
  }
});

test('horario antigo fora da grade continua disponivel na edicao', () => {
  assert.ok(f.opcoesDeInicio([], '08:15').some((o) => o.hora === '08:15'));
  assert.ok(f.opcoesDeFim([], '08:00', '12:45').includes('12:45'));
  assert.ok(!f.grade().includes('08:15'));
});

test('atalhos, duracao e quantidade de consultas', () => {
  assert.equal(f.faixaEmConflito(f.faixasOcupadas(horarios, alvo), '08:00', '12:00').id, '2');
  assert.equal(f.faixaEmConflito([], '14:00', '18:00'), null);
  assert.equal(f.textoDaDuracao('08:00', '12:00'), '4h');
  assert.equal(f.textoDaDuracao('08:00', '12:30'), '4h30');
  assert.equal(f.textoDaDuracao('08:00', '08:30'), '30 min');
  assert.equal(f.consultasNaFaixa('08:00', '12:00'), 8);
});
