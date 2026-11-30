// faixas.js - logica de escolha das faixas de atendimento
//
// Funcoes puras usadas pela tela de horario: em vez de digitar, a pessoa
// toca numa opcao, e o que se cruzaria com outro horario nem pode ser
// escolhido. O servidor continua conferindo tudo ao gravar.
//
// CommonJS, como o formatos.js, para o teste rodar direto no Node.

const { minutosDaHora, faixasSeSobrepoem } = require('./formatos');

// A consulta dura 30 minutos, entao as opcoes andam de 30 em 30.
const PASSO_MIN = 30;
const PRIMEIRA_HORA = '06:00';
const ULTIMA_HORA = '22:00';

const ATALHOS = [
  { rotulo: 'Manhã', horaInicio: '08:00', horaFim: '12:00' },
  { rotulo: 'Tarde', horaInicio: '14:00', horaFim: '18:00' },
];

const doisDigitos = (numero) => String(numero).padStart(2, '0');

const horaDosMinutos = (minutos) =>
  `${doisDigitos(Math.floor(minutos / 60))}:${doisDigitos(minutos % 60)}`;

// Todas as horas da grade, de PRIMEIRA_HORA a ULTIMA_HORA. Um horario
// antigo fora da grade (como 08:15) entra junto, para a edicao nao perder
// o valor que ja existe.
function grade(extra) {
  const horas = [];

  for (
    let m = minutosDaHora(PRIMEIRA_HORA);
    m <= minutosDaHora(ULTIMA_HORA);
    m += PASSO_MIN
  ) {
    horas.push(horaDosMinutos(m));
  }

  if (minutosDaHora(extra) !== null && !horas.includes(extra)) {
    horas.push(extra);
    horas.sort((a, b) => minutosDaHora(a) - minutosDaHora(b));
  }

  return horas;
}

// Faixas do mesmo profissional no mesmo dia, em ordem. Ao editar, a
// propria faixa (ignorarId) nao conta.
function faixasOcupadas(horarios, { medicoId, diaSemana, ignorarId }) {
  return horarios
    .filter(
      (h) =>
        String(h.medicoId) === String(medicoId) &&
        h.diaSemana === diaSemana &&
        (ignorarId === undefined || String(h.id) !== String(ignorarId)) &&
        minutosDaHora(h.horaInicio) !== null &&
        minutosDaHora(h.horaFim) !== null,
    )
    .sort((a, b) => minutosDaHora(a.horaInicio) - minutosDaHora(b.horaInicio));
}

// A faixa ocupada que cruza com a escolhida, ou null.
function faixaEmConflito(ocupadas, horaInicio, horaFim) {
  return (
    ocupadas.find((h) => faixasSeSobrepoem(h, { horaInicio, horaFim })) ?? null
  );
}

// Inicios possiveis: livre = false quando a hora cai dentro de uma faixa
// ocupada. Comecar exatamente quando outra termina e permitido.
function opcoesDeInicio(ocupadas, atual) {
  const ultima = minutosDaHora(ULTIMA_HORA);

  return grade(atual)
    .filter((hora) => minutosDaHora(hora) < ultima)
    .map((hora) => {
      const m = minutosDaHora(hora);
      const dentro = ocupadas.some(
        (h) =>
          minutosDaHora(h.horaInicio) <= m && m < minutosDaHora(h.horaFim),
      );

      return { hora, livre: !dentro };
    });
}

// Fins possiveis: depois do inicio e no maximo ate comecar a proxima
// faixa ocupada.
function opcoesDeFim(ocupadas, horaInicio, atual) {
  const inicio = minutosDaHora(horaInicio);

  if (inicio === null) return [];

  const proximas = ocupadas
    .map((h) => minutosDaHora(h.horaInicio))
    .filter((m) => m >= inicio);
  const limite = proximas.length ? Math.min(...proximas) : Infinity;

  return grade(atual).filter((hora) => {
    const m = minutosDaHora(hora);

    return m > inicio && m <= limite;
  });
}

// "4h", "4h30" ou "30 min".
function textoDaDuracao(horaInicio, horaFim) {
  const total = minutosDaHora(horaFim) - minutosDaHora(horaInicio);
  const horas = Math.floor(total / 60);
  const minutos = total % 60;

  if (!horas) return `${minutos} min`;

  return minutos ? `${horas}h${doisDigitos(minutos)}` : `${horas}h`;
}

// Quantas consultas de 30 minutos cabem na faixa.
function consultasNaFaixa(horaInicio, horaFim) {
  return Math.floor(
    (minutosDaHora(horaFim) - minutosDaHora(horaInicio)) / PASSO_MIN,
  );
}

module.exports = {
  PASSO_MIN,
  PRIMEIRA_HORA,
  ULTIMA_HORA,
  ATALHOS,
  grade,
  faixasOcupadas,
  faixaEmConflito,
  opcoesDeInicio,
  opcoesDeFim,
  textoDaDuracao,
  consultasNaFaixa,
};
