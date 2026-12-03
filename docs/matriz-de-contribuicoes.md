# Matriz de Contribuições — CLYRA

Quem fez o quê nas Aulas 01 a 14, com a evidência no histórico do repositório.
Números extraídos em 03/12/2026 (`main` no commit 615c8e1).

| Integrante | Aulas / recursos | Telas, services e arquivos principais | Evidências | O que demonstra |
|---|---|---|---|---|
| Leonardo Marchi Malheiros | 01–02 repositório, branches e fluxo de PR · 03 médicos · 04 autenticação e segurança · 06 foto de perfil do paciente · perfis de acesso · SDK 58 · validação e padronização de dados · design (cor e movimento) | `sessao.js`, `formatos.js`, `MedicosScreen.js`, `CadastroMedicoScreen.js`, `TrocarSenhaScreen.js`, `CriarContaScreen.js` | 141 commits; 18 PRs abertos (#1, #2, #5, #7, #9, #10, #14, #15, #18–#23, #29–#32); revisou 14 PRs | Login por perfil com sessão no cofre, lista de médicos, foto pela câmera, validação de CPF e telefone com mensagem de erro |
| Felipe Augusto da Silva | 03 pacientes · 05 ViaCEP e serviços de terceiros · 08 lembrete local · 09 push · 13 SMS e matriz de consolidação | `PacientesScreen.js`, `CadastroPacienteScreen.js`, `viacep.js`, `httpExterno.js`, `lembretes.js`, `push.js`, `sms.js`, `EnviarSmsScreen.js` | 83 commits; 5 PRs (#4, #8, #17, #24, #28); revisou 10 PRs | CEP preenchendo o endereço, lembrete agendado e cancelado com a consulta, registro do aparelho para avisos, SMS pelos dois caminhos |
| Jean Vinicius Rodrigues de Oliveira | 03 horários · 06 biometria, foto do médico e GPS · 11 sincronização em segundo plano · 12 mapa da clínica | `HorariosScreen.js`, `LoginBiometricoScreen.js`, `ComoChegarScreen.js`, `localizacao.js`, `sincronizacao.js`, `tarefaBackground.js`, `useSincronizacao.js`, `MapaDaClinica.js` | 71 commits; 7 PRs (#3, #11, #12, #13, #26, #27, #34); revisou 9 PRs | Login com digital e saída por senha, mapa com a distância até a clínica, sincronização com histórico |
| Gabriel Vinicius Martins | 03 especialidades · 07 sinais vitais por Bluetooth · 10 processamento sem travar · 14 testes e qualidade | `EspecialidadesScreen.js`, `SinaisVitaisScreen.js`, `bluetooth.js`, `conflitos.js`, `processamento.js`, `useTarefaPesada.js`, `camera.js` (separação em service), `src/testes/`, `App.test.js` | 80 commits; 4 PRs (#6, #16, #25, #33); revisou 1 PR | Sinais vitais em modo simulado, verificação de agenda com progresso e cancelamento, `npm test` verde e cenário de falha de periférico |

## Como conferir

```bash
git shortlog -sn --no-merges                     # commits por pessoa (o .mailmap une as identidades)
git log --author="Nome" --oneline                # commits de uma pessoa
git log --oneline --graph --all                  # branches e merges
```

No GitHub: aba Pull requests (filtro Closed), com autores e revisores.

## O que esta matriz não mostra

- Número de commits não mede qualidade nem esforço.
- Revisão feita conversando, fora do GitHub, não aparece nos números de revisão.
- O trabalho em par não foi registrado com `Co-authored-by`: a autoria é de quem commitou.
- Um arquivo principal é de quem o criou e escreveu a lógica dele. Vários receberam depois ajustes de outros integrantes (adaptação aos perfis de acesso, visual, validação, `testID` dos testes), que aparecem no `git log` do arquivo.
- Arquivos que várias pessoas editaram (`api.js`, `HomeScreen.js`, `LoginScreen.js`, `README.md`) não estão em nenhuma linha.
