# Relatório de bugs — Aula 14

Defeitos encontrados ao montar o plano e escrever os testes. Só entra aqui o que foi observado.
Cada ficha diz como foi descoberto e se virou teste.

## Severidade

| Severidade | Significa | Exemplo na clínica |
|---|---|---|
| Impeditiva | Impede de usar o app; não há contorno | Não é possível fazer login. |
| Alta | Quebra um fluxo crítico, mas há contorno | Agendar falha pelo botão, mas funciona pela busca. |
| Média | Atrapalha, sem impedir | A lista não recarrega sozinha após excluir. |
| Baixa | Cosmético ou raro | Texto desalinhado na tela de confirmação. |

## Resumo

| # | Título curto | Severidade | Responsável | Situação |
|---|---|---|---|---|
| 1 | Requisição sem limite de tempo: API lenta deixa a tela em "carregando" para sempre | Alta | Gabriel | Corrigido, com teste |
| 2 | Telefone fixo vale no cadastro, mas o SMS recusa o número | Baixa | Felipe | Aberto, decisão da squad |
| 3 | Login por biometria chama a biblioteca direto, sem service | Baixa | Gabriel | Aberto, dívida técnica |

## Ficha do bug #1

| Campo | Valor |
|---|---|
| Título | Requisição sem limite de tempo |
| Severidade | Alta |
| Onde aparece | Qualquer tela que chama a API: login, lista de profissionais, agendamento, cancelamento |
| Passos para reproduzir | 1. Subir a API e deixá-la sem responder (processo parado ou rede lenta). 2. Abrir o app e tocar em Entrar, ou abrir a lista de profissionais. 3. Esperar. |
| O que eu esperava | Em até 10 segundos, uma mensagem de erro e o botão de tentar de novo. |
| O que aconteceu | O `fetch` não tinha limite: o botão ficava em "carregando" sem fim e não havia como tentar de novo, a não ser fechar o app. |
| Aparelho e sistema | Reproduzido no Jest, com `fetch` que nunca responde. |
| Ambiente | Teste automatizado |
| A API estava no ar? | Não respondia. |
| Acontece sempre? | Sempre que a API demora mais do que a rede aguenta. |
| Descoberto por | Teste automatizado, ao preencher a linha "API lenta" do plano. |
| Melhoria proposta | Cancelar a requisição aos 10 segundos (`AbortController`) e lançar `TempoEsgotado`. As telas já tratam erro genérico como "confira a internet". |
| Correção | `buscarComLimite` em `front/src/services/api.js`, usado por `requisicao` e pelo login. |
| Teste de regressão | `front/src/services/api.tempo.test.js` (falha sem a correção, passa com ela). |

## Ficha do bug #2

| Campo | Valor |
|---|---|
| Título | Telefone fixo vale no cadastro, mas o SMS recusa o número |
| Severidade | Baixa |
| Onde aparece | Cadastro de paciente e envio de SMS pela recepção |
| Passos para reproduzir | 1. Cadastrar um paciente com telefone fixo (DDD e 8 dígitos). 2. Abrir Enviar SMS para esse paciente. |
| O que eu esperava | Ou o SMS aceita, ou o cadastro avisa que o número não recebe SMS. |
| O que aconteceu | `validarTelefone` aceita o fixo; `normalizarNumero` do SMS só aceita celular e recusa. |
| Aparelho e sistema | Observado na regra de `formatos.js` e no teste unitário `sms.test.js`. |
| Ambiente | Teste automatizado |
| A API estava no ar? | Não se aplica. |
| Acontece sempre? | Sempre para telefone fixo. |
| Descoberto por | Teste automatizado |
| Melhoria proposta | Decisão da squad: manter as duas regras e avisar na tela de SMS que o número é fixo, ou pedir celular no cadastro. Não foi corrigido para não mudar regra de negócio sem decisão. |
| Teste de regressão | Pendente: o comportamento atual está documentado nos testes de `sms.test.js`. |

## Ficha do bug #3

| Campo | Valor |
|---|---|
| Título | Login por biometria chama a biblioteca direto |
| Severidade | Baixa |
| Onde aparece | `LoginBiometricoScreen` |
| Passos para reproduzir | 1. Ler `front/src/screens/LoginBiometricoScreen.js`. 2. Ver que ela importa `expo-local-authentication` sem passar por um service, ao contrário da câmera, do GPS, do Bluetooth e dos lembretes. |
| O que eu esperava | Um service, que o teste troca por um falso. |
| O que aconteceu | O teste precisa trocar a biblioteca inteira. Funciona, mas é mais frágil. |
| Aparelho e sistema | Não se aplica. |
| Ambiente | Leitura de código e teste automatizado |
| A API estava no ar? | Não se aplica. |
| Acontece sempre? | Não é falha de uso, é estrutura. |
| Descoberto por | Teste automatizado |
| Melhoria proposta | Criar `services/biometria.js` como foi feito com a câmera e mover a tela para ele. Fica para a Aula 15. |
| Teste de regressão | Não se aplica. |

## Bugs que viraram teste

| Bug # | Arquivo do teste | O que o teste verifica |
|---|---|---|
| 1 | `front/src/services/api.tempo.test.js` | A requisição é cancelada aos 10 s, não antes, e uma resposta dentro do prazo passa normalmente. |
