// testes-validacoes.js - verificacao das validacoes que a API aplica
//
// ATENCAO: este script CRIA dados (pacientes, profissionais, horarios).
// Rode SO contra uma COPIA do banco, nunca contra o db_clinica.json:
//   copie db_clinica.json para uma pasta temporaria
//   npx json-server@1.0.0-beta.15 --watch <copia> --port 3000 --host 127.0.0.1
//   node servidor/auth-api.js
//   node servidor/testes-validacoes.js
//
// Para usar outras portas, suba a API com PORTA e URL_DADOS e rode este
// script com URL_API apontando para ela.

const URL_PADRAO = 'http://localhost:3001';
const API = process.env.URL_API || URL_PADRAO;

let total = 0;
let falhas = 0;

function verificar(nome, esperado, obtido) {
  const passou = esperado === obtido;

  total += 1;

  if (!passou) {
    falhas += 1;
  }

  console.log(
    `${passou ? 'OK    ' : 'FALHOU'} ${nome} | esperado: ${esperado} | obtido: ${obtido}`,
  );
}

async function chamar(metodo, caminho, { token, corpo } = {}) {
  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (corpo !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const resposta = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });

  const texto = await resposta.text();
  let dados = null;

  try {
    dados = JSON.parse(texto);
  } catch (e) {
    dados = texto;
  }

  return { status: resposta.status, dados };
}

// "400 CPF inválido..." : confere o status e a mensagem de uma vez.
const resumo = (r, trecho) =>
  `${r.status} ${String(r.dados?.erro ?? '').includes(trecho) ? trecho : r.dados?.erro}`;

function verificarRecusa(nome, r, status, trecho) {
  verificar(nome, `${status} ${trecho}`, resumo(r, trecho));
}

const sufixo = Date.now();
let sequencia = 0;

// Um CPF valido e novo a cada chamada, para um caso nao depender do outro.
function novoCpf() {
  sequencia += 1;

  const base = String((sufixo + sequencia * 7919) % 1000000000).padStart(9, '0');
  const digito = (numeros) => {
    const soma = numeros
      .split('')
      .reduce((total_, n, i) => total_ + Number(n) * (numeros.length + 1 - i), 0);
    const resto = soma % 11;
    return String(resto < 2 ? 0 : 11 - resto);
  };
  const comUm = base + digito(base);
  const completo = comUm + digito(comUm);

  return `${completo.slice(0, 3)}.${completo.slice(3, 6)}.${completo.slice(6, 9)}-${completo.slice(9)}`;
}

const novoEmail = (rotulo) => {
  sequencia += 1;
  return `${rotulo}.${sufixo}.${sequencia}@exemplo.com`;
};

const paciente = (extra = {}) => ({
  nome: 'Paciente de Teste',
  cpf: novoCpf(),
  dataNascimento: '1990-01-01',
  ...extra,
});

const autocadastro = (extra = {}) => ({
  nome: 'Conta de Teste',
  cpf: novoCpf(),
  dataNascimento: '1990-01-01',
  email: novoEmail('conta'),
  senha: 'umaSenhaBoa1',
  aceiteTermos: true,
  ...extra,
});

async function testarPacientes(token) {
  const criar = (extra) =>
    chamar('POST', '/pacientes', { token, corpo: paciente(extra) });

  verificarRecusa('paciente: CPF invalido', await criar({ cpf: 'abc' }), 400, 'CPF inválido');
  verificarRecusa('paciente: nascimento no futuro', await criar({ dataNascimento: '2099-01-01' }), 400, 'no futuro');
  verificarRecusa('paciente: telefone invalido', await criar({ telefone: '123' }), 400, 'telefone com DDD');
  verificarRecusa('paciente: e-mail invalido', await criar({ email: 'a@b' }), 400, 'e-mail válido');
  verificarRecusa('paciente: CEP invalido', await criar({ cep: '3014' }), 400, 'CEP');
  verificarRecusa('paciente: UF invalida', await criar({ uf: 'XX' }), 400, 'UF válida');
  verificarRecusa('paciente: nome sem letras', await criar({ nome: '123' }), 400, 'letras');

  const r = await criar({
    nome: '  Ana    Maria ',
    telefone: '31987654321',
    email: ' Ana@Exemplo.COM ',
    cep: '30140071',
    uf: 'mg',
  });

  verificar(
    'paciente: valido e gravado padronizado',
    '201 Ana Maria|(31) 98765-4321|ana@exemplo.com|30140-071|MG',
    `${r.status} ${[r.dados?.nome, r.dados?.telefone, r.dados?.email, r.dados?.cep, r.dados?.uf].join('|')}`,
  );
}

async function testarCpfRepetido(token) {
  const original = paciente();
  const a = await chamar('POST', '/pacientes', { token, corpo: original });
  const outro = paciente();
  await chamar('POST', '/pacientes', { token, corpo: outro });

  verificarRecusa(
    'CPF repetido no POST, sem pontos',
    await chamar('POST', '/pacientes', {
      token,
      corpo: paciente({ cpf: original.cpf.replace(/\D/g, '') }),
    }),
    409,
    'Já existe um paciente',
  );

  const proprio = await chamar('PUT', `/pacientes/${a.dados?.id}`, {
    token,
    corpo: original,
  });
  verificar('PUT sem mudar o proprio CPF', 200, proprio.status);

  verificarRecusa(
    'PUT com o CPF de outro paciente',
    await chamar('PUT', `/pacientes/${a.dados?.id}`, {
      token,
      corpo: { ...original, cpf: outro.cpf },
    }),
    409,
    'Já existe um paciente',
  );
}

