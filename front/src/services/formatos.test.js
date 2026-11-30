// Os casos essenciais de validacao, no Jest. A suite completa do modulo fica
// em formatos.teste.js (node:test), que o Jest nao executa.

import {
  validarSenha,
  validarCpf,
  validarNascimento,
  validarTelefone,
  validarFaixaDeHorario,
  faixasSeSobrepoem,
  normalizarHora,
} from './formatos';

describe('senha', () => {
  it('recusa senha com 7 caracteres', () => {
    expect(validarSenha('abcdefg')).not.toBeNull();
  });

  it('aceita senha com exatamente 8 caracteres (o limite passa)', () => {
    expect(validarSenha('frasebem')).toBeNull();
  });

  it('recusa senha so com espacos', () => {
    expect(validarSenha('        ')).not.toBeNull();
  });
});

describe('CPF', () => {
  it('aceita um CPF valido, com ou sem mascara', () => {
    expect(validarCpf('529.982.247-25')).toBeNull();
    expect(validarCpf('52998224725')).toBeNull();
  });

  it('recusa digitos todos iguais e digito verificador errado', () => {
    expect(validarCpf('111.111.111-11')).not.toBeNull();
    expect(validarCpf('529.982.247-26')).not.toBeNull();
  });
});

describe('data de nascimento', () => {
  const hoje = new Date(2026, 10, 30);

  it('aceita o proprio dia de hoje', () => {
    expect(validarNascimento('2026-11-30', hoje)).toBeNull();
  });

  it('recusa data no futuro, data que nao existe e ano antes de 1900', () => {
    expect(validarNascimento('2026-12-01', hoje)).not.toBeNull();
    expect(validarNascimento('1990-02-30', hoje)).not.toBeNull();
    expect(validarNascimento('1899-12-31', hoje)).not.toBeNull();
  });
});

describe('telefone', () => {
  it('aceita celular com DDD valido e recusa DDD que nao existe', () => {
    expect(validarTelefone('(31) 90000-0000')).toBeNull();
    expect(validarTelefone('(10) 90000-0000')).not.toBeNull();
  });
});

describe('horario de atendimento', () => {
  it('8:00 vira 08:00', () => {
    expect(normalizarHora('8:00')).toBe('08:00');
  });

  it('9:00 ate 12:00 e uma faixa valida (comparada como hora, nao como texto)', () => {
    expect(validarFaixaDeHorario('9:00', '12:00')).toBeNull();
  });

  it('recusa faixa em que o fim vem antes do inicio', () => {
    expect(validarFaixaDeHorario('12:00', '09:00')).not.toBeNull();
  });

  it('faixas que apenas se tocam nao se sobrepoem', () => {
    const manha = { horaInicio: '08:00', horaFim: '12:00' };
    const tarde = { horaInicio: '12:00', horaFim: '18:00' };
    expect(faixasSeSobrepoem(manha, tarde)).toBe(false);
    expect(faixasSeSobrepoem(manha, { horaInicio: '11:59', horaFim: '13:00' })).toBe(true);
  });
});
