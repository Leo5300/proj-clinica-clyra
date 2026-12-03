# Documentação — CLYRA

Tudo o que não é código da aplicação fica aqui. O README da raiz explica o projeto; esta pasta guarda
os registros que o sustentam.

## Wireframes

O wireframe da aplicação foi desenvolvido no Figma:
[CLYRA — Wireframes](https://www.figma.com/design/7zX8c4FLdDrODu6scuHPoo/CLYRA-%E2%80%94-Wireframes?node-id=0-1&t=EV2Bvl6lQP03C8uZ-1).

## Design system

[`design-system.md`](design-system.md) é o guia curto para criar e mudar telas sem copiar estilo:
tema, componentes e regras visuais. Os logotipos usados no README são `logoClyraLight.png` e
`logoClyraDark.png`.

## Decisões

A pasta [`decisoes/`](decisoes/) guarda um registro por escolha da squad, com contexto, opções
consideradas e o motivo da escolha.

| # | Decisão |
|---|---|
| 001 | [Perfis de acesso e autorização](decisoes/001-perfis-e-autorizacao.md) |
| 002 | [Lembrete local e avisos por push](decisoes/002-lembrete-local-e-push.md) |
| 003 | [Onde verificar os conflitos da agenda](decisoes/003-onde-verificar-a-agenda.md) |
| 004 | [Como manter a agenda atualizada em segundo plano](decisoes/004-atualizar-a-agenda-em-segundo-plano.md) |
| 005 | [Rotas: o app não desenha, o app de mapas do aparelho faz](decisoes/005-rotas-no-app-de-mapas-do-aparelho.md) |
| 006 | [SMS ao paciente: dois caminhos, e o da clínica passa pela API](decisoes/006-sms-dois-caminhos.md) |
| 007 | [Validação e padronização de dados no app e na API](decisoes/007-validacao-e-padronizacao-de-dados.md) |

## Consolidação (Aula 13)

[`consolidacao/`](consolidacao/) reúne o retrato do projeto a três aulas da entrega:

- [Matriz de consolidação dos recursos](consolidacao/matriz-aula-13.md)
- [Fluxo completo do paciente](consolidacao/fluxo-completo-aula-13.md)

## Qualidade (Aula 14)

[`qualidade/`](qualidade/) guarda o que foi decidido sobre testes e o que eles encontraram:

- [Plano de testes](qualidade/plano-de-testes-aula-14.md)
- [Relatório de bugs](qualidade/relatorio-de-bugs-aula-14.md)

## Contribuições

[`matriz-de-contribuicoes.md`](matriz-de-contribuicoes.md) mostra quem fez cada parte, com os
commits, PRs e revisões de cada integrante no histórico do Git.
