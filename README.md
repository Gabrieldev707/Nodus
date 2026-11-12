# Nodus

**Um workspace desktop local-first para transformar ideias, conversas e contexto em trabalho de desenvolvimento rastreável.**

O Nodus reúne projetos, Canvas visual, notas, arquivos/fontes, diagramas, conversas, terminais, agentes e fluxos. A proposta é acompanhar o percurso entre **objetivo → contexto → preparação → aprovação → execução → resultado → continuidade**, com controles explícitos sobre o que pode ser enviado a modelos e executado no computador.

> **Estado do produto (novembro de 2026): desenvolvimento ativo.** Há funcionalidades reais e testes automatizados, mas o primeiro uso, a automação ponta a ponta, a integração completa de provedores, a segurança de alguns perfis de execução, a memória de projeto e a distribuição ainda não estão concluídos. Este repositório não representa uma versão pública pronta.

## O que existe hoje

| Área | Implementação e limites |
| --- | --- |
| Projetos e Canvas | Workspace com nós, conexões, Paths e navegação; dados locais. |
| Biblioteca e Builder | Modelos de fluxos, sugestão/preparação de fluxo, prévia antes de aplicar e etapas com estados. Nem todo fluxo é autônomo. |
| Fluxos de engenharia | Etapas com pergunta, entrega, critérios de aceite, análise, aprovação e resultado persistidos; revisão com agentes quando há perfil disponível. |
| Conversas e Handoff | Captura e transferência explícita de contexto entre conversa e execução; não equivale a conexão universal com toda conversa externa. |
| Terminais e agentes | Shells locais, perfis Codex/Claude Code, Runs e Results; dependem de CLIs instaladas, autenticação, permissões e disponibilidade. |
| MCP local | Adaptador stdio e broker autenticado com escopo por projeto e níveis READ, ORGANIZE, AGENTS e EXECUTE. EXECUTE solicita revisão humana, não concede aprovação automática. |
| Supervisor experimental | Cliente local MCP com Haiku/OpenRouter para consulta e revisão de notas e preparação de delegação. Não é serviço permanente nem prova de execução autônoma. |
| Segurança e dados | SQLite local, versões, aprovações, controles IPC, backup/restauração e recuperação de interrupções em escopos testados. |

### O que ainda não está pronto

- **Primeiro uso e automação:** fluxos ainda podem exigir muitas etapas manuais; falta uma experiência guiada e direta até a primeira entrega.
- **Memória de projeto:** ficha durável, decisões, pendências, recuperação de contexto e visão única de “onde paramos” estão pendentes.
- **Mídia:** `media_create_image`, `media_edit_image`, `media_edit_photo`, `media_create_video` e `media_campaign` oferecem estrutura de planejamento; **não há um adaptador de geração/edição de imagem e vídeo qualificado de ponta a ponta**.
- **Provedores:** integrações e logins reais têm escopos de validação diferentes. Alguns testes exigem contas, chaves, configuração ou cota.
- **Execução segura:** o confinamento real de `workspace-write` do Claude em Windows nativo não está certificado; aprovação na interface não substitui sandbox de sistema operacional.
- **Produto distribuível:** instalador/desinstalador, assinatura, atualização automática, sincronização, avaliação de desempenho prolongado e lançamento público continuam pendentes.

Para critérios, histórico, bloqueios e prioridades, consulte [ROADMAP.md](ROADMAP.md).

## Começar a desenvolver

### Requisitos

- Windows para os fluxos nativos atualmente qualificados;
- Node.js **24 ou superior**;
- pnpm **11 ou superior**;
- dependências nativas exigidas por Electron / `node-pty` no ambiente.

Na raiz do repositório:

```powershell
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Os projetos e credenciais reais devem permanecer fora dos perfis/fixtures de QA. O app não autentica automaticamente Claude Code, Codex ou serviços externos. O uso de provedores pode envolver cobrança.

### Qualidade

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Algumas validações adicionais, testes nativos e cenários de provedores estão documentados no roadmap e em `docs/evidence/`. Testes automatizados aprovados não certificam por si só instalação, desempenho de longa duração ou integração com contas reais.

## Organização do repositório

- `apps/desktop/` — aplicativo Electron/React, UI, preload, serviços nativos e testes.
- `packages/core/` — coordenação e estado do produto, incluindo execução de fluxos.
- `packages/domain/` — contratos, entidades e modelos de fluxo.
- `packages/orchestration/` — contexto e preparação para execução.
- `packages/terminal-runtime/` — runtime de terminal.
- `packages/mcp-server/` — adaptador MCP local e supervisor experimental ([guia](packages/mcp-server/README.md)).
- `docs/product/` — revisões de produto, engenharia e usabilidade.
- `docs/evidence/` — evidências e limites dos testes registrados.

## Fluxos, automação e revisão

O Nodus distingue **aplicar um fluxo**, **registrar uma etapa**, **executar uma tarefa** e **verificar critérios de aceite**. Uma nota preenchida não prova que o código foi implementado, e um Run concluído não comprova sozinho que a entrega está correta.

Quando há execução com agente, o usuário revisa o objetivo, o contexto, o executor e as permissões antes do disparo. Resultados e interrupções são persistidos, sem retomada automática de trabalhos interrompidos. Etapas manuais e conectores indisponíveis podem bloquear a continuidade; a automação completa ainda é uma meta em desenvolvimento.

## MCP e integração com outros aplicativos

O Nodus pode expor dados e ações autorizadas por um broker MCP local. A conexão é vinculada a projetos e privilégios específicos; revogar acesso interrompe novas operações, mas não desfaz alterações já concluídas. A integração com o **Arcaica** como painel de observação de projetos e agentes é uma possibilidade arquitetural, **não uma integração já concluída**.

Veja [o guia do adaptador MCP](packages/mcp-server/README.md) para configuração isolada, limitações e exemplos. Não copie tokens, arquivos `.env.local`, bancos pessoais ou perfis autenticados para o repositório.

## Documentação principal

- [Roadmap e pendências](ROADMAP.md)
- [Direção de interface](DESIGN.md)
- [Revisão de usabilidade](docs/product/usability-review-2026-11-05.md)
- [Correções de primeiro uso](docs/product/usability-fixes-2026-11-10.md)
- [Revisão de fluxos de engenharia](docs/product/engineering-flow-fixes-2026-11-05.md)
- [Auditoria da biblioteca de fluxos](docs/product/flow-audit-2026-10-29.md)
- [MCP local](packages/mcp-server/README.md)

---

**Princípio do produto:** menos trabalho para operar o fluxo, mais clareza sobre o que foi realmente executado, verificado e preservado.
