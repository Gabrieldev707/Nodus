# EV-GATE 0 — Auditoria da implementação atual

Data: 2026-09-05. Resultado: **PASS do inventário/auditoria**, não PASS de implementação do Evolution. **EV-GATE 1 não iniciado; aguardando revisão humana solicitada.**

## Escopo e precedência

O [MASTER_SPEC.md](../../MASTER_SPEC.md) permanece baseline congelada. O [NODUS_POST_MASTER_EVOLUTION_SPEC.md](../../NODUS_POST_MASTER_EVOLUTION_SPEC.md), copiado sem alterações do arquivo enviado, é delta aprovado. Somente alterações explícitas substituem a baseline. A autorização atual limita esta execução a inventário, auditoria e planejamento; nenhuma mudança de produto foi implementada.

A [matriz de requisitos](EV_GATE0_REQUIREMENTS_MATRIX.md) cobre as seções 0–34 do Evolution em 67 grupos rastreáveis, incluindo funcionalidades existentes, deltas, dependências e itens adiados. Os contratos Master de Core, contexto, processos, eventos, persistência, adapters oficiais e segurança são preservados.

## Proveniência e estado real

- Checkout operacional auditado: `C:\Dev\Nodus`.
- Espelho desta thread: `C:\Users\gabriel\OneDrive\Documents\ChatGPT\Nodus`.
- Inventário inicial: 142 arquivos de código/configuração/testes/scripts, byte a byte idênticos entre os dois locais. Não se usou sincronização ampla nem se moveu o projeto.
- Git: branch `main` sem commits/HEAD utilizável, arquivos não rastreados, nenhum remote configurado. O inventário usa hashes, não atribui o trabalho a um commit inexistente. Nenhum commit, push, publicação, consulta de repositório privado ou autenticação externa nesta auditoria.
- Ledger anterior preservado integralmente em [EV_GATE0_LEDGER_BASELINE.md](EV_GATE0_LEDGER_BASELINE.md). Evidências históricas não foram regravadas.

| Documento | SHA-256 inicial |
|---|---|
| Master | `30B6280881BFE450509CC5B288C3DFF74F20ED5FCB6C76B8A46563B7BD60D98C` |
| Evolution recebido e salvo | `9E65916B8779D418EC5045A512D2C11DD4572E4DBFE8D4C964C915D9CB5F3254` |
| Ledger pré-auditoria | `8207E4CF2FDE45664B9102EC02218B9C2F513B0737F86DEB37E0403FBB5924A5` |

### Divergência sobre o Gate 10 original

O usuário informou encerramento do Gate 10 e conclusão da autorização externa. O ledger recebido ainda registra **PARTIAL — GitHub authentication verified; Gate 10 implementation remains pending**. Isso é coerente com o código observado: GitHub/Settings desativados na shell e ausência de instalador/updater/polish final. A verificação anterior de autenticação não implementa integração GitHub nem empacotamento.

Assim, a auditoria reconhece a conclusão informada da autorização, preserva os PASS históricos dos Gates 0–9 e **não promove Gate 10 a PASS técnico**. Tampouco reinicia Gate 10 ou invalida os gates anteriores. Suas pendências são entradas da migração e do fechamento de produto. Há também campos históricos defasados no ledger (In Progress citando Gate 8); a nova seção de estado prevalece para esta auditoria, sem apagar o registro antigo.

## Verificação executada neste EV-GATE 0

Aplicada verificação antes de declarar conclusão: inspeção direta, suíte completa existente, build e hashes. A skill graphify foi consultada; não existia índice e nenhum grafo foi gerado, respeitando o escopo de auditoria documental/local.

| Check novo, em C:\Dev\Nodus | Resultado observado |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0 |
| `pnpm test` | exit 0; 42 arquivos / 106 testes PASS; 3 arquivos / 3 testes live opt-in SKIPPED |
| `pnpm build` | exit 0; pacotes e desktop; main, preload CommonJS e CSP verificados pelo script existente |
| Probe `openNodusDatabase(':memory:')` | synchronous=2 (FULL); journal_mode=memory, esperado para memória; não é prova de WAL em arquivo |
| Inspeção de fronteiras | Testes existentes de IPC, origens, paths, state machines, SQLite e Core incluídos na suíte acima |

