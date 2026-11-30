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
  TEM_LETRA = new RegExp('\\p{L}', 'u');
} catch (erro) {
  TEM_LETRA = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF]/;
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

// Segue em parte a orientacao do NIST (SP 800-63B): sem regra de
// composicao (maiuscula, simbolo), colar permitido e senhas faceis
// barradas. O minimo de 8 fica abaixo dos 15 que o NIST pede para senha
// usada como unico fator, e a lista e curta (ver a decisao 007). O
// servidor compara o texto como vem, entao nao ha trim: so se recusa a
// senha feita apenas de espacos.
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

// Digitos verificadores do CPF. So passa com 11 numeros puros ou com a
// mascara no lugar certo (000.000.000-00): "5.2.9.98224725" tem os mesmos
// numeros e nao e um CPF digitado direito. Digitos todos iguais fecham a
// conta, mas nao sao CPF de ninguem.
function cpfValido(texto) {
  const bruto = String(texto ?? '').trim();

  if (!/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(bruto)) {
    return false;
  }

  const numeros = digitos(bruto);

  if (/^(\d)\1{10}$/.test(numeros)) {
    return false;
  }

  const lista = numeros.split('').map(Number);

  const verificador = (quantidade) => {
    let soma = 0;

    for (let i = 0; i < quantidade; i += 1) {
      soma += lista[i] * (quantidade + 1 - i);
    }

    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  return verificador(9) === lista[9] && verificador(10) === lista[10];
}

function validarCpf(texto) {
  if (!String(texto ?? '').trim()) return 'Informe o CPF.';

  return cpfValido(texto) ? null : 'CPF inválido. Confira os números.';
}

const ANO_MINIMO_NASCIMENTO = 1900;

// Recebe AAAA-MM-DD, que e como o servidor guarda. "agora" entra por
// parametro para o teste nao depender do dia em que roda.
function validarNascimento(iso, agora = new Date()) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));

  if (!partes) return 'Data de nascimento inválida.';

  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const data = new Date(ano, mes - 1, dia);

  // new Date aceita 31/02 e "corrige" para marco: conferir os campos de
  // volta pega a data que nao existe no calendario.
  if (
    data.getFullYear() !== ano ||
    data.getMonth() !== mes - 1 ||
    data.getDate() !== dia
  ) {
    return 'Data de nascimento inválida.';
  }

  if (ano < ANO_MINIMO_NASCIMENTO) {
    return `A data de nascimento não pode ser anterior a ${ANO_MINIMO_NASCIMENTO}.`;
  }

  if (data > agora) return 'A data de nascimento não pode estar no futuro.';

  return null;
}

// =====================================================================
// IDADE
// =====================================================================

const MAIORIDADE = 18;

// A mesma frase no app e na API.
const MENSAGEM_MENOR_DE_IDADE =
  'Menores de 18 anos não criam conta pelo app. Procure a recepção com um responsável.';

// Anos completos: enquanto o aniversario do ano nao chega, conta um a
// menos. Devolve null se a data for invalida.
function idadeEm(iso, agora = new Date()) {
  if (validarNascimento(iso, agora) !== null) return null;

  const [ano, mes, dia] = iso.split('-').map(Number);
  const mesAtual = agora.getMonth() + 1;
  const faltaAniversario =
    mesAtual < mes || (mesAtual === mes && agora.getDate() < dia);

  return agora.getFullYear() - ano - (faltaAniversario ? 1 : 0);
}

// Quem faz 18 anos hoje ja e maior.
function ehMaiorDeIdade(iso, agora = new Date()) {
  const idade = idadeEm(iso, agora);

  return idade !== null && idade >= MAIORIDADE;
}

// =====================================================================
// REGISTRO PROFISSIONAL
// =====================================================================

const REGISTRO_MAXIMO = 20;

// Maiusculas e sem nenhum espaco: " 12345 / sp " vira "12345/SP".
const normalizarRegistro = (texto) =>
  String(texto ?? '').replace(/\s+/g, '').toUpperCase();

