// regras.teste.js - testes das regras puras do servidor
//
// Nao precisa de servidor no ar. Rode na raiz do projeto:
//   node --test servidor/regras.teste.js

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const regras = require('./regras');
const formatos = require('./formatos');

// O fim de linha depende da configuracao do Git de cada computador, entao
// nao conta como diferenca. Qualquer outra diferenca conta.
const ler = (...partes) =>
  fs
    .readFileSync(path.join(__dirname, ...partes), 'utf8')
    .replace(/\r\n/g, '\n');

test('formatos.js do servidor e identico ao do app', () => {
  assert.ok(
    ler('formatos.js') === ler('..', 'front', 'src', 'services', 'formatos.js'),
    'Os dois formatos.js estao diferentes. Mude o do app e copie para servidor/.',
  );
});

test('validarCpf aceita os validos e recusa o resto', () => {
  ['529.982.247-25', '52998224725', '111.444.777-35', '390.533.447-05'].forEach(
    (cpf) => assert.equal(regras.validarCpf(cpf), true, cpf),
  );

  [
    '111.111.111-11',
    '00000000000',
    '529.982.247-24',
    '5.2.9.98224725',
    'abc',
    '',
    undefined,
    52998224725,
  ].forEach((cpf) =>
    assert.equal(regras.validarCpf(cpf), false, String(cpf)),
  );
});

test('horarios: normaliza e detecta faixas que se cruzam', () => {
  assert.equal(formatos.normalizarHora('8:00'), '08:00');
  assert.equal(formatos.normalizarHora('25:00'), null);

  const manha = { horaInicio: '08:00', horaFim: '12:00' };
  const cruza = (horaInicio, horaFim) =>
    formatos.faixasSeSobrepoem(manha, { horaInicio, horaFim });

  assert.equal(cruza('10:00', '14:00'), true);
  assert.equal(cruza('07:00', '08:01'), true);
  assert.equal(cruza('09:00', '10:00'), true);
  assert.equal(cruza('12:00', '18:00'), false);
  assert.equal(cruza('07:00', '08:00'), false);
});

test('validarSenha recusa as senhas comuns da clinica', () => {
  assert.match(formatos.validarSenha('clinica123'), /muito comum/);
  assert.match(formatos.validarSenha('medico123'), /muito comum/);
  assert.equal(formatos.validarSenha('umaSenhaBoa1'), null);
});

test('nome com letras de outros alfabetos e aceito', () => {
  assert.equal(formatos.validarNome('Анна'), null);
  assert.equal(formatos.validarNome('李雷'), null);
});