Execução de testes em 2026-09-05, início informado pelo runner 13:46:23, duração 36,48 s. Renderer produzido: JS 409,29 kB / 128,42 kB gzip; CSS 33,42 kB / 6,18 kB gzip. Tamanho de bundle não é benchmark de interação.

Limites da evidência:

- Nenhum teste live de Codex/GitHub/conteúdo privado foi repetido. Os PASS live anteriores permanecem históricos, não revalidados nesta rodada.
- Não se executaram novamente capturas nativas que sobrescrevem arquivos históricos. Inspeção visual utilizou a captura nativa histórica `docs/evidence/gate7-diagram-dark.png`, confrontada com o código atual; não é screenshot novo do EV0. Evidência Gate 9 também foi consultada no JSON histórico: métricas de PID próprio/loopback e zero page errors.
- A suíte nova inclui PTY real local, SQLite/restart, Git em fixtures temporárias e GraphQL; o teste Core Browser usa runtime simulado. Evidência histórica nativa Browser é separada, não uma nova visita web.
- Não há nova certificação de acessibilidade, benchmark de 100/300 nodes, instalador assinado, crash com perda de energia ou auditoria externa de dependências. Estes itens não receberam PASS.

## Resultado funcional e visual

### Já existe, total ou parcialmente

Core independente; Event Bus tipado; GraphQL in-process; SQLite/Drizzle e três migrations; PTY/logs/interrupt/stop separados do renderer; Shell e adapter oficial Codex; bridge por seleção explícita; Handoff/Run/RunResult com conteúdo histórico; Git status/diff; seis tipos de node com geometria e conexões persistidas; Files selecionável; Markdown/checklists versionados; Diagram estruturado e export determinístico; Browser real isolado com política por origem/proveniência; Usage com métricas observadas; Activity persistida; notificação nativa básica de término/falha; sidebar colapsável, dois temas neutros, SVG consistente e reduced motion.

Esses ativos devem ser reaproveitados. Não há justificativa evidencial para trocar framework, reescrever banco, unir processo a node ou invalidar os PASS anteriores.

### Diferenças UX concretas

1. Dois temas locais, não LIGHT/DARK/SYSTEM com Graphite/True Black; fontes/tokens/densidade não atendem ao novo contrato completo.
2. Sidebar sem sessões fixadas/recentes, perfil/Integrations; Settings não está no rodapé. Workspace/plataforma ainda ocupam chrome principal. Collapse e auto-collapse já existem e não são NEW.
3. Toolbar no topo esquerdo; cartões dos seis nodes compartilham praticamente a mesma estrutura. Terminal não é interativo no cartão; Conversation não expõe captura real ali; Browser abre conteúdo em janela nativa separada.
4. Diagram é formulário/lista, não whiteboard espacial. Seus dados estruturados/exportação e separação das conexões operacionais são ativos reutilizáveis.
5. Inspector contextual é parcial/fixo; não possui pin/resize, conexão, multi-select ou fluxo geral de foco.
6. Canvas tem pan/zoom, minimap, resize/drag/fit e conexões reais. Faltam modos View/Edit, guides/align/frames, histórico, toolbar contextual e persistência contínua da experiência completa.
7. Criar Handoff local e mostrar recibo não equivale a Preview→Edit→Send com perfil/manifest. Seleção nunca deve começar a enviar automaticamente.
8. Activity é serviço sem tab funcional; Usage já é superfície funcional. Environment/Processes/Notification Center/Settings Search/Quick Look/Focus/Layout/Permission Center ainda precisam de UI e contratos.

## Plano de domínio e persistência — somente proposta

Situação: 20 tabelas de domínio mais `schema_migrations`; migrations `0000_gate_1_foundation`, `0001_gate_7_context_surfaces`, `0002_gate_8_browser_runtime`. JSON em Node/settings ajuda compatibilidade, mas não substitui entidades tipadas, validação e transações.

