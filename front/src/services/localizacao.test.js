// Calculo de distancia (Aula 6) com pontos conhecidos.

import { distanciaKm, formatarDistancia, estimarMinutos } from './localizacao';

const saoPaulo = { latitude: -23.5505, longitude: -46.6333 };
const rio = { latitude: -22.9068, longitude: -43.1729 };

describe('distancia ate a clinica', () => {
  it('entre Sao Paulo e Rio de Janeiro da cerca de 360 km', () => {
    expect(distanciaKm(saoPaulo, rio)).toBeGreaterThan(350);
    expect(distanciaKm(saoPaulo, rio)).toBeLessThan(365);
  });

  it('do mesmo ponto para ele mesmo e zero', () => {
    expect(distanciaKm(saoPaulo, saoPaulo)).toBe(0);
  });

  it('abaixo de 1 km mostra em metros', () => {
    expect(formatarDistancia(0.85)).toBe('850 m');
    expect(formatarDistancia(1.234)).toBe('1.2 km');
  });

  it('a estimativa de tempo nunca e menor que 1 minuto', () => {
    expect(estimarMinutos(0.01)).toBe(1);
  });
});
