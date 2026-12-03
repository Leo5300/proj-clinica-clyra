# CLYRA — Sistema de Agendamento para Clínica Médica

> Projeto integrador da Unidade Curricular **Aplicações Mobile**, construído ao longo de 16 aulas.

**Squad:** Felipe Augusto da Silva, Jean Vinicius Rodrigues de Oliveira, Leonardo Marchi Malheiros, Gabriel Vinicius Martins
**Curso:** Superior de Tecnologia em Análise e Desenvolvimento de Sistemas — Turma CSTADS601
**Professor:** Prof. Dr. Maurício Falvo

---

## Sobre o desafio

Este projeto é a resposta à Situação de Aprendizagem Desafiadora da unidade curricular:
criar a aplicação mobile de um sistema de agendamento de consultas para uma clínica
médica, atendendo pacientes e médicos com um aplicativo que vai além do CRUD básico.

O aplicativo consome a API RESTful da clínica (cadastro de pacientes, médicos,
especialidades, horários, agendamento e cancelamento de consultas — toda a comunicação
deve ocorrer via HTTPS por lidar com dados sensíveis de pacientes) e integra:

- **Recursos nativos do dispositivo:** câmera, Bluetooth, GPS e biometria.
- **Recursos de plataforma:** notificações locais/push, mapas, SMS e processamento em
  segundo plano (background), com uso de multithread para não travar a interface.
- **Web Services de terceiros:** notificação push, gateway de SMS e provedor de mapas.

A Clyra é posicionada como clínica de psicologia e psiquiatria. Essa escolha da squad
orienta a identidade visual (tons de verde e lavanda, linguagem acolhedora) e o cuidado
com o que aparece na tela bloqueada do paciente.

## Estrutura do repositório

```
proj-clinica-clyra/
├── back/              API em Spring Boot (Java) — prevista para depois; não sobe neste momento
├── docs/              wireframes, design system e registros: decisoes/, consolidacao/ e qualidade/
├── front/             aplicação mobile em React Native + Expo
├── servidor/          API mock da clínica em Node (auth-api.js), regras, validações, testes e gateways de SMS
├── db_clinica.json    dados mock, servidos pelo json-server
└── README.md
```

O índice da pasta `docs/` está em [`docs/README.md`](docs/README.md).

Organização do `front/`:

```
front/
├── App.js
├── App.test.js        teste da jornada completa do app (Jest)
├── app.config.js      configuração do Expo lida por código (chave do Google Maps)
├── app.json
├── jest.config.json
├── jest.setup.js
├── index.js
└── src/
    ├── components/    peças prontas da interface (botões, listas, cartões, mapa)
    ├── navigation/    AppNavigator (rotas) e permissoes (quem vê o quê)
    ├── screens/       uma tela por arquivo, com o teste ao lado (*.test.js)
    ├── services/      tudo o que fala com o aparelho, a API ou serviços de fora (lista abaixo)
    ├── testes/        apoio dos testes: montar a tela com seus provedores, entrar com um perfil, Bluetooth falso
    └── theme/         cores, fontes, espaços, raios e movimento
```

Serviços (`front/src/services/`), cada um o único ponto do app que conversa com o que o nome diz:

| Grupo | Arquivos |
|---|---|
| API e sessão | `api`, `sessao`, `httpExterno`, `viacep`, `profissionais` |
| Periféricos | `camera`, `bluetooth`, `localizacao`, `haptica` |
| Avisos | `lembretes`, `push`, `sms` |
| Agenda e processamento | `conflitos`, `processamento`, `useTarefaPesada`, `sincronizacao`, `useSincronizacao`, `tarefaBackground`, `datas` |
| Dados e aparência | `formatos`, `preferencias`, `primeiraVez` |

## Perfis de acesso

O app tem três perfis. Cada um entra com o próprio login e vê só o que precisa. Quem
garante o acesso é o servidor: esconder um botão na tela é só experiência de uso.

| Área | Recepção | Médico | Paciente |
|---|---|---|---|
| Agendar | para qualquer paciente | — | só para si |
| Consultas | todas | "Minha agenda" (só as dele) | "Minhas consultas" |
| Remarcar / cancelar | sim | — | até 24 h antes |
| Pacientes | cadastra, edita e exclui | "Meus pacientes", só leitura | edita os próprios dados de contato |
| Médicos e especialidades | cadastra, edita e exclui | — | — |
| Horários | de todos os médicos | só os próprios | — |
| Sinais vitais | — | registra e lê dos seus pacientes | envia os próprios antes da consulta |
| Como chegar (GPS) | — | — | sim |
| Meu perfil e trocar senha | sim | sim | sim |

Como cada perfil é criado:

- **Paciente:** cria a própria conta no app ("Criar conta de paciente"), com aceite do uso
  dos dados conforme a LGPD. Se a recepção já tinha cadastrado o mesmo CPF, a conta é
  vinculada a esse cadastro (a data de nascimento precisa conferir).
- **Médico:** a recepção cadastra (CRM e e-mail obrigatórios). O app mostra uma senha
  temporária uma única vez, e o médico cria a própria senha no primeiro acesso.
- **Recepção:** existe só nos dados iniciais da API. Nenhuma tela cria recepção.

Regras do servidor: 401 = sessão ausente ou expirada (volta ao login); 403 = o perfil não
pode fazer isso (mostra aviso, não desloga); 404 = o registro não existe ou não é seu;
409 = conflito (médico ocupado, horário fora do atendimento). A sessão da equipe dura 8 h
e a do paciente, 30 dias.

O registro completo da decisão está em
[`docs/decisoes/001-perfis-e-autorizacao.md`](docs/decisoes/001-perfis-e-autorizacao.md).

## Funcionalidades

Checklist dos entregáveis previstos na Situação de Aprendizagem Desafiadora do Plano de
Ensino. Marcado conforme cada item é implementado pela squad.

- [x] Protótipo wireframe das interfaces da aplicação (Figma)
- [x] Projeto do aplicativo configurado e versionado no Git
- [x] Cadastro de foto de perfil (paciente e médico) via câmera do dispositivo
- [x] Login com biometria implementado para médico/recepção
- [x] Geolocalização (GPS) com cálculo de distância/tempo até a clínica
- [x] Importação de sinais vitais de um periférico via Bluetooth antes da consulta
      (modo simulado no Expo Go; o modo real exige development build)
- [x] Implementação das interfaces de listagem (leitura) para pacientes, médicos,
      especialidades e horários, consumindo a API RESTful
- [x] Operações de escrita (cadastro/edição/exclusão) para pacientes, médicos,
      especialidades e horários
- [ ] Integração inicial com os endpoints de usuários e login, via HTTPS
      (login com token feito; os mocks rodam em HTTP, ver "Decisões técnicas")
- [x] Identificação dos recursos que dependem de Web Services de terceiros
- [x] Notificação local/push como lembrete de consulta agendada
      (lembrete local pronto; no push o aparelho já é registrado na API e o contrato está
      definido, mas o envio pelo servidor ainda não existe e o push só roda em development build)
- [x] Processamento para tarefas pesadas não travarem a interface
      (conferência da agenda em fatias, com algoritmo agrupado; não usa segunda thread, ver
      "E o `react-native-worklets`?")
- [x] Sincronização da agenda em segundo plano (tarefa/serviço background)
      (botão, volta ao app e tarefa periódica opcional; a tarefa só roda em development build)
- [x] Mapa exibindo a localização da clínica dentro do aplicativo
      (no Expo Go; o build Android precisa da chave do Google, ver "Chave do Google Maps")
- [x] Confirmação/cancelamento de consulta enviado por SMS
      (pelo celular com `expo-sms` e pela clínica com gateway; envio real pelo Twilio em conta de teste)
- [x] Funcionalidade de agendamento de consultas (paciente)
- [x] Funcionalidade de listagem das consultas agendadas
- [x] Funcionalidade de cancelamento de consulta
- [x] Funcionalidade de visualização de agenda para o médico
- [x] Aplicação com testes end-to-end rodando com sucesso
      (suíte Jest com a jornada completa do app e testes de tela, ver "Testes"; não há teste
      automático em aparelho real, como Detox ou Maestro)
- [ ] Documentação do sistema — guia do usuário e técnica
- [ ] Build de produção gerado e documentação dos passos de publicação nas lojas
- [ ] Versão final do aplicativo pronta para apresentação