| Área | Migração necessária / salvaguarda |
|---|---|
| Work Session | Nova identidade de sessão histórica, título/pin/lastOpened e associação a projeto, viewport/painéis/seleção/drafts; não reutilizar TerminalSession/ConversationSession como sinônimo. |
| Canvas/Frames/History | Acrescentar group/frame, modos/preferências, comandos reversíveis e checkpoints versionados. Snapshot antes de restore; proteger versões nomeadas. Não duplicar Run vivo ao restaurar geometria. |
| Source/Manifest | Catálogo Source tipado e seleção; manifest imutável por Handoff com hashes/ranges/revisões/motivos/artefatos. Registros antigos mantêm conteúdo e proveniência realmente disponível; campo novo desconhecido não pode ser fabricado. |
| Diagram | Evolução versionada de elements/edges para geometria/shapes/estilos permitidos/assets; migrar os quatro kinds antigos com compatibilidade de leitura/export. Separação de DiagramEdge/Connection permanece. |
| Profiles/Checklist | Perfil humano com capabilities validadas; snapshot imutável de configuração no Run. Checklist vincula identidade/estado/Run/Handoff à fonte Markdown, com parser determinístico e política explícita para edições. |
| Settings/Permissions | Tipar schemas e precedência nos scopes corretos. PermissionRequest já existe; política/decisão por escopo é capacidade diferente. Session scope deve distinguir trabalho histórico de autorização vigente. Não restaurar grants sensíveis por layout/import. |
| Notifications/Activity | Preferências/grupos/dismissal separados do log Activity; alvo de deep link persistente, sem guardar objetos vivos. Completar eventos faltantes e testes de idempotência/anti-spam. |
| Recovery/Export | Clean marker, draft journal, checkpoint/crash reconciliation, manifest/schemaVersion/preview/import atômico e backups. Artefatos grandes permanecem em disco; exclusões seguras por padrão. |
| Usage | Batching e retenção separados de metadados críticos. `resource_samples` tem FK de terminal; métricas Browser hoje projetadas não devem ser inseridas ali com IDs incompatíveis. Definir escopo polimórfico antes de ampliar persistência. |

Executar migrations futuras sobre **cópias sintéticas representativas**, não sobre dados reais durante a auditoria. Usar novas migrations aditivas e adaptadores de leitura onde possível; nunca reescrever as três migrations antigas ou recalcular conteúdo histórico. Definir roundtrip schema antigo→novo, rollback/recuperação e import malformado antes da escrita no banco do usuário.

## Gates que realmente precisam de trabalho

Todos os EV-GATEs 1–13 têm delta real; nenhum está integralmente atendido. Isso não significa refazer as bases. EV-GATE 14 é regressão/auditoria integrada, não reimplementação dos Gates Master.

