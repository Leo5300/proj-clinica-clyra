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

// =====================================================================
// NORMALIZACAO
// =====================================================================

// Espacos repetidos viram um so e as pontas saem. NFC junta letra e
// acento soltos numa letra so, igual ao que o teclado do celular entrega.
function limparNome(texto) {
  const bruto = String(texto ?? '');
  const composto =
    typeof bruto.normalize === 'function' ? bruto.normalize('NFC') : bruto;

  return composto.replace(/\s+/g, ' ').trim();
}

const normalizarEmail = (texto) => String(texto ?? '').trim().toLowerCase();

const normalizarUf = (texto) => String(texto ?? '').trim().toUpperCase();

// DDD que existe e depois 9 digitos de celular (o primeiro e 9) ou 8 de
// fixo (o primeiro vai de 2 a 5). A faixa do primeiro digito do fixo e a
// pratica conhecida, nao um texto oficial que a gente tenha conferido.
function telefoneValido(numeros) {
  const ddd = numeros.slice(0, 2);
  const numero = numeros.slice(2);

  return (
    DDDS.has(ddd) && (/^9\d{8}$/.test(numero) || /^[2-5]\d{7}$/.test(numero))
  );
}

// "(31) 98765-4321", ou null se nao for um telefone brasileiro com DDD.
function normalizarTelefone(texto) {
  const numeros = semCodigoDoPais(digitos(texto));

  return telefoneValido(numeros) ? mascararTelefone(numeros) : null;
}

// "30140-071", ou null se nao tiver 8 digitos.
function normalizarCep(texto) {
  const numeros = digitos(texto);

  return numeros.length === 8 ? mascararCep(numeros) : null;
}

// =====================================================================
// VALIDACAO - cada funcao devolve a mensagem de erro ou null
// =====================================================================

const NOME_MAXIMO = 120;
const EMAIL_MAXIMO = 254;
const SENHA_MINIMA = 8;
const SENHA_MAXIMA = 128;

// Formato permissivo de proposito: algo antes e depois do @ e um ponto no
// dominio. Recusar um e-mail estranho que existe e pior do que aceitar um
// errado, e so uma mensagem de confirmacao provaria de quem e o endereco.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const CONTROLE = /[\u0000-\u001F\u007F]/;

// \p{L} e "qualquer letra de qualquer alfabeto". Se o motor do aparelho
// nao conhecer \p, cai para as letras latinas com acento.
let TEM_LETRA;

try {
  TEM_LETRA = new RegExp('\p{L}', 'u');
} catch (erro) {
  TEM_LETRA = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
}

// Senhas que todo mundo tenta primeiro. Lista curta de proposito: so
// barra o obvio.
const SENHAS_COMUNS = [
  '12345678',
  '123456789',
  '1234567890',
  '11111111',
  '00000000',
  'password',
  'password1',
  'senha123',
  'senha1234',
  'qwertyui',
  'qwerty123',
  'abc12345',
  'clinica123',
  'medico123',
];

function validarNome(texto) {
  const bruto = String(texto ?? '');
  const nome = limparNome(bruto);

  if (!nome) return 'Informe o nome.';
  if (CONTROLE.test(nome)) return 'O nome tem caracteres inválidos.';
  if (!TEM_LETRA.test(nome)) return 'O nome precisa ter letras.';

  if (nome.length > NOME_MAXIMO) {
    return `O nome pode ter no máximo ${NOME_MAXIMO} caracteres.`;
  }

  return null;
}

function validarEmail(texto) {
  const email = normalizarEmail(texto);

  if (!email) return 'Informe o e-mail.';

  if (email.length > EMAIL_MAXIMO || !EMAIL.test(email)) {
    return 'Informe um e-mail válido.';
  }

  return null;
}

function validarTelefone(texto) {
  return normalizarTelefone(texto) === null
    ? 'Informe o telefone com DDD, por exemplo (31) 98765-4321.'
    : null;
}

function validarCep(texto) {
  const numeros = digitos(texto);

  return numeros.length !== 8 || /^0+$/.test(numeros)
    ? 'Informe um CEP com 8 números.'
    : null;
}

function validarUf(texto) {
  return UFS.includes(normalizarUf(texto)) ? null : 'Escolha uma UF válida.';
}

// Segue a orientacao do NIST (SP 800-63B): o que protege e o tamanho,
// aceitar colar e barrar senhas conhecidas. Nao ha regra de composicao
// (maiuscula, simbolo). O servidor compara o texto como vem, entao nao ha
// trim: so se recusa a senha feita apenas de espacos.
function validarSenha(texto) {
  if (typeof texto !== 'string' || texto === '') return 'Informe a senha.';

  if (texto.length < SENHA_MINIMA) {
    return `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;
  }

  if (texto.length > SENHA_MAXIMA) {
    return `A senha pode ter no máximo ${SENHA_MAXIMA} caracteres.`;
  }

  if (texto.trim() === '') return 'A senha não pode ter só espaços.';

  if (SENHAS_COMUNS.includes(texto.toLowerCase())) {
    return 'Essa senha é muito comum. Escolha outra.';
  }

  return null;
}

module.exports = {
  UFS,
  DDDS,
  NOME_MAXIMO,
  EMAIL_MAXIMO,
  SENHA_MINIMA,
  SENHA_MAXIMA,
  digitos,
  semCodigoDoPais,
  mascararCpf,
  mascararData,
  mascararTelefone,
  mascararCep,
  mascararHora,
  limparNome,
  normalizarEmail,
  normalizarUf,
  normalizarTelefone,
  normalizarCep,
  validarNome,
  validarEmail,
  validarTelefone,
  validarCep,
  validarUf,
  validarSenha,
};
