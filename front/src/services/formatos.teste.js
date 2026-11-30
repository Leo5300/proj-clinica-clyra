// formatos.teste.js - testes das mascaras e validacoes de formatos.js
//
// Roda direto no Node, sem instalar nada (o runner de testes ja vem nele):
//   node --test src/services/formatos.teste.js      (na pasta front)
//
// O nome termina em .teste.js de proposito: nao e pego pelo Jest, que
// procura .test.js.

const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const f = require('./formatos');

describe('mascaras', () => {
  test('cpf: monta enquanto digita e corta no 11o numero', () => {
    assert.equal(f.mascararCpf('123.4'), '123.4');
    assert.equal(f.mascararCpf('1234567'), '123.456.7');
    assert.equal(f.mascararCpf('12345678901'), '123.456.789-01');
    assert.equal(f.mascararCpf('123456789012345'), '123.456.789-01');
    assert.equal(f.mascararCpf('abc'), '');
    assert.equal(f.mascararCpf(''), '');
  });

  test('data: dd/mm/aaaa', () => {
    assert.equal(f.mascararData('3112'), '31/12');
    assert.equal(f.mascararData('31121990'), '31/12/1990');
    assert.equal(f.mascararData('a1b'), '1');
  });

  test('telefone: celular, fixo e numero colado com +55', () => {
    assert.equal(f.mascararTelefone('31987654321'), '(31) 98765-4321');
    assert.equal(f.mascararTelefone('3133334444'), '(31) 3333-4444');
    assert.equal(f.mascararTelefone('+55 31 98765-4321'), '(31) 98765-4321');
    assert.equal(f.mascararTelefone('3198765'), '(31) 98765');
    assert.equal(f.mascararTelefone(''), '');
  });

  test('telefone: 55 com 11 digitos e DDD, nao codigo do pais', () => {
    assert.equal(f.mascararTelefone('55999999999'), '(55) 99999-9999');
  });

  test('cep: 00000-000', () => {
    assert.equal(f.mascararCep('30140071'), '30140-071');
    assert.equal(f.mascararCep('3014'), '3014');
  });

  test('hora: o zero entra sozinho e os dois pontos tambem', () => {
    assert.equal(f.mascararHora('9'), '09');
    assert.equal(f.mascararHora('900'), '09:00');
    assert.equal(f.mascararHora('1230'), '12:30');
    assert.equal(f.mascararHora('123099'), '12:30');
    assert.equal(f.mascararHora(''), '');
  });
});

describe('nome', () => {
  test('aceita nome com acento, apostrofo e um nome so', () => {
    assert.equal(f.validarNome('José D’Ávila'), null);
    assert.equal(f.validarNome('Li'), null);
    // Alfabetos nao latinos: so passam se o \p{L} estiver valendo.
    assert.equal(f.validarNome('Анна'), null);
    assert.equal(f.validarNome('李雷'), null);
  });

  test('limpa os espacos antes de conferir', () => {
    assert.equal(f.limparNome('  Ana    Maria  '), 'Ana Maria');
  });

  test('recusa vazio, so numeros e caractere de controle', () => {
    assert.equal(f.validarNome('   '), 'Informe o nome.');
    assert.equal(f.validarNome('1234'), 'O nome precisa ter letras.');
    assert.equal(
      f.validarNome('Ana\u0000'),
      'O nome tem caracteres inválidos.',
    );
  });

  test('recusa nome com mais de 120 caracteres, aceita 120', () => {
    assert.equal(f.validarNome('a'.repeat(120)), null);
    assert.match(f.validarNome('a'.repeat(121)), /no máximo 120/);
  });
});

describe('e-mail', () => {
  test('aceita e normaliza (espacos e maiusculas)', () => {
    assert.equal(f.validarEmail('  Ana@Exemplo.COM '), null);
    assert.equal(f.normalizarEmail('  Ana@Exemplo.COM '), 'ana@exemplo.com');
  });

  test('recusa sem arroba, sem ponto no dominio e vazio', () => {
    assert.equal(f.validarEmail('ana.exemplo.com'), 'Informe um e-mail válido.');
    assert.equal(f.validarEmail('ana@exemplo'), 'Informe um e-mail válido.');
    assert.equal(f.validarEmail(''), 'Informe o e-mail.');
  });
});