| EV | Implementação necessária sobre a base existente | Dependências principais / fechamento |
|---|---|---|
| 1 | Tokens, aparências, fontes/densidade, shell/sidebar, infraestrutura settings/i18n/componentes. | Preservar IPC/Core; deixar contratos de foco/comandos para consumidores seguintes. |
| 2 | Work Sessions, pins/recents, navegação/restauração, ações de projeto, registry/palette inicial e onboarding. | 1; sessão histórica sem process resurrection. |
| 3 | Modos, frames, seleção/comandos, guides, undo, autosave, toolbar, minimap settings. | 1–2; checkpoint/durabilidade terão fechamento no 12, sem afirmar recuperação final antes disso. |
| 4 | Inspector completo e criação/edição/rotas de conexões. | 3; contratos de Sources/Preview preparados sem despacho implícito. |
| 5 | Estruturas próprias, terminal interativo, capture/conteúdo Browser e tabs limitadas. | 1–4; lifecycle permanece Core. Browser integrado não pode reutilizar sessão pessoal. |
| 6 | Whiteboard e schema Diagram ampliado. | 3–5; manter export determinístico e fronteira DiagramEdge. |
| 7 | Sources, preview/manifest/proveniência, clipboard explícito. | 4–6; snapshot imutável e paths seguros. UI de destino/profile integra 8. |
| 8 | Capabilities/perfis/config snapshot, notas executáveis e eventos Checklist/Validation. | 7; enforcement seguro é pré-condição de execução, nunca deixar perfil elevar permissão enquanto aguarda UI do 12. |
| 9 | Environment/Processes/Activity UI, completar projeções, aperfeiçoar Usage e diagnóstico. | 2, 5, 8; reaproveitamento alto de serviços/métricas já testados. |
| 10 | Serviço de notificações por eventos, center/toasts/preferences/deep links/DND. | 2, 8–9; targets históricos e Activity durável. Não confundir com Gate 10 Master. |
| 11 | Focus mesma instância, Quick Look, Layouts/Favorites. | 2–7, 10; segurança de atalhos e retorno de viewport. Persistência final integra 12. |
| 12 | Permission Center completo, recovery/journal/durability, export/import/backup. | Contratos definidos nos gates consumidores; aqui fecha UI/scopes/crash/backup e integração. |
| 13 | A11y, performance medida, i18n/polish; fechar pendências de entrega/updates do Master. | 1–12; assinatura/distribuição só com autoridade real quando necessária. |
| 14 | Regressão completa + auditoria de produto pelos dois specs. | 1–13 com PASS comprovado; inclui pendências Master não explicitamente substituídas. |

Ordem nominal preservada. Dependências transversais (permissões, imutabilidade, ownership, migração, foco, desempenho) precisam de contratos e testes desde o primeiro consumidor, não apenas no gate de fechamento. Um gate não recebe PASS por usar mock de capacidade de segurança ainda inexistente. Essa é uma restrição de planejamento, não autorização para iniciar EV8/12 durante EV0.

Flow explícito fica depois dos fundamentos, sem gate extra iniciado automaticamente. Marketplace amplo, vetores, IA interna e theming arbitrário permanecem fora deste trabalho; a classificação DEFERRED não revoga proibições congeladas.

## Regressões, testes reutilizáveis e novos

| Risco | Reutilizar agora | Acrescentar no gate correspondente |
|---|---|---|
| Node/Foco/layout mata ou duplica processo | `application.test.ts`, `process-manager.test.ts`, `real-pty.test.ts`, `shell-adapter.test.ts` | E2E mesma instância ao focar/sair/trocar/restaurar; delete Keep/Stop/Cancel; sem listeners duplicados. |
| Contexto muda retroativamente ou auto-envia | `context-service.test.ts`, `services.test.ts`, `gate7-context-roundtrip.test.ts`, `conversation-bridge-service.test.ts` | Manifest hash/range/revision/snapshot histórico, excluídos/estimativas, preview-edit-send, clipboard adversarial, Sources sem dispatch. |
| Migrations perdem histórico ou ressuscitam sessões | `persistence.test.ts`, `canvas-repositories.test.ts`, `context-surface-repositories.test.ts`, `browser-repositories.test.ts`, roundtrips Core | Upgrade de todas as versões, crash a cada fronteira de escrita, drafts/clean marker, Run interrompido, named checkpoints, restore reversível, layout sem auth. |
| Perfil/checklist amplia autoridade ou executa fora de ordem | `state-machines.test.ts`, `codex-adapter.test.ts`, `services.test.ts`, testes Markdown/model/repository | Capabilities dinâmicas/unsupported, snapshot config, matriz ALLOW/ASK/DENY/scopes/presets, expiração, blocked stop, edições de item, sem reexecução após restart. |
| Browser integrado ganha acesso privilegiado | `browser-policy.test.ts`, `browser-security.test.ts`, `browser-ipc.test.ts`, `gate8-browser-roundtrip.test.ts` | E2E loopback controlado com redirects/subrequests, janela/partição/Focus, no privileged preload, sem cookies pessoais e sem web→terminal implícito. |
| Source/import escapa do workspace ou leva segredos | `context-surface-service.test.ts`, schemas e IPC tests | Traversal/junction/ADS/URL protocol em novas rotas; bundle malformado/zip-slip/oversize, preview, atomicidade, exclusões de tokens/vault/logs e opt-in explícito. |
| Diagram vira automação acidental | `gate7-schemas.test.ts`, `context-surface-repositories.test.ts`, export determinístico | Shapes/ranges/geometry/undo/assets; contagem zero de dispatch ao editar linhas/colar imagem; separação de comandos/render/Inspector. |
| Eventos/notificações duplicam ou perdem fatos | `event-bus.test.ts`, `activity-projector.test.ts`, `services.test.ts` | Famílias Checklist/Validation/Permission; idempotência, coalescing/rate-limit/DND, dismiss separado, deep link morto e falha nativa não crítica. |
| Usage vira métrica inferida ou render thrash | `usage-service.test.ts`, `gate9-usage.test.ts`, `process-metrics.test.ts`, `usage-ipc.test.ts` | PTY stream intenso/linha gigante/backpressure; render counts granulares; CPU PID reuse e unavailable; batches/retention; benchmark 100/200 e stress 300+. |
| UX novo perde teclado/foco/legibilidade | `canvas-model.test.ts`, `context-model.test.ts`, scripts nativos históricos como harness reutilizável | E2E nas três aparências, System toggle, densidades, escala textual, AA calculado, teclado/input ownership, popover/Inspector/Focus restore, comandos/palette locale. Novas capturas com nomes novos. |