## Telas principais

| Tela | Funcionalidade | Perfis | Navega para |
|---|---|---|---|
| Login | Entrada por e-mail e senha. | todos | Home, Criar conta, Trocar senha |
| Login biométrico | Destrava a sessão já salva com a biometria do aparelho. | todos | Home, Login |
| Criar conta | Autocadastro do paciente, com vínculo por CPF. | paciente | Home |
| Trocar senha | Obrigatória no primeiro acesso do médico; voluntária pelo perfil. | todos | Home, Meu perfil |
| Home | Saudação, cartão do dia (próxima consulta, agenda de hoje ou movimento da clínica) e atalhos do perfil. | todos | atalhos do perfil, Meu perfil |
| Meu perfil | Foto, dados de acesso, trocar senha e sair. | todos | Meus dados, Trocar senha, Login |
| Agendar | Escolha de especialidade, médico, dia e horário livre. | recepção, paciente | Consultas, Enviar SMS (recepção) |
| Consultas | Lista em Hoje, Próximas e Anteriores. | todos | Detalhe da consulta, Agendar |
| Detalhe da consulta | Dados da consulta, sinais vitais, remarcar e cancelar. | todos | Agendar, Sinais vitais, Enviar SMS (recepção) |
| Sinais vitais | Leitura por Bluetooth ou digitação manual, gravada no prontuário. | médico, paciente | Detalhe da consulta |
| Pacientes | Lista de pacientes (médico: só os seus, em modo leitura). | recepção, médico | Cadastro/Edição de paciente |
| Cadastro/Edição de paciente | Cadastro com CEP (ViaCEP) e foto; "Meus dados" para o paciente. | todos | — |
| Médicos | Lista com cadastro, edição e exclusão. | recepção | Cadastro/Edição de médico |
| Cadastro/Edição de médico | Cadastro com foto e criação do acesso ao app. | recepção | Médicos |
| Horários | Horários de atendimento (médico: só os seus). | recepção, médico | Cadastro de horário |
| Especialidades | Lista com cadastro, edição e exclusão. | recepção | Cadastro de especialidade |
| Como chegar | Mapa da clínica, endereço, telefone e distância em linha reta pelo GPS; abre o app de mapas do aparelho. | paciente | — |
| Verificar agenda | Conferência da agenda inteira, status da sincronização, "Atualizar agora" e a chave da tarefa periódica. | recepção | Histórico de sincronização |
| Histórico de sincronização | As 20 últimas sincronizações: quando, quem pediu e como terminaram. | recepção | Verificar agenda |
| Enviar SMS | Lembrete, confirmação, remarcação ou cancelamento ao paciente, pelo celular de quem atende ou pela clínica, com contador de mensagens e status da entrega. | recepção | Detalhe da consulta |
| Sem acesso | Aparece quando o perfil não pode abrir uma tela. | todos | Home |

## Tecnologias