describe('telefone', () => {
  test('aceita celular e fixo, com ou sem mascara e com +55', () => {
    assert.equal(f.validarTelefone('(31) 98765-4321'), null);
    assert.equal(f.validarTelefone('31987654321'), null);
    assert.equal(f.validarTelefone('(31) 3333-4444'), null);
    assert.equal(f.validarTelefone('(31) 90000-0000'), null);
    assert.equal(f.validarTelefone('+55 31 98765-4321'), null);
    assert.equal(f.normalizarTelefone('+5531987654321'), '(31) 98765-4321');
  });

  test('recusa DDD que nao existe, tamanho errado e celular sem o 9', () => {
    assert.ok(f.validarTelefone('(00) 98765-4321'));
    assert.ok(f.validarTelefone('(20) 98765-4321'));
    assert.ok(f.validarTelefone('98765-4321'));
    assert.ok(f.validarTelefone('(31) 8765-4321'));
    assert.ok(f.validarTelefone('123'));
  });
});

describe('cep e uf', () => {
  test('cep: 8 numeros, normaliza com hifen', () => {
    assert.equal(f.validarCep('30140-071'), null);
    assert.equal(f.normalizarCep('30140071'), '30140-071');
    assert.ok(f.validarCep('3014'));
    assert.ok(f.validarCep('00000-000'));
  });

  test('uf: as 27 existem e o resto nao', () => {
    assert.equal(f.UFS.length, 27);
    assert.equal(f.validarUf('mg'), null);
    assert.equal(f.validarUf(' SP '), null);
    assert.ok(f.validarUf('XX'));
    assert.ok(f.validarUf(''));
  });
});

describe('cpf', () => {
  test('aceita cpf valido com e sem mascara', () => {
    assert.equal(f.validarCpf('529.982.247-25'), null);
    assert.equal(f.validarCpf('52998224725'), null);
    assert.equal(f.validarCpf('111.444.777-35'), null);
    assert.equal(f.validarCpf('390.533.447-05'), null);
  });

  test('recusa digito verificador errado, repetidos e 10 digitos', () => {
    assert.ok(f.validarCpf('529.982.247-24'));
    assert.ok(f.validarCpf('111.111.111-11'));
    assert.ok(f.validarCpf('5299822472'));
  });

  test('recusa pontuacao fora do lugar e letras', () => {
    assert.ok(f.validarCpf('5.2.9.98224725'));
    assert.ok(f.validarCpf('529-982-247.25'));
    assert.ok(f.validarCpf('abc'));
    assert.equal(f.validarCpf(''), 'Informe o CPF.');
  });
});

describe('nascimento', () => {
  const hoje = new Date(2026, 10, 30, 9, 0);

  test('aceita data real, inclusive o primeiro dia de 1900 e hoje', () => {
    assert.equal(f.validarNascimento('1990-04-12', hoje), null);
    assert.equal(f.validarNascimento('1900-01-01', hoje), null);
    assert.equal(f.validarNascimento('2026-11-30', hoje), null);
  });

  test('recusa antes de 1900, amanha e dia que nao existe', () => {
    assert.match(f.validarNascimento('1899-12-31', hoje), /anterior a 1900/);
    assert.match(f.validarNascimento('1850-01-01', hoje), /anterior a 1900/);
    assert.match(f.validarNascimento('2026-12-01', hoje), /no futuro/);
    assert.equal(
      f.validarNascimento('2026-02-30', hoje),
      'Data de nascimento inválida.',
    );
    assert.equal(
      f.validarNascimento('12/04/1990', hoje),
      'Data de nascimento inválida.',
    );
  });
});

describe('senha', () => {
  test('aceita 8 caracteres e frase com espacos', () => {
    assert.equal(f.validarSenha('abcd1234'), null);
    assert.equal(f.validarSenha('uma frase longa e boa'), null);
  });

  test('recusa curta, so espacos, comum e longa demais', () => {
    assert.match(f.validarSenha('abc1234'), /pelo menos 8/);
    assert.equal(f.validarSenha('        '), 'A senha não pode ter só espaços.');
    assert.match(f.validarSenha('12345678'), /muito comum/);
    assert.match(f.validarSenha('SENHA123'), /muito comum/);
    assert.match(f.validarSenha('clinica123'), /muito comum/);
    assert.match(f.validarSenha('a'.repeat(129)), /no máximo 128/);
  });
});