## Achados prioritários (formato Evolution)

### EV0-F01

- SEVERITY: MAJOR
- GATE: EV0 / fechamento original Gate 10
- REQUIREMENT: status fundamentado no repositório e ledger.
- EXPECTED: distinguir autorização concluída de funcionalidades concluídas.
- ACTUAL: usuário informa encerramento; ledger ainda PARTIAL e UI/packaging pendentes.
- EVIDENCE: ledger baseline linhas iniciais; `App.tsx`; `apps/desktop/package.json`.
- REPRODUCTION: ler esses arquivos; GitHub/Settings estão disabled e scripts só dev/typecheck/build.
- RECOMMENDED DIRECTION: conservar status técnico e mapear pendências para migração/fechamento; nenhuma nova autenticação necessária ao audit.
- STATUS: REGISTRADO; sem promoção de PASS.

### EV0-F02

- SEVERITY: MAJOR
- GATE: EV1 / EV5 / EV6
- REQUIREMENT: aparências e nodes reconhecíveis estruturalmente, Diagram whiteboard.
- EXPECTED: novo design system e conteúdo real por tipo.
- ACTUAL: light/dark local, cartão genérico e Diagram em listas.
- EVIDENCE: `App.tsx`, `styles.css`, `NodusNode.tsx`, `ContextInspector.tsx`; captura histórica Gate 7 confrontada com código.
- REPRODUCTION: inspecionar componente compartilhado e campos de Diagram; não há shape geometry/editor espacial.
- RECOMMENDED DIRECTION: mudar apresentação, ampliar Diagram, reaproveitar serviços e dados.
- STATUS: DELTA PLANEJADO; não é regressão demonstrada de gate antigo.

### EV0-F03

- SEVERITY: MAJOR
- GATE: EV7 / EV8 / EV12
- REQUIREMENT: perfil limitado por política e snapshot de configuração/contexto auditável.
- EXPECTED: preview/manifest e enforcement antes de executar sequência.
- ACTUAL: Run metadata guarda contextPath; capabilities/perfil e política central não existem. CodexAdapter tem sandbox configurável e default workspace-write, não um centro de permissões por Run.
- EVIDENCE: `run-service.ts`, `execution-adapter.ts`, `codex-adapter.ts`, `ContextHandoff.tsx`.
- REPRODUCTION: ler ExecuteRunInput/RunExecutionInput e montagem de Run/CLI; não executar adapter para esta auditoria.
- RECOMMENDED DIRECTION: introduzir contratos e enforcement antes de expor controles/execução nova; preservar os contextos já imutáveis.
- STATUS: DEPENDÊNCIA DE SEGURANÇA REGISTRADA; nenhum despacho nesta rodada.

### EV0-F04