// A regra e permissiva de proposito: o formato exato e o tamanho do numero
// nao foram confirmados em fonte oficial. Ela so recusa o que claramente
// nao e um registro. Sem conselho conhecido, basta nao estar vazio.
function validarRegistro(texto, conselho) {
  const registro = normalizarRegistro(texto);

  if (!registro) return 'Informe o registro profissional.';

  if (conselho === 'CRP') {
    // Regional de 01 a 24, barra, numero.
    return /^(0[1-9]|1\d|2[0-4])\/\d{1,6}$/.test(registro)
      ? null
      : 'Informe o CRP como região/número, por exemplo 04/12345.';
  }

  if (conselho === 'CRM') {
    // Numero, barra, UF.
    const partes = /^\d{1,7}\/([A-Z]{2})$/.exec(registro);

    return partes && UFS.includes(partes[1])
      ? null
      : 'Informe o CRM como número/UF, por exemplo 12345/SP.';
  }

  return registro.length > REGISTRO_MAXIMO
    ? `O registro pode ter no máximo ${REGISTRO_MAXIMO} caracteres.`
    : null;
}

// =====================================================================
// ESPECIALIDADE
// =====================================================================

const ESPECIALIDADE_MAXIMO = 60;

// Forma de comparacao: "Psicanálise " e "psicanalise" sao o mesmo nome.
// NFD separa a letra do acento, e a faixa abaixo apaga so os acentos.
function semAcento(texto) {
  return limparNome(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function validarNomeDeEspecialidade(texto) {
  const nome = limparNome(texto);

  if (!nome) return 'Informe o nome da especialidade.';
  if (CONTROLE.test(nome)) return 'O nome tem caracteres inválidos.';
  if (!TEM_LETRA.test(nome)) return 'O nome precisa ter letras.';

  if (nome.length > ESPECIALIDADE_MAXIMO) {
    return `O nome pode ter no máximo ${ESPECIALIDADE_MAXIMO} caracteres.`;
  }

  return null;
}

// =====================================================================
// HORARIOS
// =====================================================================

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// "8:00" vira "08:00". Devolve null se nao for uma hora do dia.
function normalizarHora(texto) {
  const partes = /^(\d{1,2}):(\d{2})$/.exec(String(texto ?? '').trim());

  if (!partes) return null;

  const hora = `${partes[1].padStart(2, '0')}:${partes[2]}`;

  return HORA.test(hora) ? hora : null;
}

// Minutos desde a meia-noite. Comparar "9:00" e "12:00" como texto da
// errado ("9" vem depois de "1"); comparar minutos nao.
function minutosDaHora(texto) {
  const hora = normalizarHora(texto);

  if (hora === null) return null;

  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));
}

function validarFaixaDeHorario(inicio, fim) {
  const minutosInicio = minutosDaHora(inicio);
  const minutosFim = minutosDaHora(fim);

  if (minutosInicio === null || minutosFim === null) {
    return 'Informe os horários no formato HH:MM, por exemplo 08:00.';
  }

  if (minutosInicio >= minutosFim) {
    return 'O horário inicial deve ser menor que o horário final.';
  }

  return null;
}

// Duas faixas ({ horaInicio, horaFim }) se sobrepoem quando uma comeca
// antes de a outra terminar. Encostar (uma acaba as 12:00 e a outra
// comeca as 12:00) nao e sobrepor.
function faixasSeSobrepoem(a, b) {
  return (
    minutosDaHora(a.horaInicio) < minutosDaHora(b.horaFim) &&
    minutosDaHora(b.horaInicio) < minutosDaHora(a.horaFim)
  );
}

module.exports = {
  UFS,
  DDDS,
  NOME_MAXIMO,
  EMAIL_MAXIMO,
  SENHA_MINIMA,
  SENHA_MAXIMA,
  ANO_MINIMO_NASCIMENTO,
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
  cpfValido,
  validarCpf,
  validarNascimento,
  normalizarHora,
  minutosDaHora,
  validarFaixaDeHorario,
  faixasSeSobrepoem,
  REGISTRO_MAXIMO,
  normalizarRegistro,
  validarRegistro,
  ESPECIALIDADE_MAXIMO,
  semAcento,
  validarNomeDeEspecialidade,
  MAIORIDADE,
  MENSAGEM_MENOR_DE_IDADE,
  idadeEm,
  ehMaiorDeIdade,
};