- [React Native](https://reactnative.dev/) com [Expo](https://expo.dev/) SDK 58
- [React Navigation](https://reactnavigation.org/) — `@react-navigation/native` e
  `@react-navigation/native-stack`
- `@expo/vector-icons` — famílias Feather e MaterialCommunityIcons
- `expo-secure-store` (token e sessão), `expo-image-picker` (câmera),
  `expo-local-authentication` (biometria), `expo-location` (GPS),
  `expo-notifications` e `@react-native-async-storage/async-storage` (lembretes),
  `react-native-ble-plx` e `buffer` (Bluetooth), `expo-task-manager` e
  `expo-background-task` (sincronização em segundo plano), `react-native-maps` (mapa da clínica)
  e `expo-sms` (SMS pelo celular de quem atende)
- `fetch` nativo para consumo da API (sem axios — decisão registrada em
  "Decisões técnicas")
- [Jest](https://jestjs.io/), `jest-expo` e
  [React Native Testing Library](https://callstack.github.io/react-native-testing-library/)
  (testes das telas e das regras; dependências de desenvolvimento)
- API mock em Node puro (`servidor/auth-api.js`) com os dados no `db_clinica.json`,
  servidos pelo `json-server`
- Gateway de SMS em Node puro: simulado (`servidor/gateway-sms.js`) e real, pelo
  [Twilio](https://www.twilio.com/) (`servidor/gateway-sms-twilio.js`, só com `fetch`, sem pacote)

## Pré-requisitos

- [Node.js](https://nodejs.org/) 20.6 ou mais novo (o `npm run gateway:twilio` usa `--env-file`,
  que não existe em versões anteriores)
- npm
- [Expo Go](https://expo.dev/go) no celular físico, **ou** emulador Android/iOS
- Git

## Instalação e configuração

```bash
git clone https://github.com/Leo5300/proj-clinica-clyra.git
cd proj-clinica-clyra/front
npm ci
```

### Variáveis de configuração

O app fala com um único servidor: a API da clínica, na porta `3001`. O endereço é
montado em `front/src/services/api.js` a partir de uma variável de ambiente.

1. Copie `front/.env.example` para `front/.env.local`.
2. Descubra o IPv4 da sua máquina na rede atual (`ipconfig` no Windows, `ifconfig`/`ip a`
   no Mac/Linux) e preencha em `EXPO_PUBLIC_API_HOST` dentro de `front/.env.local`.

> Em dispositivo físico (Expo Go), `localhost` não funciona — no aparelho, `localhost` é
> o próprio aparelho. O IP muda quando a rede muda; confira antes de cada sessão de
> trabalho e reinicie o `npx expo start` se trocar.
>
> `front/.env.local` nunca deve ser commitado — cada pessoa da squad tem o próprio IP.

### Subindo os servidores (durante o desenvolvimento)

São dois servidores, em dois terminais, na raiz do repositório:

```bash
npx json-server --watch db_clinica.json --port 3000
```

```bash
node servidor/auth-api.js
```

O `json-server` guarda os dados; só a API (`auth-api.js`) conversa com ele, e o app só
conversa com a API. Assim toda requisição passa pelas regras de cada perfil.

Para o SMS (Aula 13), um terceiro terminal sobe o gateway, que só a API chama:

```bash
cd front
npm run gateway          # simulado: nada sai de verdade
npm run gateway:twilio   # real, pelo Twilio (precisa de servidor/.env, ver "Envio real pelo Twilio")
```

> **Bloqueie a porta 3000 no firewall.** Na versão do json-server usada
> (1.0.0-beta.15), a opção `--host` não tem efeito e ele aceita conexões da rede. Sem o
> bloqueio, um aparelho no mesmo Wi-Fi acessa os dados sem passar pelas regras da API.
> No Windows, em um terminal como administrador:
>
> ```
> netsh advfirewall firewall add rule name="CLYRA json-server 3000" dir=in action=block protocol=TCP localport=3000
> ```

Logins de teste (dados didáticos; as senhas ficam guardadas só como hash):

| Perfil | E-mail | Senha |
|---|---|---|
| Recepção | `recepcao@clinica.com` | `clinica123` |
| Médico | `joao@clinica.com` | `medico123` |
| Paciente | `lucas@exemplo.com` | `paciente123` |

O `json-server` grava no `db_clinica.json`. Depois de testar, pare os servidores e rode
`git restore db_clinica.json` — dado de teste nunca é commitado.

## Como executar

```bash
cd front
npx expo start
```

Escaneie o QR Code com o Expo Go, ou pressione `a` / `i` para abrir em um emulador.

> Se o computador tiver mais de uma placa de rede (VirtualBox, VPN), o Expo pode anunciar
> o IP errado e o app fica carregando para sempre. No Windows, antes do
> `npx expo start`, na mesma janela: `set REACT_NATIVE_PACKAGER_HOSTNAME=<seu IP>`.
>
> O Expo Go exige estar logado com a mesma conta no terminal (`npx expo login`) e no app.
> O app depende do celular (cofre seguro, câmera, biometria, notificações): o alvo web
> não é suportado.

## Permissões necessárias

| Recurso | Quando é solicitado | Comportamento se negado |
|---|---|---|
| Câmera | Ao tocar em "Adicionar foto" nos cadastros ou na foto do "Meu perfil". | O app explica o motivo e o cadastro continua sem foto (a foto é opcional). |
| Biometria | Ao abrir o app com uma sessão já salva. | Cancelar não é erro e o link "Entrar com e-mail e senha" fica sempre visível. Sem biometria cadastrada no aparelho, o paciente entra direto; médico e recepção precisam entrar com e-mail e senha. |
| Localização (GPS) | Ao tocar em "Calcular distância até a clínica" (só em primeiro plano). | O endereço da clínica continua visível. Se a permissão foi negada para sempre, o app oferece abrir os ajustes do aparelho. |
| Bluetooth | Ao procurar aparelhos na tela de sinais vitais (modo real, Android). | O app avisa e o link "Digitar os valores manualmente" continua disponível. |
| Notificações | Quando o paciente agenda uma consulta pela primeira vez. | A consulta é agendada mesmo assim; o app avisa que não haverá lembrete e a lista de consultas mostra o aviso. |
| SMS (pelo celular) | Não pede permissão: o app só abre o app de mensagens com o texto pronto. | Sem chip (tablet, emulador), o botão fica desativado e a tela diz o motivo. |

### Texto do lembrete de consulta (Aula 8)

O lembrete chega uma hora antes, no aparelho do paciente, com o título "Lembrete de
consulta" e o texto "Você tem uma consulta às HH:MM.". A notificação não mostra médico,
especialidade nem nome do paciente: a tela bloqueada é pública, e numa clínica de
psicologia e psiquiatria a especialidade já é dado de saúde (LGPD). Quando a recepção
agenda pelo aparelho da clínica, nenhum lembrete é criado ali; o aparelho do paciente
sincroniza os lembretes quando ele abre o app.

### Avisos da clínica por push (Aula 9)

O lembrete de uma hora antes continua local: o aparelho agenda e dispara
sozinho, mesmo sem internet. O push cobre o que só o servidor sabe, como uma
consulta remarcada ou cancelada pela recepção.

O app registra o token do aparelho em `POST /dispositivos` a cada abertura e a
cada login, com o usuário logado no header. O servidor guarda
`{ usuarioId, token, plataforma }` e atualiza o registro quando o mesmo token
volta, em vez de duplicar.

Para o toque abrir a consulta certa, o servidor precisa enviar:

| Campo | Valor |
|---|---|
| `data.consultaId` | id da consulta |
| `data.tela` | `"DetalheConsulta"` |
| `channelId` | `"lembretes-consulta"` (Android) |

O texto segue a regra do lembrete local: a tela bloqueada é pública, e o aviso
não cita profissional, especialidade, área nem motivo da consulta.

Limites conhecidos:

- Push não funciona no Expo Go nem em emulador, só em development build num
  aparelho físico. No Expo Go, o Perfil do paciente mostra os avisos da clínica
  como indisponíveis e explica o que se perde sem eles.
- Ao sair da conta, o registro do aparelho continua no servidor até outra
  pessoa entrar nele. Apagar no logout depende de uma rota de remoção que a API
  ainda não tem.

#### Como o servidor da clínica deve disparar os avisos

Esta entrega deixa o aparelho registrado e o contrato definido. O envio pelo
servidor fica para depois; quando for feito, deve seguir estas regras:

1. **Conferir antes de enviar.** O aviso só sai se a consulta ainda existe e
   ainda está confirmada. É fácil no servidor e impossível no aparelho: o
   servidor é a fonte da verdade.
2. **Enviar em lote.** O serviço de push do Expo aceita até 100 mensagens por
   requisição. Uma requisição por paciente funciona com 5 pacientes e derruba
   tudo com 5 mil.
3. **Conferir o corpo da resposta, não só o HTTP.** O serviço responde 200
   mesmo quando recusa a mensagem; o que vale é o `status` de cada item.
4. **Ler os recibos.** "Aceita" não é "entregue". Erros de entrega, como o
   aparelho que desinstalou o app, só aparecem no recibo.
5. **Limpar os tokens mortos.** Token que voltar `DeviceNotRegistered` sai da
   coleção `dispositivos`.
6. **Texto genérico.** Mesma regra do lembrete local: nada de profissional,
   especialidade ou motivo na tela bloqueada.

Para testar à mão, sem o servidor: `node servidor/enviar-push.js` envia um aviso
para um token, e `node servidor/consultar-recibo.js` confere o recibo.

### Processamento sem travar a interface (Aula 10)

A tela **Verificar agenda** (recepção: botão "+" → Cadastros → Agenda) busca todas
as consultas e procura horários que se sobrepõem na agenda de cada profissional. A
regra de conflito é a mesma que o servidor aplica ao gravar (`servidor/regras.js`):
mesmo profissional, mesmo dia e intervalos que se cruzam, cada consulta ocupando 30
minutos.

O que pesa é conferir, não buscar. Buscar da API é espera, e esperar não trava a
thread de JavaScript; conferir é cálculo, e cálculo ocupa a thread inteira. Por isso a
conferência roda em fatias: entre uma fatia e outra o app devolve a vez ao event loop,
que repinta a tela e atende toques. O tempo total não diminui; o que muda é que a
interface continua respondendo, e é esse o critério de pronto, não "ficou rápido".

| Arquivo | Papel |
|---|---|
| `front/src/services/processamento.js` | cancelar, ceder a vez (`setTimeout`, não `Promise.resolve`) e fatiar. Não conhece tela nem React. |
| `front/src/services/conflitos.js` | a regra de conflito e as quatro formas de detectar (ver abaixo). |
| `front/src/services/useTarefaPesada.js` | hook com progresso, cancelamento e proteção contra tela desmontada. |
| `front/src/screens/SincronizarAgendaScreen.js` | a tela, com barra de progresso real e botão Cancelar. |
| `servidor/gerar-consultas.js` | gera milhares de consultas para testar, sem mexer no `db_clinica.json`. |

Para testar com volume:

```bash
node servidor/gerar-consultas.js 2500
```

O script grava um banco temporário fora do projeto, imprime o comando para subir o
json-server com ele e diz quantos conflitos a regra do servidor espera (a resposta
certa). Para voltar ao normal, pare esse json-server e suba o de sempre com
`db_clinica.json`. Em desenvolvimento, a tela mostra também um bloco "Medição", que
roda cada modo com o tamanho de fatia escolhido; ele não existe no app publicado.

#### O algoritmo da verificação

- **Todas contra todas** (`detectarConflitosIngenuo`): compara cada consulta com todas
  as outras, n·(n−1)/2 comparações. Com 2.500 consultas são quase 3,1 milhões.
- **Agrupada** (`detectarConflitosAgrupado`): agrupa por profissional e ordena cada
  agenda por data e hora. Com a agenda ordenada, uma consulta só pode conflitar com as
  que vêm logo depois dela: assim que uma não conflita, nenhuma mais adiante conflita, e
  a busca daquela consulta para. No caso comum, cada consulta é comparada só com a
  seguinte.

As duas acham **exatamente os mesmos pares**. O modo "Conferir" do bloco de medição
compara as listas par a par, e o script de volume imprime o total esperado pela regra do
servidor: são três respostas que precisam bater. Melhorar o algoritmo vem antes de
qualquer técnica de concorrência; só depois entra o fatiamento.

#### Medições

Teste em celular Android com Expo Go. O comando `node servidor/gerar-consultas.js 5000`
gerou 5.000 consultas com 349 pares em conflito pela regra do servidor.

| Modo | Comparações | Tempo | Interface durante o cálculo |
|---|---:|---:|---|
| Todas × todas, bloqueando | 12.497.500 | 3.185 ms | Foi possível rolar a tela. |
| Todas × todas, em fatias de 500 | 12.497.500 | 3.568 ms | A barra mostrou porcentagens intermediárias. |
| Agrupada, bloqueando | 5.348 | 47 e 71 ms | Não percebi mudança na tela durante essas rodadas. |
| Agrupada, em fatias (botão principal, padrão de 500 na medição) | 5.348 | 351 e 361 ms | Sem observação específica da interface nessas rodadas. |

O modo **Conferir** confirmou que as duas versões encontraram os mesmos 349 pares.
Agrupar por profissional reduziu as comparações de 12.497.500 para 5.348.
Na versão todas × todas, dividir o cálculo em fatias manteve a contagem e permitiu
acompanhar o progresso, embora a rodada de 3.568 ms tenha demorado mais que a de 3.185 ms.

#### Tamanho da fatia

No mesmo Android, o modo **Todas × todas, em fatias** verificou as mesmas 5.000
consultas com três tamanhos de fatia. Cada rodada encontrou 349 conflitos.

| Consultas por fatia | Tempos medidos | O que se viu |
|---:|---:|---|
| 100 | 4.818 e 4.843 ms | Deu para acompanhar o avanço da barra. |
| 500 | 3.568 e 3.620 ms | A barra mostrou porcentagens intermediárias. |
| 5.000 | 2.898 ms | Não vi porcentagens intermediárias. |

**Escolha: 100 consultas por fatia.** Escolhi 100 porque consegui ver o progresso
enquanto a agenda carregava. Com 5.000, a verificação terminou mais rápido, mas
não vi as etapas. O tamanho padrão é definido por `TAMANHO_DA_FATIA_PADRAO`
em `front/src/services/processamento.js`.

#### E o `react-native-worklets`?

Ele roda código num runtime de JavaScript separado, fora da thread principal, mas a
memória não é compartilhada: os dados precisam ser copiados de um lado para o outro.
Seria justificável aqui se a conferência virasse cálculo pesado de verdade, como
processar imagem de exame ou criptografar a agenda inteira, ou se o volume passasse de
dezenas de milhares de consultas mesmo com o algoritmo agrupado.

Hoje não é o caso: o algoritmo agrupado termina em milissegundos e, quando o trabalho é
lento (todas contra todas), fatiar resolve a interface. O pacote já está no projeto por
causa do Reanimated, mas a verificação não o usa.

#### Preparando a Aula 11

A mesma verificação vai rodar em segundo plano, sem tela. `processamento.js` e
`conflitos.js` não dependem de React nem de tela, então servem como estão. O que muda:

- Não há barra de progresso para mostrar: o progresso vira log, ou nada.
- O cancelamento passa a vir do sistema, que interrompe tarefas em segundo plano; o
  trabalho precisa aguentar parar no meio e recomeçar.
- O resultado precisa ser guardado para a tela abrir mostrando o último valor enquanto
  recalcula (fora do escopo desta entrega).

### Sincronização em segundo plano (Aula 11)

A tela **Verificar agenda** (recepção: botão "+" → Cadastros → Agenda) ganhou o cartão
**Sincronização**. Ele mostra quando a agenda foi conferida pela última vez **com sucesso**,
quantas consultas havia e quantos conflitos foram achados, e guarda esse resultado no
aparelho para a tela abrir já mostrando o último valor. Reaproveita a mesma conferência
agrupada e em fatias da Aula 10 (`conflitos.js`, `processamento.js`).

A sincronização pode ser pedida de três jeitos, e o histórico registra qual foi:

| Origem | Quando acontece | Respeita o intervalo? |
|---|---|---|
| `manual` | A recepção toca em "Atualizar agora". | Não: foi uma pessoa que pediu. |
| `voltou ao app` | O app volta do fundo para o primeiro plano **com a tela Verificar agenda aberta**. | Sim: só se a última que deu certo tem mais de 15 minutos. |
| `background` | O sistema acorda a tarefa periódica, **se a chave "Atualizar em segundo plano" estiver ligada**. | Sim: a tarefa confere de novo antes de buscar. |

| Arquivo | Papel |
|---|---|
| `front/src/services/sincronizacao.js` | `sincronizarAgenda(origem)`: busca, confere, guarda e nunca lança erro. Limite de 25 s, uma de cada vez, só para a recepção. Não conhece tela nem React. |
| `front/src/services/useSincronizacao.js` | Hook: ouve o `AppState`, respeita o intervalo, entrega o último resultado à tela e remove o ouvinte ao sair. |
| `front/src/services/tarefaBackground.js` | `defineTask` no escopo do módulo, registro e cancelamento da tarefa periódica, estado ("disponível? ligada?"). |
| `front/src/screens/SincronizarAgendaScreen.js` | Cartão de status, "Atualizar agora" e a chave da tarefa periódica. |
| `front/src/screens/HistoricoSincronizacaoScreen.js` | As 20 últimas tentativas: quando, quem pediu e como terminaram. |

#### O que a tela promete e o que não promete

O app promete só o que controla: ao voltar ao primeiro plano, não sincroniza mais de uma
vez a cada 15 minutos. O resto é informado, não prometido. **Não existe** o texto
"atualizado a cada 15 minutos": a tarefa em segundo plano é um pedido ao sistema, e ele
decide quando (e se) roda.

- O texto mostra "Atualizado há X min" com a hora real da última que deu certo.
- Se a tentativa mais recente falhou, a tela diz isso e avisa que os números são da última
  vez que deu certo. A falha **não** apaga o último resultado bom.
- Onde a tarefa periódica não existe, a chave fica desativada e explica o motivo.

#### Como a tarefa periódica funciona

- `TaskManager.defineTask` roda no **escopo do módulo** (`tarefaBackground.js`) e esse
  arquivo é importado no topo do `App.js`. Quando o sistema acorda o app em segundo plano,
  nenhum componente é montado: só o JavaScript de nível de módulo roda. Definir a tarefa
  dentro de um componente faria o sistema não encontrá-la.
- `minimumInterval` é em **minutos**. O padrão da biblioteca é 720 (12 horas); o app pede
  15, o menor valor que o Android aceita. É um **mínimo**: o sistema pode demorar mais, e
  só roda com bateria e rede disponíveis. No iOS, intervalos curtos costumam ser ignorados.
- O executor nunca lança erro: devolve `Success` ou `Failed`.
- Duas coisas impedem trabalho repetido: a tarefa confere `precisaSincronizar` antes de
  buscar, e `sincronizarAgenda` só deixa uma sincronização rodar por vez.
- Só guarda números e datas (consultas, conflitos, quando, origem, duração, motivo da
  falha). Nenhum nome e nenhuma consulta fica no aparelho por causa desta funcionalidade.

#### Onde funciona

| Ambiente | Sincronização manual e ao voltar | Tarefa periódica |
|---|---|---|
| Expo Go no Android | Funciona | A documentação do TaskManager diz que não está disponível; o app confere em tempo de execução e, se não estiver, desativa a chave e explica o motivo |
| Expo Go no iOS | Funciona | A documentação do Expo diz que não há execução em segundo plano no Expo Go; no iPhone 13 (iOS 27.2) a chave ficou desativada, com o aviso de que o sistema restringiu tarefas em segundo plano |
| Development build | Funciona | Funciona; no desenvolvimento, o botão "Disparar a tarefa agora (teste)" aciona o sistema na hora |

O app abre normalmente em todos os casos: as bibliotecas da tarefa são carregadas com
`try/catch`, e a ausência delas só desativa a chave.

#### Como testei

| Teste | Onde | Resultado |
|---|---|---|
| "Atualizar agora" grava o resultado e uma linha no histórico | iPhone 13, iOS 27.2, Expo Go | Mostrou "Atualizado agora há pouco" e nenhum conflito; cada toque em "Atualizar agora" gerou uma linha `manual` no histórico. |
| Voltar ao app depois de mais de 15 minutos sincroniza; antes disso, não | iPhone 13, iOS 27.2, Expo Go, na tela Verificar agenda | Com cerca de 30 s no fundo, o histórico só tinha linhas `manual`; depois de mais de 15 min no fundo, entrou uma linha `voltou ao app`. |
| Servidor desligado: a falha é registrada e o último valor bom continua na tela | iPhone 13, iOS 27.2, Expo Go; só o json-server foi parado (a auth-api ficou no ar) | A tela mostrou "A última tentativa falhou (erro 500 no servidor)" e que os números eram da última vez que deu certo, que continuaram visíveis; a verificação da agenda disse "Não conseguimos falar com a clínica". O histórico ganhou uma linha de falha ("erro 500 no servidor"). |
| A chave "Atualizar em segundo plano" | iPhone 13, iOS 27.2, Expo Go | Não foi possível ativar: a chave ficou desativada com o texto "O sistema restringiu tarefas em segundo plano para este app (economia de bateria ou ajustes do aparelho)". A Atualização em Segundo Plano do iPhone estava desativada por causa da pouca energia. |
| Tarefa periódica rodando sozinha (só em development build) | não testado | não testado: sem development build. |

#### Limites conhecidos

- O "voltou ao app" só vale enquanto a tela Verificar agenda está aberta; o hook fica preso
  à tela. Montá-lo no `App.js` seria o próximo passo, com o cuidado de não buscar nada
  para quem não é da recepção (a sincronização já confere isso).
- A tarefa periódica pode demorar ou não rodar: depende de bateria, rede e das regras do
  sistema. Por isso o histórico é a fonte da verdade sobre o que aconteceu.
- Ainda não observado: com o aparelho bloqueado, o sistema pode não liberar o token do
  cofre (`expo-secure-store`) para a tarefa. Se isso ocorrer, a sincronização é pulada.

A decisão de usar o `AppState` como caminho principal e a tarefa periódica como opção está
em [`docs/decisoes/004-atualizar-a-agenda-em-segundo-plano.md`](docs/decisoes/004-atualizar-a-agenda-em-segundo-plano.md).

### Mapa da clínica (Aula 12)

A tela **Como chegar** (paciente: atalho da Home e link no detalhe da consulta) tem agora
um mapa da clínica no topo e, abaixo dele, o painel de texto que já existia. O mapa é um
complemento: **nome, endereço e telefone continuam escritos na tela**, porque um mapa
sozinho não serve a quem usa leitor de tela, está sem rede ou não consegue manipulá-lo.

| Arquivo | Papel |
|---|---|
| `front/src/components/MapaDaClinica.js` | `MapView` com o marcador da clínica e o da pessoa. Pela `ref` expõe `enquadrar()` e `verClinica()`. |
| `front/src/screens/ComoChegarScreen.js` | Layout (mapa em 40% da altura, painel de texto rolável embaixo), distância, permissão negada e botões. |
| `front/src/services/localizacao.js` | Coordenadas da clínica, GPS, distância e os links para o app de mapas. |
| `front/app.config.js` | Lê a chave do Google de variável de ambiente (veja "Chave do Google Maps"). |

- **`initialRegion`, não `region`.** Com `region` o mapa volta ao ponto inicial a cada
  render e a pessoa não consegue arrastar nem dar zoom.
- **`latitudeDelta` e `longitudeDelta` são um zoom invertido:** o tamanho da janela em
  graus. Quanto menor, mais perto. O app usa `0.01` (algumas quadras); `0.05` mostra um
  bairro e `0.002`, uma rua.
- **Marcador.** `title` e `description` formam o balão ao tocar; `pinColor` usa a lavanda
  do tema. As coordenadas do marcador são memorizadas (`useMemo`): com um objeto novo a
  cada render, uma lista de 200 marcadores seria redesenhada à toa.
- **Posição da pessoa.** Vem do mesmo `obterPosicaoAtual()` da distância, só depois de a
  pessoa tocar em "Calcular distância". É desenhada na tela e **nunca guardada**: posição é
  dado sensível. `fitToCoordinates` ajusta o zoom para caberem os dois pontos e
  `animateToRegion` leva de volta à clínica ("Ver a clínica").
- **Sem GPS o mapa continua útil:** a permissão negada não esconde o mapa nem o endereço.
- **"Abrir no app de mapas"** entrega o destino ao app do aparelho (`geo:` no Android,
  `maps:` no iOS) com `Linking.openURL`. Sem app de mapas, cai para o navegador. **O app não
  desenha rotas**: decisão registrada em
  [`docs/decisoes/005-rotas-no-app-de-mapas-do-aparelho.md`](docs/decisoes/005-rotas-no-app-de-mapas-do-aparelho.md).
- O tempo "cerca de X min" continua sendo uma estimativa em linha reta, com o aviso na tela.

#### Como testei

| Teste | Onde | Resultado |
|---|---|---|
| O mapa abre na clínica; tocar no marcador mostra o balão com nome e endereço | iPhone 13, iOS 27.2, Expo Go | Funcionou como esperado. |
| Permissão de localização negada: mapa e endereço continuam na tela | iPhone 13, iOS 27.2, Expo Go | Funcionou como esperado. |
| "Calcular distância" mostra o marcador da pessoa e enquadra os dois pontos; "Ver a clínica" volta | iPhone 13, iOS 27.2, Expo Go | Funcionou como esperado. |
| "Abrir no app de mapas" abre o app do aparelho já na clínica | iPhone 13, iOS 27.2, Expo Go | Funcionou como esperado. |
| Sem Wi-Fi e sem dados: endereço, telefone e botões continuam na tela | iPhone 13, iOS 27.2, Expo Go | Funcionou como esperado. |

#### Acessibilidade do mapa

A aula trata isto como requisito, não como enfeite. O que o código faz:

- O mapa é um único elemento para o leitor de tela, com `accessibilityLabel` que diz o que
  ele mostra e manda para o endereço escrito logo abaixo.
- Todo botão tem `accessibilityRole="button"` e rótulo que diz o que faz ("Ver a clínica no
  mapa", "Abrir a clínica no aplicativo de mapas do aparelho"); o botão de voltar ganhou rótulo.
- O título da tela é `header`; "Localizando você..." e o resultado da distância são
  *live regions*, para o leitor anunciar quando aparecem.
- Endereço e telefone são `selectable`: dá para copiar e colar em outro app.
- A informação do mapa existe também como texto, e a tela funciona sem rede e sem permissão
  de localização.

**Teste com leitor de tela** (TalkBack no Android ou VoiceOver no iPhone):

| Item | Resultado |
|---|---|
| Leitor e aparelho usados | VoiceOver, no iPhone 13 (iOS 27.2) |
| O que o leitor anunciou ao chegar no mapa | Leu o mapa. |
| O que foi possível fazer só com o leitor (voltar, localizar, abrir o app de mapas) | Foi possível fazer tudo usando só o leitor. |
| O que estava errado ou confuso no teste | Nada. |
| O que foi corrigido por causa do teste | Nada. |

#### Chave do Google Maps

- **Expo Go não precisa de chave:** ele traz a dele. Por isso o mapa aparece em
  desenvolvimento sem nenhuma configuração.
- **Um build próprio para Android precisa de chave.** Sem ela, o mapa aparece como um
  retângulo cinza, sem erro na tela. Isso vale quando o app for gerado (Aula 15).
- **Onde a chave mora:** em `front/.env.local`, na linha `GOOGLE_MAPS_API_KEY=...`. Esse
  arquivo não vai para o Git (o `.gitignore` cobre `.env*.local`). O modelo, sem valor, está
  em `front/.env.example`. A chave **não** fica no `app.json` nem em nenhum arquivo versionado.
- **Como ela chega ao app:** `front/app.config.js` lê `GOOGLE_MAPS_API_KEY` e, só se ela
  existir, adiciona o plugin `react-native-maps` com `androidGoogleMapsApiKey`. A variável não
  usa o prefixo `EXPO_PUBLIC_` de propósito, para a chave não ser copiada para o pacote
  JavaScript.

Passo a passo para criar a chave (Google Cloud Console, `console.cloud.google.com`). Os passos 3 e 6
ainda **não foram feitos** nesta chave; veja a tabela abaixo:

1. Criar um projeto (por exemplo, `clyra`).
2. Ativar o faturamento do projeto. O Google exige um meio de pagamento mesmo para uso
   gratuito; no momento da criação, o uso do SDK de mapas para Android e iOS não era cobrado
   segundo a tabela de preços do Google (a tabela muda, confira a vigente).
3. Criar um alerta de orçamento (Faturamento → Orçamentos e alertas), para saber se algo
   passar a ser cobrado.
4. APIs e serviços → Biblioteca → ativar **Maps SDK for Android**.
5. APIs e serviços → Credenciais → Criar credenciais → Chave de API.
6. Em "Restrições de API", restringir a chave a **Maps SDK for Android**.
7. Copiar a chave para `front/.env.local` (e só lá).

| Item | Situação |
|---|---|
| Projeto, API ativada e chave criadas | Sim. A chave foi trocada depois de aparecer por engano numa conversa. |
| Restrição por API (Maps SDK for Android) | Não: a chave ainda não está restrita ao Maps SDK for Android. |
| Alerta de orçamento criado | Não: o alerta de orçamento não foi criado. |
| Chave testada em um build Android | Não testada: não há build Android. |

**Pendência registrada (vai para a documentação da Aula 15):** a restrição por **aplicativo
Android** (nome do pacote + impressão digital SHA-1) só pode ser concluída quando existir um
build com a keystore definitiva. Hoje o `app.json` não define `android.package`. Enquanto isso,
a chave está **sem nenhuma restrição** (nem por API, nem por aplicativo) e sem alerta de
orçamento. Isso precisa ser feito no console antes de qualquer build que a use.

**Se a chave vazar** (apareceu num commit, num print ou numa conversa): no console, crie uma
nova chave, apague a antiga e troque o valor em `front/.env.local`. Apagar o commit não basta,
porque o histórico do Git continua com a chave.

### SMS ao paciente (Aula 13)

A recepção avisa o paciente por SMS em três momentos: **lembrete** (no detalhe de uma
consulta futura), **confirmação ou remarcação** (logo depois de agendar ou remarcar) e
**cancelamento** (logo depois de cancelar). A tela **Enviar SMS** oferece dois caminhos,
lado a lado, e diz em cada um quem envia e quem paga.

| | Do meu celular (`expo-sms`) | Pela clínica (gateway) |
|---|---|---|
| Quem envia | Quem está com o celular na mão, tocando em "enviar" | O servidor da clínica |
| De qual número | Do celular de quem atende | Do número da clínica |
| Quem paga | Ninguém (é o plano do celular) | A clínica, por mensagem |
| Chega com o app do paciente fechado? | Sim, é SMS comum | Sim, mesmo sem app nenhum |
| O app fica sabendo se saiu? | **Não.** No Android o retorno é quase sempre `unknown` | Fica sabendo que entrou na fila; a entrega é conferida depois |

Por isso a tela nunca diz "enviado". Pelo celular, ela diz "confira no seu app de
mensagens". Pela clínica, ela diz que o SMS está **na fila** (a API responde `202` com
status `enfileirada`) e oferece "Conferir entrega", que pergunta à API como está a mensagem:
`enfileirada`, `enviada`, `entregue` ou `falhou`. É a mesma lição dos recibos do push (Aula 9):
aceito não é entregue.

#### Como o envio pela clínica funciona

```
app ──POST /pacientes/:id/sms { tipo, texto }──► API da clínica (3001) ──► gateway (3002) ──► operadora
```

- **O app nunca fala com o gateway.** Quem tem a chave do gateway tem a conta, e app
  instalado pode ser aberto e inspecionado. A chave fica só no computador da API, e o
  gateway escuta só em `127.0.0.1`.
- **O número sai do cadastro, não do pedido.** O app manda só o tipo e o texto; a API lê o
  telefone do paciente e o normaliza para o formato internacional (`(31) 91111-1111` vira
  `+5531911111111`). Ninguém usa a conta da clínica para mandar SMS a um número qualquer.
- **A rota é por paciente, não por consulta.** O cancelamento apaga a consulta no servidor:
  depois de cancelar, uma rota `/consultas/:id/sms` não acharia mais nada. A tela já tem a
  data e a hora em memória e manda o texto pronto.
- **A API confere antes de gastar.** Recusa com `400`, sem chamar o gateway: tipo de aviso
  inválido, texto vazio, texto com dado de saúde, texto que vira mais de 2 mensagens e
  telefone que não é celular. Gateway fora do ar responde `503` com uma frase para a
  recepção, e recusa do Twilio chega ao app com o motivo em português.
- **Só a recepção envia** (`403` para médico e paciente), e o registro de acessos guarda quem
  pediu, para qual paciente, o tipo e o resultado. Nunca o número nem o texto.

#### O que vai no texto

- Modelos prontos para os quatro avisos, todos começando com "Clyra:" e cabendo em **uma**
  mensagem. A recepção pode editar.
- **Sem acento:** com acento, a codificação muda (GSM 7-bit para UCS-2) e cada mensagem cabe
  70 caracteres, não 160. A tela avisa quando isso acontece.
- **Contador de caracteres e mensagens** embaixo do texto, em destaque quando passa de uma
  (160 caracteres = 1 mensagem; 161 = 2). Antes de enviar pela clínica, uma folha de
  confirmação diz quantas mensagens serão cobradas.
- **Nenhum dado de saúde.** O SMS não é criptografado, passa pela operadora e aparece na tela
  bloqueada. Numa clínica de psicologia e psiquiatria, até a especialidade é dado de saúde.
  A tela mostra esse aviso a quem digita, aponta termos como "psicologia", "remédio" ou
  "exame" e bloqueia o envio; a API recusa a mesma lista.

#### Três canais, uma regra

| Situação | Lembrete local (Aula 8) | Push (Aula 9) | SMS (Aula 13) |
|---|---|---|---|
| Lembrete de uma hora antes | Sim | Não | Não |
| Consulta cancelada pela clínica | O aparelho do paciente cancela quando ele abre o app | Contrato pronto; o envio pelo servidor ainda não existe | **Sim**, a recepção envia na hora |
| Consulta remarcada pela recepção | O aparelho do paciente reagenda quando ele abre o app | Idem | Opcional |
| Agendamento feito pela recepção | Não (o aparelho é da clínica) | Não | Opcional |
| Paciente sem o app | Não chega | Não chega | **Sim**, é o único que chega |

SMS é para quem não tem o app ou para o que não pode falhar. Mandar os três canais para a
mesma consulta é desperdício de dinheiro e de paciência.

#### Como testei

| Teste | Onde | Resultado |
|---|---|---|
| Confirmação depois de agendar como recepção (S1) | iPhone, Expo Go | O botão "Avisar o paciente por SMS" abriu a confirmação com o texto padrão e o contador. |
| "Do meu celular" abre o app de mensagens com número e texto prontos (S2) | iPhone, Expo Go | A composição do SMS abriu com o destinatário e o texto preenchidos. |
| O que a tela mostrou ao voltar do app de mensagens, com e sem enviar (S2) | iPhone, Expo Go | Ao voltar sem enviar, o app mostrou o aviso de retorno sem envio. Após enviar, orientou a conferir no app de mensagens. |
| "Pela clínica" com o gateway simulado, folha de custo, fila e "Conferir entrega" (S3) | iPhone, Expo Go, gateway simulado e terminal | A folha mostrou o custo e permitiu voltar. Depois de confirmar, apareceu `enfileirada` e a conferência mudou o status para `entregue`. A API retornou `202` no envio e `200` na conferência. |
| Texto com mais de 160 caracteres e texto com acento (S4) | iPhone, Expo Go, e terminal | A tela atualizou o contador e mostrou o aviso de 70 caracteres para o texto com acento. O botão "Voltar ao texto padrão" restaurou o modelo. A API recusou texto GSM de 307 caracteres com `400`. |
| Texto com termo de saúde (S5) | iPhone, Expo Go, e terminal | A palavra "psicologia" acionou o aviso e bloqueou os dois caminhos de envio. A API retornou `400` para texto com termo de saúde. |
| Gateway desligado (S6) | iPhone, Expo Go, gateway desligado | A folha de confirmação avisou que o serviço de SMS estava fora do ar. |
| Lembrete a partir do detalhe da consulta (S7) | iPhone, Expo Go | O botão "Lembrar o paciente por SMS" abriu a tela de lembrete com o modelo preenchido. |
| Cancelar como recepção e avisar por SMS (S8) | iPhone, Expo Go e gateway simulado | O texto informou que a consulta foi cancelada. Após confirmar pela clínica, a tela mostrou "Na fila do serviço de SMS", e o gateway registrou o SMS de cancelamento. |
| `node servidor/testes-permissoes.js` (com o gateway no ar) | Windows, json-server 1.0.0-beta.15 e gateway simulado | 92 de 92 casos OK, incluindo os 12 casos de SMS. |

#### Limites conhecidos

- O gateway guarda o histórico em memória: reiniciá-lo apaga os status, e "Conferir entrega"
  passa a responder que a mensagem não foi encontrada.
- Não há SMS automático na véspera (exigiria um agendador no servidor) nem resposta do
  paciente ("SIM para confirmar" exigiria receber SMS). Os modelos não pedem resposta.
- Pelo celular, o SMS sai do número de quem atende: se o paciente responder, a resposta
  chega nesse celular.
- **Telefone fixo:** o cadastro aceita fixo (DDD e 8 dígitos), mas o SMS só aceita celular. Para
  um paciente com fixo, o envio é recusado com `400`, sem aviso no cadastro. É o bug #2 do
  [relatório de bugs](docs/qualidade/relatorio-de-bugs-aula-14.md), ainda aberto.

A decisão dos dois caminhos está em
[`docs/decisoes/006-sms-dois-caminhos.md`](docs/decisoes/006-sms-dois-caminhos.md).

#### Envio real pelo Twilio

O gateway simulado (`npm run gateway`) não envia nada: imprime no terminal e responde como um
gateway de verdade. Para o SMS chegar a um celular, o mesmo contrato roda sobre o Twilio
(`servidor/gateway-sms-twilio.js`): mesma porta, mesmas rotas, mesmo `202`. A API e o app não
mudam uma linha; muda só o comando.

1. Criar a conta de teste (trial) em `twilio.com/try-twilio`, confirmar o e-mail e verificar
   o próprio celular (Brasil, +55).
2. No Console do Twilio, copiar o **Account SID**, o **Auth Token** e o número de envio do
   trial.
3. Copiar `servidor/.env.exemplo` para `servidor/.env` e preencher os três valores. Na conta
   de teste, descomentar `TWILIO_MODELO_TRIAL`.
4. Parar o gateway simulado e rodar, na pasta `front`, `npm run gateway:twilio` (o
   `--env-file` exige Node 20.6 ou mais novo).
5. No app, enviar pela clínica para um paciente cujo telefone no cadastro seja um celular
   **verificado** no Twilio.

Regras da conta de teste (conferidas na documentação do Twilio em novembro de 2026; elas mudam):

- é grátis e não pede cartão, mas expira (30 dias) e tem um número limitado de mensagens;
- só envia para números verificados na conta. A recusa para um número não verificado é
  esperada no trial. O código depende da regra aplicada pelo Twilio. Neste teste, o código
  `572002` indicou que o remetente de teste não estava associado ao destinatário para SMS;
- **não aceita texto livre**, só os modelos prontos do Twilio. Com `TWILIO_MODELO_TRIAL`
  preenchido, todo SMS sai com o modelo `sms_appointment_reminders`: o que chega ao celular é
  o texto do Twilio, não o da tela. Com a conta paga, apaga-se essa linha e o texto da tela
  sai como foi escrito.

`servidor/.env` está no `.gitignore`. Quem tem o Auth Token tem a conta: se ele aparecer num
commit, num print ou numa conversa, gere outro no Console e troque no `.env`. Apagar o commit
não basta.

| Item | Situação |
|---|---|
| Inicialização do gateway Twilio | Confirmada no Windows com o modelo `sms_appointment_reminders` ativo. |
| Conta de teste criada e celular verificado | O Twilio aceitou o envio ao celular verificado na conta de teste. |
| SMS real recebido no celular verificado | Em 26/11/2026, o SMS do terminal chegou rápido e o da tela do app também chegou, com texto diferente do exibido antes do envio. |
| Recusa de número não verificado (código 21608) | No teste com a Fernanda Lima, a API retornou HTTP `502`, o Twilio recusou a tentativa com o código `572002` sem enviar SMS e o app mostrou a mensagem em inglês no iPhone porque esse código ainda não está na lista de traduções. |
| Validade da conta de teste | Expira em 24/12/2026 (o trial vale 30 dias a partir do cadastro). |

### Validação e padronização de dados

Cada tela tinha a própria máscara e a própria conferência, e a API gravava quase tudo o que
recebia. Agora existe **um módulo só de regras**, `formatos.js`, com a mesma cópia no app
(`front/src/services/formatos.js`) e na API (`servidor/formatos.js`). O teste
`servidor/regras.teste.js` falha se as duas cópias divergirem: ao mudar uma regra, mude a do app
e copie para o servidor.

| Ideia | O que faz |
|---|---|
| Máscara | Formata enquanto a pessoa digita (CPF, data, telefone, CEP, hora) e nunca recusa. |
| Normalização | Padroniza o valor antes de gravar. |
| Validação | Devolve a mensagem de erro, ou nada quando está certo. |

- **A API é a fonte da verdade.** O app confere antes só para poupar a viagem e mostrar o erro
  junto do campo; quem chama a API sem passar pelo app encontra a mesma barreira.
- **CPF:** 11 números ou a máscara exata, com os dígitos verificadores. A API recusa CPF repetido.
- **Telefone:** celular ou fixo com DDD existente. Contato e endereço são opcionais no paciente,
  mas, quando preenchidos, precisam estar certos.
- **Horários:** comparados em minutos e gravados como `HH:MM`. Faixas do mesmo profissional no
  mesmo dia não podem se cruzar.
- **Senha:** de 8 a 128 caracteres, fora de uma lista curta de senhas comuns, sem regra de
  maiúscula ou símbolo. Segue parte da orientação do NIST (SP 800-63B), **não toda**: para senha
  usada como único fator o NIST pede pelo menos 15 caracteres, e a lista do projeto é pequena.
- **Menores de 18 anos** não criam conta pelo app e são orientados a procurar a recepção. A
  recepção continua cadastrando menores, sem pedir dados do responsável (pendência registrada).
- **Registro profissional:** a área da especialidade define o conselho (CRP ou CRM). O campo
  continua se chamando `crm`.

Como rodar os testes dessas regras, veja "Testes". O registro completo, com o que ficou de fora e
o que não foi confirmado em fonte oficial, está em
[`docs/decisoes/007-validacao-e-padronizacao-de-dados.md`](docs/decisoes/007-validacao-e-padronizacao-de-dados.md).

## Fluxo de trabalho da equipe

Combinado da squad, definido na Aula 1 e formalizado na Aula 2.

### Branches

A `main` é a linha estável e entregável. Toda mudança entra por Pull Request. Cada
integrante trabalha numa branch por funcionalidade.

| Branch inicial | Responsável | Escopo |
|---|---|---|
| `main` | — | linha estável, protegida |
| `feature/medicos` | Leonardo | módulo de médicos — listagem e CRUD |
| `feature/pacientes` | Felipe | módulo de pacientes — listagem e CRUD |
| `feature/horarios` | Jean | módulo de horários — listagem e CRUD |
| `feature/especialidades` | Gabriel | módulo de especialidades — listagem |

Nomes em minúsculas, sem acento e sem espaço, palavras separadas por hífen, com
prefixo indicando o tipo: `feature/`, `feat/`, `fix/`, `docs/`, `refactor/`, `chore/`.

### Commits

Padrão `tipo: descrição curta no imperativo`, sem acento.

Tipos usados: `feat` (nova funcionalidade), `fix` (correção), `docs` (documentação),
`refactor` (melhoria interna), `test` (testes), `chore` (tarefas de apoio).

Um commit corresponde a uma ideia. Se a mensagem precisa de "e", provavelmente são
dois commits.

```
feat: consome GET /medicos na tela de listagem
fix: corrige id do medico na requisicao de exclusao
docs: descreve fluxo de trabalho da squad no README
```

### Pull Requests

1. Atualizar a main: `git switch main && git pull`
2. Criar a branch: `git switch -c feat/<funcionalidade>`
3. Commits pequenos e descritivos
4. Publicar: `git push -u origin feat/<funcionalidade>`
5. Abrir o PR no GitHub, comparando com a `main`, descrevendo o que muda, por quê e como testar
6. Ao menos **uma aprovação** de outro integrante antes do merge, que é feito com
   "Create a merge commit"

Na revisão, o comentário é sobre o código, nunca sobre a pessoa. Quem revisa
confere: o código faz o que o PR diz que faz; os nomes são claros; os commits são
descritivos; não sobrou código comentado ou lixo. O que não ficou claro vira
pergunta no PR.

### Integração

A squad integra com **merge** via Pull Request, nunca com rebase de branch já
publicada. Rebase fica restrito a uso local, antes da branch ser publicada.

Trabalho já integrado à `main` que a squad decida descartar é removido por
`git revert` dentro de um PR, com a justificativa escrita. O histórico registra a
decisão em vez de apagá-la.

### Quem implementou cada parte

| Aula | Entrega | Quem implementou |
|---|---|---|
| 9 | Notificações push | Felipe Augusto da Silva |
| 10 | Processamento sem travar a interface (`processamento.js`, `conflitos.js`, tela Verificar agenda) | Gabriel Vinicius Martins |
| 11 | Sincronização em segundo plano (`sincronizacao.js`, `useSincronizacao.js`, `tarefaBackground.js`, histórico) | Jean Vinicius Rodrigues de Oliveira |
| 12 | Mapa da clínica (`MapaDaClinica.js`, tela Como chegar, `app.config.js`) | Jean Vinicius Rodrigues de Oliveira |
| 13 | SMS ao paciente (`sms.js` no app e no servidor, tela Enviar SMS, gateways simulado e Twilio) e matriz de consolidação | Felipe Augusto da Silva |
| 14 | Testes e qualidade (suíte Jest, correção do tempo limite da API, plano de testes e relatório de bugs) | Gabriel Vinicius Martins |

A divisão completa, com as evidências do Git, está em [docs/matriz-de-contribuicoes.md](docs/matriz-de-contribuicoes.md).

## Decisões técnicas

Registro das escolhas da squad e do motivo de cada uma. As decisões maiores ficam em
[`docs/decisoes/`](docs/decisoes/).

**App próprio em vez do `app_clinica` base (Aula 1).** A squad optou por construir a
aplicação com identidade visual própria em vez de partir do app base distribuído, que
fica em `front/app_base/` só como referência. Consequência: onde os roteiros pedem para
editar uma tela existente do app base, aqui a tela é criada.

**`fetch` nativo em vez de axios (Aula 3).** `fetch` já vem no React Native, sem
dependência adicional, e mantém visível o ciclo da requisição HTTP. O custo é ter de
checar `resposta.ok` explicitamente, porque `fetch` só rejeita a Promise em falha de
rede — 404 e 500 chegam como respostas normais. Essa checagem fica em um lugar só, o
`src/services/api.js`.

**Estados separados para carregando, erro e dados (Aula 3).** São dimensões
independentes, não etapas de uma fila: é possível ter dados na tela e um erro de
recarga ao mesmo tempo.

**Recarga da lista a partir do servidor após cada escrita (Aula 3).** O servidor é a
fonte da verdade: o `id` vem dele, pode haver normalização, e outro usuário pode ter
alterado os dados no intervalo.

**Refação da interface (28/08).** Por decisão da squad, a UI construída nas Aulas 1 e 2
foi refeita sobre um design próprio, mantendo a paleta da Clyra.

### Autenticação, perfis e HTTP/HTTPS (Aula 4)

O app fala só com a API da clínica (`servidor/auth-api.js`, porta `3001`). Ela confere o
token em toda requisição, aplica as regras de cada perfil e só então lê ou grava os dados
no `json-server` (porta `3000`). As senhas são guardadas como hash (scrypt) e a mensagem
de login não revela se o e-mail existe.

O token é enviado no cabeçalho `Authorization: Bearer <token>` e guardado no
`expo-secure-store` (cofre do sistema), nunca no AsyncStorage. Toda conversa com o cofre
passa por `src/services/sessao.js`.

Os mocks rodam em **HTTP** porque o tráfego fica na rede de desenvolvimento. Na clínica
real, a comunicação deve ocorrer por **HTTPS**: as URLs passam a usar `https://`, com
certificado válido, domínio e renovação do certificado no servidor.

**Tempo limite nas requisições (Aula 14).** Servidor parado ou rede lenta deixava o app
esperando para sempre: o `fetch` não tem prazo próprio. Toda chamada da clínica, inclusive o
login, passa por `buscarComLimite` em `src/services/api.js`, que cancela a requisição após 10
segundos e lança `TempoEsgotado`. As telas tratam isso como falha de conexão, com mensagem e
botão de tentar de novo, em vez de carregar sem fim. Foi o bug #1 do
[relatório de bugs](docs/qualidade/relatorio-de-bugs-aula-14.md) e tem teste de regressão.

**Serviços de terceiros em arquivo separado (Aula 5).** `src/services/httpExterno.js`
concentra as chamadas a serviços que não são nossos (ViaCEP), com timeout e
`User-Agent`. Ele é separado do `api.js` para o token da clínica nunca ser enviado a um
terceiro.

**Biometria destrava, não autentica (Aula 6).** A digital nunca sai do aparelho: a
biometria só libera o token já guardado no cofre. Em aparelho sem biometria cadastrada,
médico e recepção entram com e-mail e senha.

**Periféricos atrás de services (Aulas 6 a 8).** Nenhuma tela importa as bibliotecas de
GPS, Bluetooth ou notificações: elas ficam em `localizacao.js`, `bluetooth.js` e
`lembretes.js`. Isso permitiu, por exemplo, o modo simulado do Bluetooth no Expo Go
(`MODO_SIMULADO` em `bluetooth.js`).

## Testes

São quatro conjuntos, cada um com a sua finalidade. O plano, o que ficou de fora e os bugs que a
suíte encontrou estão em [`docs/qualidade/`](docs/qualidade/).

| Conjunto | O que cobre | Precisa de servidor? | Como rodar |
|---|---|---|---|
| Suíte do app (Jest) | Fluxos críticos das telas, a jornada completa do app (`App.test.js`), regras de negócio e o que o app faz quando câmera, GPS, Bluetooth, biometria e lembretes falham. 75 testes em 16 arquivos | Não: usa uma API falsa em memória | `cd front && npm test` |
| Regras do servidor | Regras puras de `servidor/regras.js` e a igualdade entre as duas cópias de `formatos.js`. 5 testes | Não | `node --test servidor/regras.teste.js` |
| Formatos do app | Máscaras e validações de `formatos.js`. 37 testes | Não | `cd front && node --test src/services/formatos.teste.js` |
| Permissões e validações da API | Login, perfis, dados de cada um, agendamento, autocadastro e SMS (92 casos); validações de cadastro (29 casos) | Sim | veja abaixo |

### Suíte do app

```bash
cd front
npm test                 # todos os testes, uma vez
npm run test:watch       # roda de novo a cada arquivo salvo
npm run test:coverage    # relatório em front/coverage/ (não é commitado)
npx jest --randomize     # ordem aleatória: nenhum teste depende de outro
```

Regras da suíte: o nome do teste diz o comportamento; nenhum teste espera tempo fixo; os testes
procuram elementos por `testID`, nunca por texto; o caminho de erro vem antes do caminho feliz; e
cada bug corrigido ganha um teste de regressão. Câmera, GPS, Bluetooth, biometria e lembretes são
trocados por falsos, então a suíte **não prova** que o hardware funciona: isso continua dependendo
do teste manual no aparelho. O mapa (`react-native-maps`) é módulo nativo e vira um componente
vazio no Jest.

### Permissões e validações da API

Com o json-server e a API no ar, e o gateway de SMS também (sem ele, o caso de envio confere o
`503` e são 89 casos):

```bash
node servidor/testes-permissoes.js
```

O teste grava dados no `db_clinica.json`: depois, pare os servidores e rode
`git restore db_clinica.json`.

`servidor/testes-validacoes.js` também cria dados (pacientes, profissionais e horários). Rode-o
**só contra uma cópia do banco**, nunca contra o `db_clinica.json`; o cabeçalho do arquivo traz o
passo a passo.

## Build de produção e publicação

<!-- Preencher nas Aulas 15 (build) e 16 (lojas) -->

[a preencher: passos de geração do build com EAS Build e submissão às lojas]

Situação hoje: **nenhum build foi gerado.** O que o repositório ainda não tem e precisa existir
antes do primeiro build:

| Pendência | Situação |
|---|---|
| `front/eas.json` com os perfis de build | Não existe. |
| Identificador do app (`android.package`, e `ios.bundleIdentifier` se houver build para iPhone) | Não definido no `app.json`. |
| Projeto no EAS (conta e `projectId`) | Não existe. |
| Chave do Google Maps no build | O `.env.local` não vai para o build na nuvem: a chave precisa ser cadastrada como segredo no EAS. Restrições da chave: veja "Chave do Google Maps". |
| Endereço da API | Os mocks rodam em HTTP e no IP da rede de desenvolvimento; um app instalado fora dessa rede não alcança a API. |
| Push e tarefa em segundo plano | Só funcionam em development build, num aparelho físico. |
| Build para iPhone | Exige conta paga de desenvolvedor da Apple. |

## Licença

Projeto acadêmico, sem licença de distribuição definida.