// Cada caso de horario usa um profissional recem-criado, de agenda vazia.
async function novoProfissional(token) {
  const r = await chamar('POST', '/medicos', {
    token,
    corpo: {
      nome: 'Profissional de Teste',
      especialidadeId: '1',
      crm: '04/54321',
      email: novoEmail('profissional'),
    },
  });

  return r.dados?.medico?.id;
}

async function testarHorarios(token) {
  const medicoId = await novoProfissional(token);
  const criar = (horaInicio, horaFim) =>
    chamar('POST', '/horarios', {
      token,
      corpo: { medicoId, diaSemana: 'Segunda-feira', horaInicio, horaFim },
    });

  const cedo = await criar('8:00', '12:00');
  verificar(
    'horario: 8:00 gravado como 08:00',
    '201 08:00',
    `${cedo.status} ${cedo.dados?.horaInicio}`,
  );

  verificarRecusa('horario: faixa cruzada', await criar('10:00', '14:00'), 409, 'cruza com o de 08:00');

  const encostada = await criar('12:00', '18:00');
  verificar('horario: faixa encostada', 201, encostada.status);
}

async function testarAutocadastro() {
  const criar = (extra) =>
    chamar('POST', '/auth/registrar', { corpo: autocadastro(extra) });

  verificarRecusa('autocadastro: senha comum', await criar({ senha: 'clinica123' }), 400, 'muito comum');
  verificarRecusa('autocadastro: e-mail invalido', await criar({ email: 'a@b' }), 400, 'e-mail válido');
  verificarRecusa('autocadastro: nascimento antes de 1900', await criar({ dataNascimento: '1899-12-31' }), 400, 'anterior a 1900');
}

async function testarRegistroEContato(token) {
  const criar = (extra) =>
    chamar('POST', '/medicos', {
      token,
      corpo: {
        nome: 'Profissional de Teste',
        especialidadeId: '1',
        crm: '04/54321',
        email: novoEmail('registro'),
        ...extra,
      },
    });

  // Especialidade 1 e de Psicologia (CRP) e a 7 e de Psiquiatria (CRM).
  verificarRecusa('registro: CRP invalido', await criar({ crm: '99/1' }), 400, 'CRP');
  verificarRecusa('registro: CRM com UF inexistente', await criar({ especialidadeId: '7', crm: '12345/XX' }), 400, 'CRM');
  verificar('registro: CRP valido', 201, (await criar({})).status);

  const crm = await criar({ especialidadeId: '7', crm: ' 12345 / sp ' });
  verificar(
    'registro: CRM valido gravado padronizado',
    '201 12345/SP',
    `${crm.status} ${crm.dados?.medico?.crm}`,
  );

  verificarRecusa('profissional: e-mail invalido', await criar({ email: 'a@b' }), 400, 'e-mail válido');
  verificarRecusa('profissional: telefone invalido', await criar({ telefone: '123' }), 400, 'telefone com DDD');
}

async function testarEspecialidadeRepetida(token) {
  const nome = `Orientação de Teste ${sufixo}`;
  const criar = (valor) =>
    chamar('POST', '/especialidades', {
      token,
      corpo: { nome: valor, area: 'Psicologia' },
    });

  verificar('especialidade: nome novo', 201, (await criar(nome)).status);
  verificarRecusa(
    'especialidade: repetida sem acento e em maiusculas',
    await criar(`  ORIENTACAO   DE TESTE ${sufixo} `),
    409,
    'Já existe uma especialidade',
  );
}

// "AAAA-MM-DD" de quem faz esta idade daqui a "dias" dias.
function nascimentoDeQuemTem(anos, dias = 0) {
  const hoje = new Date();
  const data = new Date(
    hoje.getFullYear() - anos,
    hoje.getMonth(),
    hoje.getDate() + dias,
  );
  const doisDigitos = (n) => String(n).padStart(2, '0');

  return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`;
}

async function testarIdade() {
  const criar = (dataNascimento) =>
    chamar('POST', '/auth/registrar', {
      corpo: autocadastro({ dataNascimento }),
    });

  verificarRecusa('autocadastro: menor de idade', await criar(nascimentoDeQuemTem(15)), 400, 'Menores de 18');
  verificarRecusa('autocadastro: 18 anos so amanha', await criar(nascimentoDeQuemTem(18, 1)), 400, 'Menores de 18');
  verificar('autocadastro: adulto', 201, (await criar(nascimentoDeQuemTem(30))).status);
}

async function testarApi() {
  const login = await chamar('POST', '/login', {
    corpo: { email: 'recepcao@clinica.com', senha: 'clinica123' },
  });
  const token = login.dados?.token;

  verificar('login da recepcao', 200, login.status);

  await testarPacientes(token);
  await testarCpfRepetido(token);
  await testarHorarios(token);
  await testarAutocadastro();
  await testarRegistroEContato(token);
  await testarEspecialidadeRepetida(token);
  await testarIdade();
}

async function main() {
  try {
    await testarApi();
  } catch (e) {
    falhas += 1;
    total += 1;
    console.log(
      `FALHOU execucao interrompida: ${e.message}. Os dois servidores estao no ar?`,
    );
  }

  console.log(`== ${total - falhas} de ${total} casos OK`);

  if (API === URL_PADRAO) {
    console.log(
      'Estes testes criam dados. Se a API usou o db_clinica.json, pare os servidores e rode git restore db_clinica.json',
    );
  }

  // exitCode em vez de process.exit(): no Windows, sair logo depois de um
  // fetch pode derrubar o Node com erro interno.
  process.exitCode = falhas > 0 ? 1 : 0;
}

main();
