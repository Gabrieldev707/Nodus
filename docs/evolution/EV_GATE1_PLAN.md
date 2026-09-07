# EV-GATE 1 — Design System & Shell Implementation Plan

**Goal:** implementar o escopo vertical aprovado, sem iniciar EV2.
**Architecture:** tokens centralizados; preferências de apresentação validadas e versionadas no renderer; Settings Appearance modal mantém Canvas montado. Chrome usa controles nativos e IPC exclusivamente para três temas allowlisted. Core/domínio/banco/processos não mudam.
**Tech Stack:** Electron/React 19/Vite/TypeScript strict existentes; fontes variáveis locais Geist e JetBrains Mono via Fontsource; Vitest e harness Playwright/Electron existente.
**Spec:** MASTER_SPEC.md → NODUS_POST_MASTER_EVOLUTION_SPEC.md §§2/3/20/21/23 → EV0 audit/matrix → ledger. Aprovação do usuário cobre desenho e decisões normais; não haverá nova rodada de confirmação.

## Global constraints

- appearance = LIGHT | DARK | SYSTEM; darkTone = GRAPHITE | TRUE_BLACK.
- Comfortable padrão; densidade por tokens, nunca CSS zoom.
- Geist UI; JetBrains Mono código; fallback System explícito e seguro.
- KEEP Core, snapshots, processos, Browser, IPC, CSP e histórico; sem providers/remote/credenciais.
- Gate 10 Master continua PARTIAL: GitHub integration, packaging, final polish antes de EV14.
- Parar após EV1 PASS. Nenhum commit/merge/push/remoção de dados.

## Design aprovado materializado

Paleta-base: Light canvas #ffffff/surface #f7f7f7; Graphite canvas #181818/surface #202020; True Black canvas #000000/surface #101010. Texto e bordas neutros, estado operacional com texto além da cor. Geist 20/600 título, 14/450 sidebar, 13/400 corpo, 13/550 node, 11/550 seção, 11/400 metadata; mono 13. Raios funcionais 6/8/12/16; elevação somente painel transiente. Espaçamento e alturas mudam por densidade, não coordenadas persistidas do Canvas.

Layout: faixa de chrome arrastável com controles nativos, sidebar quieta com Settings inferior, Canvas dominante; Appearance abre diálogo acessível sobre o Canvas sem desmontá-lo. Não inserir cards decorativos nem inventar navegação/profile/sessões futuras.

```text
Nodus                                   native window controls
Projects | project title / existing Canvas & inspectors
General  |                 Canvas
Settings |                 Appearance dialog (when opened)
```

Revisão do desenho: respeita monocromia e superfícies espaciais; cores exclusivas por node, gradientes, fontes externas em runtime e redesign de módulos futuros foram excluídos. SYSTEM padrão de instalação nova, GRAPHITE como darkTone padrão; preferência legacy light/dark migrada, mantendo dark antigo como TRUE_BLACK. Preferência é local ao perfil/origem do renderer neste gate; settings globais entre origens/projetos ficam para integração futura.

## Tasks / execution checklist

- [x] 1. Preflight: confirmar arquivos dos dois checkouts/hashes e guardar baseline fora dos dados do usuário; suíte baseline. Repo unborn impede worktree derivado sem criar commit não autorizado; trabalho focal no espelho existente, cópia de arquivos alterados com guardas. Não interromper processo do usuário na 5175.
- [x] 2. Testes RED de preferências: `apps/desktop/src/appearance/appearance.test.ts`. `readAppearance(storage)` retorna `{settings, persistenceError}`; defaults SYSTEM/GRAPHITE/COMFORTABLE/GEIST/JETBRAINS_MONO; migração legacy; rejeitar versão inválida, recuperar JSON corrompido; `saveAppearance` relata falha; `resolveTheme(settings, osDark)` retorna light/graphite/true-black. Usar Map como storage local real em memória e doubles somente para quota/denial. Executar teste antes do módulo.
- [x] 3. Implementar `appearance.ts`, `useAppearance.ts`, `tokens.css`, `primitives.css`, `fonts.css`. Aplicar datasets antes do primeiro render, ouvir matchMedia com cleanup; localStorage só aparência, sem dados de domínio. Medir contraste real computed em E2E. Fontes locais Latin/Latin-ext para PT-BR/EN, display swap e fontes System disponíveis sem rede.
- [x] 4. Chrome RED: ampliar `window-options.test.ts` e criar `appearance-ipc.test.ts`; Windows hidden+native overlay, macOS hiddenInset/traffic lights, Linux decoração nativa. IPC aceita somente tema allowlisted de sender/frame principal, nega demais e não expõe minimize/close arbitrário. Implementar `appearance-ipc.ts`, integrar dispose/main/preload/env. Cor do overlay definida pelo mesmo token de superfície via enum, sem cores livres do renderer.
- [x] 5. Migrar `App.tsx`, `styles.css`, `main.tsx` e `SemanticEdge.tsx` apenas nos estilos/tokens/motion necessários. Criar `AppearanceSettings.tsx` com labels/segments/selects, dialog nativo, Esc/foco restaurado e mensagem de falha de persistência. Não desmontar Canvas ao abrir/fechar Settings nem trocar tema/densidade.
- [x] 6. Harness RED→GREEN `apps/desktop/scripts/capture-ev1.mjs`: perfil/banco/fixture temporários novos; assert Settings funcional, defaults, três temas, System emulado claro/escuro, densidade, fontes carregadas/fallback, reduced motion, foco/contraste, persistência/reload, segurança Electron e native min/max/restore. Capturar PNG nativo em pasta nova por execução, JSON factual; sem regravar evidência histórica.
- [x] 7. Quality: pnpm typecheck/lint/test/build; smoke inicialização Electron isolado e E2E completo. Repetir após correções; guardar resultados finais distintos de RED/diagnóstico.
- [x] 8. Visual: abrir screenshots Light/Graphite/True Black, criticar legibilidade/spacing/controls e corrigir até atender ao escopo; medir bundle/font bytes e latência amostral sem alegar benchmark EV13.
- [x] 9. Revisão final de escopo/segurança, hashes KEEP e ledger; relatório com IMPLEMENTED, EXTENDED/CHANGED, TESTS, BUILD, VISUAL VALIDATION, PERFORMANCE IMPACT, KNOWN LIMITATIONS, SPEC DEVIATIONS/CONFLICTS, NEXT. Parar antes EV2.

## Acceptance boundaries

Não alegar validação física macOS/Linux ou Windows Snap com mouse sem execução real; manter caminho nativo para esses comportamentos. Não alegar WCAG completo ou 100/300-node benchmark. Nenhuma evolução de domínio, backend settings, idioma global, sessions, palette, profile ou installer neste gate.
