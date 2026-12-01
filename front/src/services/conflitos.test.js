// Regra de conflito da agenda (Aula 10): cada consulta ocupa 30 minutos.
// Os casos de fronteira sao onde os erros moram.

import { conflita, detectarConflitosAgrupado } from './conflitos';

const consulta = (id, hora, extra = {}) => ({
  id,
  medicoId: 1,
  data: '2026-12-01',
  hora,
  ...extra,
});

describe('conflito de consultas', () => {
  it('consultas que se encostam sem se sobrepor nao conflitam', () => {
    // 10:00 ocupa ate 10:30; a outra comeca exatamente as 10:30.
    expect(conflita(consulta(1, '10:00'), consulta(2, '10:30'))).toBe(false);
  });

  it('consultas que se sobrepoem em 15 minutos conflitam', () => {
    expect(conflita(consulta(1, '10:00'), consulta(2, '10:15'))).toBe(true);
  });

  it('o mesmo horario do mesmo profissional conflita', () => {
    expect(conflita(consulta(1, '10:00'), consulta(2, '10:00'))).toBe(true);
  });

  it('profissionais diferentes no mesmo horario nao conflitam', () => {
    expect(conflita(consulta(1, '10:00'), consulta(2, '10:00', { medicoId: 2 }))).toBe(false);
  });

  it('dias diferentes no mesmo horario nao conflitam', () => {
    expect(conflita(consulta(1, '10:00'), consulta(2, '10:00', { data: '2026-12-02' }))).toBe(false);
  });

  it('achando conflitos numa agenda inteira, so aponta os pares que se cruzam', () => {
    const agenda = [
      consulta(1, '09:00'),
      consulta(2, '09:15'),
      consulta(3, '09:45'),
      consulta(4, '10:00', { medicoId: 2 }),
    ];

    const { conflitos } = detectarConflitosAgrupado(agenda);

    // 09:15 e 09:45 so se encostam (09:15 + 30 min = 09:45): nao entram.
    expect(conflitos).toHaveLength(1);
    expect(conflitos[0].map((c) => c.id).sort()).toEqual([1, 2]);
  });
});
