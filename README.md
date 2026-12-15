# Nodus

Aplicativo de desktop (Electron + React) para organizar trabalho com IA em um projeto: um quadro (Canvas) com blocos, fluxos prontos na Biblioteca, conversas, terminal, agentes e histórico. Tudo roda **localmente**; nada é enviado a contas externas sem a sua aprovação.

## Requisitos
- Node 24 e pnpm 11 (`corepack enable`)
- Windows 11 (macOS/Linux ainda não foram testados)

## Rodar
```powershell
pnpm install
pnpm dev                                   # abre o app em modo desenvolvimento
pnpm --filter @nodus/desktop build         # gera o build de produção (dist e dist-electron)
```

## Verificar qualidade
```powershell
pnpm typecheck    # tipos em todos os pacotes
pnpm test         # testes (vitest)
pnpm test:node    # testes de scripts (node:test)
pnpm lint         # ESLint, sem avisos
```

## Estrutura
- `apps/desktop` — o app (`electron/` processo principal, `src/` interface React, `src/i18n` textos pt-BR/en)
- `packages/` — `domain` (regras e catálogo de fluxos), `core`, `orchestration`, `persistence`, `events`, `graphql`, `mcp-server`, `terminal-runtime`
- `docs/` — produto, evidências e propostas (`docs/proposta-midia.md`)
- Documentos de referência na raiz: `MASTER_SPEC.md`, `DESIGN.md`, `ROADMAP.md`

## Textos da interface
Os textos ficam em `apps/desktop/src/i18n/`. Termos técnicos (Handoff, Path, Blueprint, executor, hash…) são trocados por português simples em um só lugar, `plain-language.ts`. Em **Configurações → Aparência → Mostrar termos técnicos** (modo avançado) os nomes originais voltam.

## Para quem está começando
Leia `ROADMAP.md` (fila de trabalho) e `AUDITORIA_NODUS.md` (estado do produto e problemas conhecidos).
