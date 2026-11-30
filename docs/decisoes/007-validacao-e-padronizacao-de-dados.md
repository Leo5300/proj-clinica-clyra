# Decisão 007 — Validação e padronização de dados no app e na API

| Campo | Valor |
|---|---|
| Número | 007 |
| Título | Validação e padronização de dados no app e na API |
| Equipe | Squad CLYRA |
| Data | 30/11/2026 |
| Responsável | Leonardo Marchi Malheiros |
| Situação | Aceita |

## 1. Contexto

Cada tela tinha a sua própria máscara e a sua própria conferência, e quase tudo era conferido só
no app. A API gravava praticamente o que recebesse: um paciente podia ser salvo com CPF `abc`,
nascimento no futuro ou telefone `123`, e dois cadastros podiam ter o mesmo CPF. Quem chamasse a
API sem passar pelo app não encontrava barreira.

Houve também um erro real: o cadastro de horários comparava as horas como texto. Com `9:00` e
`12:00`, o app recusava o horário, porque o caractere `9` vem depois do caractere `1`.

## 2. Opções consideradas

**(A) Melhorar a conferência em cada tela**, sem mudar a API.

**(B) Conferir só na API** e mostrar no app a mensagem que ela devolver.

**(C) Um módulo único de regras (`formatos.js`), usado pelo app e pela API.**

| Critério | (A) Por tela | (B) Só na API | (C) Módulo único nos dois lados |
|---|---|---|---|
| Impede gravar dado inválido sem o app | Não | Sim | Sim |
| Mostra o erro antes de enviar | Sim | Não | Sim |
| A mesma regra e a mesma mensagem nos dois lados | Não | Sim | Sim |
| Dá para testar sem celular e sem servidor | Difícil | Só com servidor | Sim |
| Exige instalar biblioteca | Não | Não | Não |

## 3. Decisão

Adotamos **(C)**.

- **Um arquivo só, nos dois lados.** `front/src/services/formatos.js` e `servidor/formatos.js` são
  idênticos, e um teste (`servidor/regras.teste.js`) falha se eles divergirem. O servidor não usa
  `npm install`, por isso o arquivo é CommonJS.
- **Três ideias separadas.** A máscara formata enquanto a pessoa digita e nunca recusa. A
  normalização padroniza antes de gravar. A validação devolve a mensagem de erro, ou nada.
- **A API é a fonte da verdade.** O app confere antes só para poupar a viagem e mostrar o erro
  junto do campo.
- **CPF:** 11 números ou a máscara exata, com os dígitos verificadores (módulo 11). A API recusa
  CPF repetido.
- **Contato e endereço:** opcionais no paciente, mas, quando preenchidos, precisam estar certos.
  No app, a UF é escolhida numa lista.
- **Horários:** comparados em minutos, gravados como `HH:MM`. Faixas do mesmo profissional no
  mesmo dia não podem se cruzar; faixas que apenas se tocam são válidas.
- **Senha:** de 8 a 128 caracteres, não só espaços e fora de uma lista curta de senhas comuns.
  Seguimos parte da orientação do NIST (SP 800-63B): sem regra de maiúscula ou símbolo, colar
  permitido e bloqueio de senhas fáceis. **Não a cumprimos por inteiro:** para senha usada como
  único fator, o NIST pede pelo menos 15 caracteres (8 vale quando há um segundo fator), e a nossa
  lista é pequena, não é uma base de senhas vazadas. Mantivemos 8 para não mudar a regra que o
  projeto já usava.
- **Registro profissional:** a área da especialidade define o conselho (Psicologia usa CRP,
  Psiquiatria usa CRM) e o formato conferido. A regra é permissiva de propósito. O campo continua
  se chamando `crm`.
- **Especialidade:** até 60 caracteres, sem nome repetido, ignorando acento e maiúscula.
- **Menores de 18 anos** não criam conta pelo app e são orientados a procurar a recepção com um
  responsável. A recepção continua cadastrando menores. Os 18 anos são uma escolha conservadora da
  equipe: nos textos consultados não encontramos norma que exija essa idade para o app. A data é
  informada pela própria pessoa e não comprova a idade.

### O que ficou de fora desta entrega

| Item | Por quê |
|---|---|
| Cadastro de menor com dados do responsável, registro da autorização e SMS ao responsável | Precisa de regra legal definida e de um fluxo próprio. Hoje só bloqueamos o autocadastro; **o cadastro feito pela recepção ainda não pede responsável** |
| RQE (registro de especialista do médico) e registro de especialista do psicólogo | Exige campos novos e conferência de documento |
| Separar "foco do atendimento" de especialidade reconhecida pelos conselhos | Várias opções da lista atual não aparecem como especialidade nas listas consultadas; a mudança afeta telas e dados |
| Regras de divulgação do profissional | Precisam de orientação dos conselhos. O título na lista de profissionais não resolve sozinho essa questão |
| Bloqueio de registro profissional repetido | Não entrou no escopo desta entrega |
| Validação do nome do profissional | A API só exige que ele seja preenchido |

### O que não foi confirmado em fonte oficial

- O **formato exato e o tamanho do número** de CRP e de CRM. Formato aceito também não prova que
  o registro existe no conselho.
- A faixa do **primeiro dígito do telefone fixo** (de 2 a 5), que é uma prática conhecida.
- A **lista de DDDs** usada no módulo, que não foi comparada com a publicação da Anatel.

Sobre as normas, a pesquisa de apoio leu o texto de algumas (como a LGPD, o Código Civil, o ECA,
o Código de Ética do Psicólogo e a orientação do NIST). Outros pontos vieram só de resumos. Nada
aqui substitui orientação jurídica ou dos conselhos profissionais.

## 4. Consequências

| O que fica mais fácil | O que fica mais arriscado | Providências | Responsável | Prazo |
|---|---|---|---|---|
| Mudar uma regra num lugar só | Os dois arquivos divergirem | Mudar o do app, copiar para o servidor; o teste acusa a diferença | Squad | Já implementado |
| Confiar no que está gravado daqui em diante | Cadastro antigo fora da regra ser recusado na próxima edição | Corrigir o campo na hora de editar; os dados de exemplo do repositório passam nas regras | Recepção | Contínuo |
| A recepção ver o erro junto do campo | Registro ou telefone legítimo ser recusado | Regra permissiva e Plano B abaixo | Leonardo | Já implementado |
| A agenda não ter faixas duplicadas | Duas gravações ao mesmo tempo passarem juntas pela conferência de CPF, especialidade ou horário | Aceitável na API de demonstração; num banco real, usar restrição de unicidade e transação | Squad | Antes de uso real |

## 5. Plano B

Se a regra de registro barrar um profissional legítimo, relaxar `validarRegistro` para "texto não
vazio, com até 20 caracteres". Basta mudar o `formatos.js` do app e copiá-lo para o servidor; o
app e a API passam a aceitar sem outra alteração. Os testes de formato precisam ser ajustados
junto.

## 6. Como saberemos que deu errado

- A **recepção reclamar** de registro ou telefone verdadeiro sendo recusado.
- Um paciente **não conseguir criar conta** com o CPF correto.
- Os **dois `formatos.js` ficarem diferentes**: o teste `servidor/regras.teste.js` falha.
- Aparecerem **cadastros novos com dado inválido** no banco: alguma rota está gravando sem passar
  pela validação.
