# Plano de testes — Aula 14

Plano consolidado com os testes implementados, a partir da lista de problemas do fluxo completo da Aula 13
(`docs/consolidacao/fluxo-completo-aula-13.md`). A suíte é pequena de propósito: cobre o que, se
quebrar, deixa o app inútil, e o que os periféricos fazem quando falham.

| Campo | Valor |
|---|---|
| Squad | CLYRA |
| Data | 30/11/2026 |
| Responsável pelo plano | Gabriel |

## 1. Fluxos críticos

| Fluxo | Por que é crítico | Degrau |
|---|---|---|
| Login | Sem entrar, nada mais funciona. Erro de credencial e API fora do ar precisam dar resposta clara. | Integração (`LoginScreen.test.js`) |
| Agendamento | É a razão do app. Não pode confirmar sem horário nem confirmar um horário que o servidor recusou. | Integração (`AgendarConsultaScreen.test.js`) |
| Cancelamento | Cancelar sem apagar o lembrete faz o paciente ir à clínica à toa. | Integração (`DetalheConsultaScreen.test.js`) |
| Lista de profissionais | Primeira tela do agendamento da recepção; com a API fora do ar não pode ficar presa em "carregando". | Integração (`MedicosScreen.test.js`) |
| Cadastro de paciente | Tem o único uso da câmera; precisa funcionar sem foto. | Integração (`CadastroPacienteScreen.test.js`) |
| Jornada do paciente | Junta navegação, sessão e telas: entrar, agendar e ver o resumo. | Jornada (`App.test.js`) |

## 2. Regras de negócio (unidade)

| Regra | Caso normal | Caso de fronteira | Caso inválido |
|---|---|---|---|
| Senha | 8 caracteres ou mais | 7 recusa, 8 aceita | só espaços |
| CPF | CPF válido, com ou sem máscara | — | dígitos todos iguais; dígito verificador errado |
| Data de nascimento | data passada | o próprio dia de hoje | data no futuro, data que não existe, ano antes de 1900 |
| Telefone | celular com DDD válido | — | DDD que não existe |
| Faixa de horário | 9:00 até 12:00 (comparada como hora, não como texto) | faixas que só se tocam | fim antes do início |
| Conflito de consultas | profissionais ou dias diferentes | consultas que se encostam, sem se sobrepor | mesmo horário e mesmo profissional; sobreposição de 15 minutos |
| SMS (tamanho) | 160 caracteres em 1 parte | 161 em 2 partes; caractere fora do padrão baixa o limite para 70 | — |
| SMS (número) | DDD sem país ganha +55 | número já com +55 e máscara | número curto, vazio ou fixo |
| Distância até a clínica | São Paulo – Rio dá cerca de 360 km | mesmo ponto dá zero; abaixo de 1 km em metros | — |
| Lembrete | com permissão, agenda e guarda o vínculo | remarcar nunca deixa dois lembretes | sem permissão; permissão negada para sempre; horário que já passou |

Arquivos: `formatos.test.js`, `conflitos.test.js`, `sms.test.js`, `localizacao.test.js`,
`lembretes.test.js`.

## 3. Cenários de falha dos periféricos

| Cenário | Comportamento esperado | Testável? Como? |
|---|---|---|
| Câmera: usuário cancela a captura | Salva o cadastro sem foto, sem erro. | Sim. Service da câmera trocado por falso (`CadastroPacienteScreen.test.js`). |
| Câmera: permissão negada | Avisa "Câmera não liberada" e o cadastro continua possível. | Sim. Mesmo arquivo. |
| GPS: permissão negada definitivamente | Mantém o endereço e oferece abrir os ajustes. | Sim (`ComoChegarScreen.test.js`). |
| Biometria: aparelho sem sensor | Equipe vê o aviso e entra por senha; paciente segue para a Home. | Sim (`LoginBiometricoScreen.test.js`). |
| Biometria: usuário cancela | Fica na tela, sem erro, e ainda pode usar a senha. | Sim. Mesmo arquivo. |
| Bluetooth: permissão negada | Mostra o erro e deixa digitar o valor à mão. | Sim (`SinaisVitaisScreen.test.js`). |
| Bluetooth: nenhum aparelho encontrado | Depois de 8 s mostra "sem aparelhos" e o caminho manual. | Sim, com relógio falso (`SinaisVitaisScreen.tempo.test.js`). |
| Bluetooth: conexão cai no meio da leitura | Mostra aviso de sinal perdido e `--` no lugar do valor. | Sim, com relógio falso. Mesmo arquivo. |
| Notificação: permissão negada | O lembrete não é agendado, o service devolve o motivo e a tela de agendamento avisa que não haverá lembrete, sem prometer um. Negada para sempre, o app não insiste em pedir. | Sim (`lembretes.test.js` e `AgendarConsultaScreen.test.js`). |
| API fora do ar | Mensagem de erro e botão de tentar de novo; nenhuma tela presa em "carregando". | Sim (`LoginScreen`, `MedicosScreen`, `AgendarConsultaScreen`). |
| API lenta (acima de 10 segundos) | A requisição é cancelada aos 10 s e vira erro de rede. | Sim, com relógio falso (`api.tempo.test.js`). Encontrou o bug #1. |

## 4. O que NÃO será testado, e por quê

| O que fica de fora | Por quê | Risco que a squad aceita |
|---|---|---|
| Aparência (cores, vidro, animações, layout) | Teste de interface em Jest confere comportamento, não pixel. Mudar o visual quebraria testes sem achar bug. | Um ajuste visual ruim só aparece no aparelho. |
| Hardware real (câmera, GPS, BLE, biometria, push) | O Jest não tem esses módulos. Os periféricos são testados pelo que o app faz quando falham, atrás de serviços trocados por falsos. | O funcionamento real continua dependendo do teste manual no aparelho. |
| Mapa (`react-native-maps`) | Módulo nativo: no Jest vira um componente vazio. | Erro no mapa só aparece no aparelho. |
| Gateway de SMS e a API de verdade | Dependem de rede, conta e servidor. Os testes usam a API falsa em memória. | Mudança no contrato do servidor passa sem aviso. Fica a suíte de permissões do servidor. |
| Sincronização em segundo plano e push | Dependem do sistema operacional, de permissões e de serviços externos; não são exercitados nesta suíte. | Falha ali exige teste no aparelho. |
| Telas de cadastro de médico, horário e especialidade, perfil e sincronizar agenda | Mesmo padrão das telas testadas; os testes fariam o mesmo com outros nomes. | Defeito de tela fica sem cobertura até a Aula 15. |
| Cobertura percentual | Número de cobertura não prova que o comportamento certo foi conferido. | Aceito: o critério é cobrir os cenários acima, não atingir um percentual. |

## 5. Como rodar a suíte

| Comando | O que faz |
|---|---|
| `cd front && npm install` | Instala as dependências, inclusive o Jest. |
| `npm test` | Roda todos os testes uma vez. É o que se mostra na avaliação. |
| `npx jest src/screens/ComoChegarScreen.test.js` | Roda um arquivo só. |
| `npx jest --randomize` | Roda em ordem aleatória, para provar que nenhum teste depende de outro. |
| `npm run test:coverage` | Gera o relatório de cobertura em `front/coverage/` (não é commitado). |

Regras da suíte: o nome do teste diz o comportamento; nenhum teste espera tempo fixo (usa `findBy`
e `waitFor`); nenhum teste procura texto na tela (usa `testID`); o caminho de erro vem antes do
caminho feliz; cada bug corrigido ganha um teste de regressão.