describe('registro profissional', () => {
  test('normaliza: maiusculas e sem espacos', () => {
    assert.equal(f.normalizarRegistro(' 12345 / sp '), '12345/SP');
    assert.equal(f.normalizarRegistro(undefined), '');
  });

  test('CRP: regional de 01 a 24 e numero', () => {
    ['04/12345', '01/1', '24/123456'].forEach((r) =>
      assert.equal(f.validarRegistro(r, 'CRP'), null, r),
    );
    ['00/123', '25/123', '4/12345', '04-12345', '04/1234567', '12345/SP'].forEach(
      (r) => assert.match(f.validarRegistro(r, 'CRP'), /CRP/, r),
    );
  });

  test('CRM: numero e UF que existe', () => {
    ['45678/RJ', '1/sp', '1234567/MG'].forEach((r) =>
      assert.equal(f.validarRegistro(r, 'CRM'), null, r),
    );
    ['45678/XX', '45678', '12345678/SP', 'RJ/45678'].forEach((r) =>
      assert.match(f.validarRegistro(r, 'CRM'), /CRM/, r),
    );
  });

  test('sem conselho: so exige texto de ate 20 caracteres', () => {
    assert.equal(f.validarRegistro('abc 1', null), null);
    assert.ok(f.validarRegistro('   ', null));
    assert.match(f.validarRegistro('1'.repeat(21), null), /no máximo 20/);
  });
});

describe('especialidade', () => {
  test('semAcento iguala acento, caixa e espacos', () => {
    assert.equal(f.semAcento('  Psicanálise '), 'psicanalise');
    assert.equal(f.semAcento('PSICOLOGIA   CLÍNICA'), 'psicologia clinica');
  });

  test('nome obrigatorio, com letras e ate 60 caracteres', () => {
    assert.equal(f.validarNomeDeEspecialidade('Neuropsicologia'), null);
    assert.equal(f.validarNomeDeEspecialidade('a'.repeat(60)), null);
    assert.match(f.validarNomeDeEspecialidade('a'.repeat(61)), /no máximo 60/);
    assert.ok(f.validarNomeDeEspecialidade('  '));
    assert.ok(f.validarNomeDeEspecialidade('123'));
    assert.ok(f.validarNomeDeEspecialidade('Luto\u0000'));
  });
});

describe('idade', () => {
  const hoje = new Date(2026, 10, 30, 9, 0);

  test('conta anos completos', () => {
    assert.equal(f.idadeEm('2000-11-30', hoje), 26);
    assert.equal(f.idadeEm('2000-12-01', hoje), 25);
    assert.equal(f.idadeEm('data ruim', hoje), null);
  });

  test('18 anos exatos e maior; 17 anos e 364 dias nao', () => {
    assert.equal(f.ehMaiorDeIdade('2008-11-30', hoje), true);
    assert.equal(f.ehMaiorDeIdade('2008-12-01', hoje), false);
    assert.equal(f.idadeEm('2008-12-01', hoje), 17);
  });

  test('aniversario de 18 amanha ainda e menor', () => {
    const vespera = new Date(2026, 10, 29, 23, 59);

    assert.equal(f.ehMaiorDeIdade('2008-11-30', vespera), false);
  });
});

describe('horarios', () => {
  test('normaliza 8:00 para 08:00 e recusa hora que nao existe', () => {
    assert.equal(f.normalizarHora('8:00'), '08:00');
    assert.equal(f.normalizarHora('24:00'), null);
    assert.equal(f.normalizarHora('08:60'), null);
    assert.equal(f.normalizarHora('abc'), null);
  });

  test('9:00 e antes de 12:00 (o bug do texto: "9" vem depois de "1")', () => {
    assert.equal(f.validarFaixaDeHorario('9:00', '12:00'), null);
    assert.equal(f.validarFaixaDeHorario('09:00', '12:00'), null);
    assert.ok(f.minutosDaHora('9:00') < f.minutosDaHora('12:00'));
  });

  test('fim precisa ser depois do inicio, no limite exato tambem', () => {
    const erro = 'O horário inicial deve ser menor que o horário final.';

    assert.equal(f.validarFaixaDeHorario('12:00', '09:00'), erro);
    assert.equal(f.validarFaixaDeHorario('08:00', '08:00'), erro);
    assert.equal(f.validarFaixaDeHorario('08:00', '08:01'), null);
  });

  test('formato errado pede HH:MM', () => {
    assert.match(f.validarFaixaDeHorario('', '10:00'), /HH:MM/);
    assert.match(f.validarFaixaDeHorario('25:00', '26:00'), /HH:MM/);
  });

  test('faixas que se tocam nao se sobrepoem, a de 1 minuto sim', () => {
    const manha = { horaInicio: '08:00', horaFim: '12:00' };

    assert.equal(
      f.faixasSeSobrepoem(manha, { horaInicio: '12:00', horaFim: '14:00' }),
      false,
    );
    assert.equal(
      f.faixasSeSobrepoem(manha, { horaInicio: '11:59', horaFim: '14:00' }),
      true,
    );
    assert.equal(
      f.faixasSeSobrepoem(manha, { horaInicio: '09:00', horaFim: '10:00' }),
      true,
    );
  });
});