- SEVERITY: MAJOR
- GATE: EV2 / EV3 / EV12
- REQUIREMENT: continuidade completa e recovery sem sessões fictícias.
- EXPECTED: viewport/drafts/painéis/checkpoints e reconciliação após crash.
- ACTUAL: Core reconcilia terminal/browser; não há work session, journal ou rotina explícita de reconciliar Run ativo na inicialização.
- EVIDENCE: `application.ts` start(), `database.ts`, `schema.ts`, `CanvasWorkspace.tsx`.
- REPRODUCTION: inspeção de startup/schema; crash de Run ainda não reproduzido nesta auditoria.
- RECOMMENDED DIRECTION: novos testes de crash e modelos de histórico, mantendo ORPHANED/STOPPED sem restart automático.
- STATUS: GAP/TESTE NECESSÁRIO; sem alegar corrupção observada.

### EV0-F05

- SEVERITY: MAJOR
- GATE: EV3 / EV9 / EV13
- REQUIREMENT: renderização granular e performance mensurada.
- EXPECTED: nodes/edges memoizados, callbacks estáveis, orçamento medido e logs limitados.
- ACTUAL: polling de snapshot/remap geral, componentes não memoizados, callback resize depende de nodes; fila CLI sem bound explícito. Não existe benchmark do contrato.
- EVIDENCE: `CanvasWorkspace.tsx`, `NodusNode.tsx`, `SemanticEdge.tsx`, `codex-adapter.ts`.
- REPRODUCTION: inspeção estática; ainda não se mediu fps nem estouro de memória.
- RECOMMENDED DIRECTION: benchmark baseline, selectors/callbacks estáveis, backpressure e limite por bytes; medir antes/depois.
- STATUS: RISCO OBJETIVO DE ESTRUTURA; impacto quantitativo PENDENTE.

### EV0-F06

- SEVERITY: MINOR
- GATE: EV1 / EV13
- REQUIREMENT: contraste e foco/escala verificáveis.
- EXPECTED: texto comum AA e foco não obscurecido em três aparências.
- ACTUAL: foco/reduced motion parciais, tokens muted muito claros em Light; sem suíte AA/escala/foco completa.
- EVIDENCE: `styles.css`, labels nos componentes; não há evidência de teste A11y completo.
- REPRODUCTION: localizar tokens `--text-muted`, inputs com outline none e estilos de foco; medir pares/estados no polish.
- RECOMMENDED DIRECTION: revisar tokens e testar contexto real, incluindo labels, text scaling e foco dos novos painéis.
- STATUS: ACEITAÇÃO PENDENTE; nenhuma certificação AA declarada.

## SPEC CONFLICT

**Nenhum conflito real entre requisitos congelados foi comprovado nesta auditoria.**

- O novo modelo de aparência substitui explicitamente o antigo addendum Pure Light/Pure Dark. O documento antigo permanece histórico, sem reescrita silenciosa; a precedência aprovada resolve esta alteração de UX.
- A palavra DEFERRED para internal AI/vectors em §31 não autoriza o que §0 e Master proíbem. O plano mantém essas capacidades fora do escopo; nenhuma mudança arquitetural inferida.
- “Session” histórica é entidade adicional, não reinterpretação de TerminalSession como processo vivo.
- A dependência Permission Center/perfil exige enforcement desde a primeira execução ampliada; o gate posterior de UI não autoriza bypass temporário. Não é contradição entre requisitos.
- Divergência de status Gate 10 e ausência de funcionalidades são achados de implementação/evidência, não SPEC CONFLICT.

Se uma implementação futura exigir violar uma destas fronteiras, abrir o registro formal SPEC CONFLICT com baseline/delta/evidência/alternativas e parar; não usar este PASS de inventário como autorização para isso.

## Encerramento

EV0 conclui inventário, classificação, riscos, plano de domínio, dependências e mapa de testes. Não conclui o Evolution nem altera os PASS anteriores. Próximo passo deliberadamente **não executado**: revisão do diagnóstico pelo usuário antes de EV-GATE 1. Nenhum código, schema, migration, teste de produto, dependência ou configuração foi editado nesta auditoria.
