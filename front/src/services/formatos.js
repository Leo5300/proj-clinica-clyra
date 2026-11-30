// formatos.js - mascaras, normalizacao e validacao dos campos de cadastro
//
// O MESMO arquivo vive em servidor/formatos.js: o app usa para ajudar
// enquanto a pessoa digita e a API usa para decidir de verdade. O teste
// servidor/regras.teste.js confere que os dois continuam iguais; se mexer
// aqui, copie o arquivo para o outro lado.
//
// So funcoes puras, sem rede e sem relogio escondido. E CommonJS de
// proposito: o mesmo arquivo roda no app (o Metro entende) e no Node, sem
// instalar nada para testar.
//
// Tres ideias, nesta ordem de uso:
//   mascara       formata enquanto a pessoa digita ("12345678901" vira
//                 "123.456.789-01"); nunca recusa nada
//   normalizacao  padroniza antes de salvar (espacos, maiusculas, formato)
//   validacao     devolve a mensagem de erro, ou null quando esta certo

const digitos = (texto) => String(texto ?? '').replace(/\D/g, '');

// As 27 unidades da federacao, em ordem alfabetica da sigla.
const UFS = [
  'AC', 'AL', 'AM', 'AP', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MG', 'MS',
  'MT', 'PA', 'PB', 'PE', 'PI', 'PR', 'RJ', 'RN', 'RO', 'RR', 'RS', 'SC',
  'SE', 'SP', 'TO',
];

// Os 67 codigos de area (DDD) em uso no Brasil.
const DDDS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

// =====================================================================
// MASCARAS
// =====================================================================

// 000.000.000-00
function mascararCpf(texto) {
  return digitos(texto)
    .slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

// dd/mm/aaaa, que e como a pessoa le e digita no app
function mascararData(texto) {
  return digitos(texto)
    .slice(0, 8)
    .replace(/^(\d{2})(\d)/, '$1/$2')
    .replace(/^(\d{2})\/(\d{2})(\d)/, '$1/$2/$3');
}

// Numero colado com +55 ou 55 na frente (12 digitos ou mais): tira o
// codigo do pais. Com 11 digitos ou menos, "55" e um DDD.
function semCodigoDoPais(numeros) {
  return numeros.length >= 12 && numeros.startsWith('55')
    ? numeros.slice(2)
    : numeros;
}

// (00) 00000-0000 para celular e (00) 0000-0000 para fixo
function mascararTelefone(texto) {
  return semCodigoDoPais(digitos(texto))
    .slice(0, 11)
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{4,5})(\d{4})$/, '$1-$2');
}

// 00000-000
function mascararCep(texto) {
  return digitos(texto)
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, '$1-$2');
}

// HH:MM. Quem digita "9" quer "09", entao o zero entra sozinho.
function mascararHora(texto) {
  let numeros = digitos(texto);

  if (numeros && numeros[0] > '2') {
    numeros = `0${numeros}`;
  }

  return numeros.slice(0, 4).replace(/^(\d{2})(\d)/, '$1:$2');
}

module.exports = {
  UFS,
  DDDS,
  digitos,
  semCodigoDoPais,
  mascararCpf,
  mascararData,
  mascararTelefone,
  mascararCep,
  mascararHora,
};
