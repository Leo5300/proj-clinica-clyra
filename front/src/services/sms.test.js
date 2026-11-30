// Regras do SMS (Aula 13): quanto custa o texto e para onde ele vai.

import { contarSegmentos, normalizarNumero, avaliarTexto } from './sms';

describe('segmentos do SMS', () => {
  it('160 caracteres sem acento cabem em 1 segmento', () => {
    expect(contarSegmentos('a'.repeat(160))).toBe(1);
  });

  it('161 caracteres viram 2 segmentos', () => {
    expect(contarSegmentos('a'.repeat(161))).toBe(2);
  });

  it('com um caractere fora do padrao do SMS, o limite cai para 70', () => {
    // O "ç" cabe no padrao basico, mas o "ã" nao: o texto vira UCS-2.
    expect(contarSegmentos('ã'.repeat(70))).toBe(1);
    expect(contarSegmentos('ã'.repeat(71))).toBe(2);
  });

  it('avisa quando o texto vai ser cobrado como mais de uma mensagem', () => {
    expect(avaliarTexto('a'.repeat(161)).alerta).toMatch(/2 mensagens/);
    expect(avaliarTexto('a'.repeat(160)).alerta).toBeNull();
  });
});

describe('numero do paciente', () => {
  it('numero com DDD e sem pais ganha o +55', () => {
    expect(normalizarNumero('(31) 90000-0000')).toBe('+5531900000000');
  });

  it('numero que ja vem com +55 e com mascara continua valendo', () => {
    expect(normalizarNumero('+55 (31) 90000-0000')).toBe('+5531900000000');
  });

  it('numero curto demais e recusado', () => {
    expect(normalizarNumero('90000-0000')).toBeNull();
  });

  it('numero vazio e recusado', () => {
    expect(normalizarNumero('')).toBeNull();
  });

  it('fixo e recusado: SMS so vai para celular', () => {
    expect(normalizarNumero('(31) 3333-4444')).toBeNull();
  });
});
