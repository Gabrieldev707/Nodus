# NODUS — evolução integrada após EV15-C

Data: 2026-10-04. Checkout: `C:\Users\dluxa\Documents\Codex\Nodus`.

**OVERALL_STATUS: BLOCKED.** A implementação local passou nos testes e nos dogfoods com executores reais. A evolução completa ainda não passou pela autenticação dos três provedores, assistência opcional/integrações e lint global. Não houve commit nem push. EV15-C continua concluído; EV15-D não foi iniciado.

## Relatório exigido

| Campo | Resultado / limite de evidência |
| --- | --- |
| OVERALL_STATUS | BLOCKED — authorized local implementation and native loop PASS; full provider/model qualification and repository-wide lint gate are unresolved. |
| CURRENT_COMMIT | 256f0a8791baa4e803e11b86d4d2c31e57a8dd9a |
| PHASES_COMPLETED | {"completed":[1,4,6,7,8,9,12,13],"partial":[2,3,5,11,14],"blocked":[10],"note":"Internal phases from section 93, not a new EV. Provider surfaces exist but authenticated workflows are unqualified; manual research works, remote research/connectors do not."} |
| CONVERSATION_PROVIDER_STATUS | PARTIAL — existing Conversation card/Focus extended by managed isolated WebContentsView; no second Conversation UI and no remote execution bridge. |
| CHATGPT_STATUS | PARTIAL — native public page rendered; auth UNKNOWN, remoteSessionId null; authenticated chat/restart BLOCKED without human sign-in. |
| CLAUDE_STATUS | BLOCKED for authenticated workflow — native public surface reached a security/captcha challenge. No challenge bypass. Auth UNKNOWN, remoteSessionId null. |
| GEMINI_STATUS | BLOCKED for authenticated workflow — public load event completed but native capture remained blank. Google embedded authentication unsupported; no success inferred. |
| PROVIDER_FEASIBILITY_MATRIX | {"chatgpt":{"publicPage":"RENDERED","authentication":"UNKNOWN","authenticatedRestart":"NOT_TESTED","chat":"BLOCKED"},"claude":{"publicPage":"SECURITY_CHALLENGE","authentication":"UNKNOWN","authenticatedRestart":"NOT_TESTED","chat":"BLOCKED"},"gemini":{"publicPage":"BLANK_AFTER_LOAD","authentication":"UNKNOWN","authenticatedRestart":"NOT_TESTED","chat":"BLOCKED"}} |
| AUTH_GATEWAY_STATUS | PARTIAL — Connect requires explicit Continue; no native surface exists before confirmation. Popup/Google auth uses truthful unsupported/external state. Browser login is not transferred. |
| PROVIDER_PARTITION_ISOLATION | PASS — persist:nodus-provider-<provider>, one leased surface; selected partition reset left synthetic cookies in the other two partitions intact. |
| EXTERNAL_BROWSER_FALLBACK | PRESERVED — EV15-B browser launcher and explicit copy/paste remain available. No session-cookie import. |
| HISTORY_INTEGRATION | PASS — existing immutable EV15-C archive service, imports, hashes and Handoff infrastructure extended. Historical evidence untouched. |
| CAPTURE_STATUS | PASS local explicit selection and Run Result capture. Existing OFF/ASK/ALWAYS contracts preserved; automatic remote scraping unavailable. |
| MEMORY_IMPORT_STATUS | PRESERVED — existing explicit EV15-C import path and source provenance; no silent provider history synchronization or remote-account import. |
| ACCOUNTS_STATUS | PARTIAL — AI Accounts browser state displayed separately from data integrations; authentication remains unknown. No account secrets stored. |
| INTEGRATIONS_STATUS | PARTIAL capability contracts and truthful blocked cards; MANUAL_SOURCES available. Google/GitHub/search connectors are not implemented or claimed available. |
| GOOGLE_CAPABILITY_STATUS | BLOCKED — no configured official OAuth connector for DRIVE_READ/DRIVE_SEARCH/CALENDAR_READ/MAIL_READ/MAIL_SEARCH. No broad Google access inferred from login. |
| LIBRARY_STATUS | PASS — Discover, Blueprints, Recipes, Favorites, My Library; search/category, immutable built-ins, duplicate/delete user definitions, new metadata versions, lightweight SVG previews. |
| BUILT_IN_BLUEPRINTS | ["Product Discovery","Web App — Idea to Build","Feature Development","Bug Investigation","Research","Market Research","Competitor Analysis","UX Research","Architecture Design","Security Review","Codebase Onboarding","Refactor","API Development","Release Preparation","Existing System / Project Investigation"] |
| RECIPE_STATUS | PASS — eight typed versioned specializations using only six primitives: discussion, requirements, research, architecture, files, execution, validation, review; logical I/O and capabilities validated. |
| PATH_STATUS | PASS — additive transactional insertion, origin/version retention, editable name/color/status, structural save as Blueprint, duplication through Draft, sections, restart and visible membership after Undo/Redo. |
| PATH_FOCUS_STATUS | PASS — fit selected Path, dim unrelated content without deletion; use existing Canvas focus/navigation. Shared-node graph membership is not introduced. |
| EDGE_SEMANTICS_STATUS | PASS — PROGRESSION/CONTEXT/EVIDENCE/REFERENCE/VALIDATION/DEPENDENCY; color conveys Path identity, markers/styles/labels convey relationship. No edge dispatches execution. |
| AUTO_LAYOUT_STATUS | PASS for supported DAGs up to 100 nodes/400 connections — topological layers, deterministic size-aware geometry, cycle/incompatible I/O rejection; no new layout dependency or XYFlow replacement. |
| START_BUILDER_STATUS | PASS deterministic flow — idea/Library/manual start, goal/region/research, Back/Reset/Preview/Apply, strict capability validation and durable previewed Draft. Canvas unchanged before Apply. |
| DETERMINISTIC_BUILDER_STATUS | PASS — offline catalog selection/composition; 50 PT/EN intent fixtures plus strict validation. This is not a live LLM benchmark. |
| LLM_BUILDER_STATUS | BLOCKED — proposal abstraction/schema and manual JSON review implemented; no outbound sender, secret vault, live evaluation, timeout/rate-limit tests or automatic model selection. |
| NEMOTRON_STATUS | BLOCKED — NVIDIA NIM/OpenRouter candidate documentation verified; zero model requests sent. Pending specific payload/destination authorization rejected by automatic approval review. |
| GPT_OSS_STATUS | BLOCKED — local/remote configuration contract only. No configured backend or live Nemotron/GPT-OSS comparison; no recommendation or ranking inferred. |
| RESEARCH_STATUS | PARTIAL — explicit manual Sources and Findings UI, optional research step in Draft; no automated web-search or connector data read. |
| RESEARCH_PROVENANCE_STATUS | PASS manual scope — OBSERVED requires chosen Source IDs; INFERRED/OPEN_QUESTION distinguished; source ID/type/URL/capture time/hash/trust appended to a version-guarded existing Note. |
| CONVERSATION_TO_HANDOFF_STATUS | PASS — explicit excerpt plus chosen Source IDs become a READY immutable Handoff; preparing starts no executor. |
| CONTEXT_COMPILER_STATUS | PASS — exact saved ContextSnapshot and selected-source hash manifest shown before Run; unselected sources excluded; project/ownership validated. |
| EXECUTION_TARGETS | {"codex":"AVAILABLE — actual official CLI used","claudeCode":"UNAVAILABLE — not found on PATH","terminal":"AVAILABLE — real PTY runs","geminiCli":"UNAVAILABLE — not found on PATH","api":"UNCONFIGURED — no live API executor qualification"} |
| CODEX_STATUS | PASS bounded native review — official Codex 0.159.0 exec --ephemeral --json, read-only sandbox and deny approval mode; explicit Core ASK; completed real synthetic project review. Adapter does not support resume. |
| CLAUDE_CODE_STATUS | BLOCKED qualification — official CLI absent; displayed Unavailable, no mock completion or installation/auth assumption. |
| TERMINAL_STATUS | PASS — two real shell/PTY runs reached COMPLETED; greenfield artifact creation and existing-system node:test command observed. |
| EXECUTION_PREVIEW_STATUS | PASS — exact immutable payload, excluded sources, instruction/executor/profile/sandbox/permission choice; separate human Run. Profile/version/TTL rechecked after awaited permission; double dispatch guarded. |
| STRUCTURED_RESULT_STATUS | PASS observed scope — actual status/executor/run/result/Handoff IDs, logs and changed-files/diff where observed; unknown tests/commit not inferred from prose. |
| RESULT_TO_CONVERSATION_STATUS | PASS — explicit local Add Result dialog, actual executor provenance, cross-project rejection, idempotent RUN_RESULT source, selected=false, remoteSessionId=null; no automatic provider message. |
| DOGFOOD_GREENFIELD | LOCAL PASS — fresh bike-store project with Fortaleza intent, Builder Path, History/Handoff/Preview/Run, actual catalog.json creation, observed local Result and restart. Full authenticated-provider discussion and production store build remain BLOCKED; not claimed complete. |
| DOGFOOD_EXISTING_PROJECT | LOCAL PASS — synthetic sum.cjs/sum.test.cjs system, Existing System Blueprint, explicit Handoff and real test command, code preserved, local Result, restart; separate official Codex read-only review completed. Provider-auth discussion BLOCKED. |
| TESTS | {"status":"PASS split runners","product":{"total":451,"passed":448,"failed":0,"pending":3},"vitestHarness":{"passed":72,"failed":0},"nodeTestHarness":{"passed":253,"failed":0},"passedAssertions":773,"note":"Root Vitest command also discovers 34 node:test files as empty Vitest suites; split official runners pass. Historical root runner mismatch retained, not hidden."} |
| TYPECHECK | PASS — seven package TypeScript builds plus final Electron and renderer noEmit checks; output/buildinfo isolated outside frozen paths. |
| LINT | PARTIAL — 305 product files 0 errors/0 warnings; new evidence harnesses 0 errors. Full root command BLOCKED: 1441 temporary-config parsing errors; isolated root configuration still shows 186 errors in 17 unchanged historical files. |
| BUILD | PASS — seven packages + Electron/preload + Vite full build in isolated work/runtime; frozen installed dist/config untouched. Main renderer chunk 833.54 KB (243.76 KB gzip), warning recorded. |
| E2E | LOCAL native PASS, full integrated authenticated-provider E2E BLOCKED. Native Playwright launches actual Electron, SQLite, WCV and PTY; no desktop mocks claimed as complete product qualification. |
| NATIVE_CHECKS | PASS tested scope — Library/Builder/Paths, 100-node scale smoke, three themes, keyboard modal focus/Escape, provider gate/isolation/lifecycle/reset, Shell/Codex Handoff/Result and restart. Captures/results archived. |
| MIGRATIONS | PASS — additive 0012_post_ev15_c_library; real SQLite first-open/reopen and existing-project preservation, immutable version trigger, transaction rollback fault injection. Prior migrations unchanged. |
| ACCESSIBILITY | PARTIAL qualification — existing controls/labels/dialogs retained; native keyboard focus/Tab/Escape verified; semantic labels supplement color. Complete WCAG/screen-reader and narrow-device audit not certified. |
| THEMES | PASS native Pure Light, Graphite and True Black Library/Path captures inspected. Uses existing palette/tokens plus five Path color identities. |
| SECURITY_AUDIT | PASS implemented local boundary checks; no Critical found. Trusted-main-frame scoped IPC, strict schemas, sandboxed remote WCV with no preload/Node/bridge, denied permissions/popup/download, explicit context/permission/Run, no credential/cookie transfer. External assistance security approval remains BLOCKED. |
| SPEC_AUDIT | PARTIAL — six primitives/History/permissions/execution contracts preserved; approved optional model/research/connector and authenticated provider capabilities remain explicitly BLOCKED, not removed or faked. |
| ENGINEERING_AUDIT | PASS scoped source review and fault tests; additive service/IPC/persistence integration, no duplicate History, no new execution engine, no dependency or frozen config change. Full version gate BLOCKED by historical lint/test harness discovery and capability qualification. |
| UX_AUDIT | PASS tested existing desktop loop; Focus-to-Run visibility and inline permission deadlock fixed during dogfood. Library metadata editing and draft restoration verified. Full provider login UX unqualified. |
| PERFORMANCE_AUDIT | PASS bounded smoke only — 100-node Draft 11.8 ms, Apply 35.7 ms, Focus 51 ms in one native sample; SVG cards, viewport culling and one WCV lease. No statistical benchmark/re-certification of EV14. |
| SECRET_SCAN | PASS bounded pattern scan plus source/evidence review; no token/private-key pattern detection in changed/new text. Private profiles, SQLite, CLI auth/config/log files deliberately not copied. Not a claim about every possible secret format. |
| NEW_FAILURES | No unresolved assertion/typecheck/product-lint/build/native local-loop failure. Intermediate fixture/viewport failures and modal ASK/Focus issues corrected and rerun; authenticated provider and model/connector gates remain unresolved capabilities. |
| KNOWN_HISTORICAL_FAILURES | Root ESLint historical globals/unused variables and pre-existing .tmp nested-config ambiguity; root Vitest misdiscovers node:test harnesses; PTY child AttachConsole warnings with passing assertions and real native runs. No frozen evidence rewritten to obtain a green command. |
| SPEC_DEVIATIONS | ["Documented approved embedded WCV extension while preserving EV15-B fallback.","Documented optional Composer proposal abstraction; implemented validation/manual proposals only because outbound send approval is blocked.","Research uses explicit manual Sources; automated search/data connectors blocked.","Full authenticated dogfoods unavailable; local synthetic real-executor dogfoods recorded separately."] |
| OPEN_CRITICAL | [] |
| OPEN_IMPORTANT | ["Full ChatGPT/Claude/Gemini authenticated chat/restart qualification requires legitimate human sign-in and provider support; Claude security challenge and Gemini blank content remain unresolved.","Automatic approval review rejected optional NVIDIA/OpenRouter sender: project intent/answers/Library payload could expose sensitive information; specific authorization remains pending. Sender and OS credential vault were not applied.","Nemotron/GPT-OSS live comparison, configured backend, API handling and explicit research/search/Google/GitHub connector authorization/implementation are incomplete.","Full repository lint gate is red in untouched historical files/config copies. Frozen EV14 and EV15-C evidence must remain intact; no commit/push under section 105.","Full end-to-end provider discussion + implementation dogfood and complete accessibility qualification cannot be claimed from the bounded local native fixtures."] |
| OPEN_POLISH | ["Main Vite chunk exceeds 500 KB; focused future code splitting may help.","Builder persists a Draft at Preview; text entered before first Preview is not durable.","100-node linear Path needs zoom/navigation; fit-at-minimum-zoom overview renders a virtualized subset.","User definition graph editing is achieved through editable Canvas and Save as Blueprint; Library version editor covers metadata, not a second full graph editor.","Blueprint compare/upgrade and shared-node membership are future capabilities; old instantiated versions remain unchanged."] |
| FILES_CHANGED | See FILES_CHANGED.json; excludes pre-existing untracked EV14 evidence from this change set. |
| MIGRATIONS_ADDED | ["0012_post_ev15_c_library: library_blueprints, library_favorites, builder_drafts, library_paths, indexes and immutable-version trigger"] |
| COMMIT | NOT_CREATED — user section 105 version gate is not fully green; source and evidence preserved. |
| PUSH_RESULT | NOT_ATTEMPTED — no force push, no remote branch mutation. |
| BRANCH | codex/ev14-full-regression-product-audit |
| UPSTREAM | origin/codex/ev14-full-regression-product-audit |
| WORKTREE_STATUS | DIRTY with scoped product changes/new evidence plus pre-existing untracked EV14 evidence; all preserved. Reviewable build is isolated, not installed over frozen dist. |
| AHEAD_BEHIND | 0/0 |

## O que pode ser usado e revisado agora

Library oferece 15 Blueprints e oito Recipes sobre as seis primitivas existentes. Start Builder cria um Draft local, valida composição/capacidades, mostra Preview e só altera Canvas após Apply. Paths preservam a versão de origem e possuem nome, cor, status, seções e Focus; salvar um Path como Blueprint exclui conteúdo privado e gera uma definição estrutural validada. Alterar metadados de uma definição cria uma nova versão, sem migrar Paths existentes.

Conversation aceita uma seleção explícita e Sources escolhidos, prepara um Handoff imutável e abre o Preview do executor. Escolha de executor/perfil, payload compilado e permissões são visíveis; Run é uma ação separada. Result observa o executor real e volta como conteúdo local por uma segunda ação explícita. Isso não envia automaticamente uma mensagem ao provedor nem seleciona o Result para outro Handoff.

O build para revisão está em `C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/runtime/desktop`. Os testes usam perfis e bancos sintéticos isolados. O dist original protegido pelo freeze não foi substituído. Não execute os harnesses contra banco/perfil pessoal: eles criam fixtures, capturas, Sources e projetos de teste.

Para abrir manualmente uma revisão isolada, use [launch-preview.ps1](C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/launch-preview.ps1). O script cria workspace, banco e perfil próprios em work/review-preview; não inicia um executor. Sua sintaxe e a existência do entrypoint compilado foram conferidas. O launcher interativo não foi executado automaticamente.

## Arquitetura e fronteiras

- **Provider Adapter/Auth Gateway:** o renderer passa IDs conhecidos, UUID de proprietário e bounds validados por IPC de frame principal confiável. O main process cria uma única WebContentsView com partição própria por provedor, sandbox/contextIsolation ativos e sem Node ou preload. Permissões, downloads e janelas arbitrárias são negados; hosts permitidos e geração da lease controlam navegação/crash/cleanup. Bounds seguem Resize/scroll e a superfície fica oculta sob modais locais. Nenhum DOM remoto é usado para extrair conversa, sessão, cookies ou autenticação.
- **Autenticação:** Continue abre a superfície; OPEN não significa CONNECTED. Estado de autenticação é UNKNOWN e remoteSessionId é null. Não há transferência de login do navegador. Google OAuth proíbe user agents incorporados controlados pelo desenvolvedor; usa-se fallback externo sem afirmar que a sessão voltou ao aplicativo. [Política oficial Google OAuth](https://developers.google.com/identity/protocols/oauth2/policies).
- **History/Memory:** a extensão usa ArchiveService, Sources, hashes e Handoff de EV15-C. Seleção local tem proveniência explícita; importar é uma ação do usuário. Histórico remoto não é sincronizado ou raspado. OFF/ASK/ALWAYS mantêm seus contratos; os testes de regressão exercitam os serviços existentes.
- **Accounts versus Integrations:** abrir ChatGPT/Claude/Gemini e autorizar Drive/Calendar/Mail/GitHub são atos distintos. Capabilities são declaradas por nome; só MANUAL_SOURCES está disponível nesta implementação. Cartões BLOCKED exibem requisitos reais, sem alegar um conector instalado ou autorização ampla por login.
- **Library/Core/SQLite:** Zod estrito valida Recipe, Blueprint, Draft e Path; serviços Core conferem ownership e versão do Canvas. Migration 0012 é aditiva. Apply insere documento/nodes/connections/configuração/Path/draft na mesma transação; falha injetada prova rollback. Definições têm versão imutável; Undo/Redo usa o documento existente e projeta membership visível, sem apagar origem histórica.
- **Composer/Researcher/Executor:** Composer só propõe estrutura validada; JSON manual não pode inventar Recipe/primitive/executor nem executar. Researcher manual referencia Sources selecionados e registra OBSERVED/INFERRED/OPEN_QUESTION em Note. Executor usa StructuredRunService, RunService, PermissionService e adaptadores oficiais existentes. Nenhuma aresta inicia processo.
- **Handoff/Preview:** identidade do projeto e origem, instruction, destination/profile e ContextSnapshot persistido com selected Source IDs/hash manifest passam pelos contratos existentes. Preview não lê silenciosamente todos os arquivos nem cria processo. Start consome o Preview, verifica TTL/adapter/perfil e repete verificação após uma decisão ASK; expiração ou mudança de perfil impede dispatch.
- **Result:** guarda origem/run/Handoff/executor/status e evidência observada; não transforma prose do agente em sucesso de testes/commit. Add Result valida Conversation/projeto, reutiliza captura existente, cria Source RUN_RESULT idempotente e deixa selected=false. O retorno é local, não uma resposta remota.
- **Segredos:** não houve implementação nem escrita de credenciais do Builder. Perfis Electron, cookies, bancos SQLite, configs/auth de CLI e logs privados ficaram fora do pacote de evidências. Código remoto não recebe bridge, sistema de arquivos ou execução. [Segurança oficial do Electron](https://www.electronjs.org/docs/latest/tutorial/security), [WebContentsView](https://www.electronjs.org/docs/latest/api/web-contents-view).

## Matriz de provedores nativos

| Provedor | Observação real | Login/chat/restart autenticado | Alternativa preservada |
| --- | --- | --- | --- |
| ChatGPT | Homepage pública renderizada em captura da WebContentsView | UNKNOWN / BLOCKED; nenhum login humano usado | EV15-B browser + captura explícita |
| Claude | Challenge/captcha de segurança em superfície nativa | BLOCKED; nenhum bypass | EV15-B browser + captura explícita |
| Gemini | Evento de load completo, captura da superfície vazia | BLOCKED; Google embedded auth não suportado | EV15-B browser + captura explícita |

Os testes confirmaram a existência/bounds/configuração das três superfícies, não apenas DOM local. Uma captura Playwright da janela principal não inclui a WebContentsView filha; por isso foram guardadas também capturas da superfície remota. A matriz mais recente supersede o spike inicial do IMPLEMENTATION_MAP: ChatGPT inicialmente apresentou UnknownVizError de captura, mas a captura nativa final funcionou; Claude/Gemini continuam sem qualificação de conteúdo autenticado.

## Validação executada

| Verificação | Evidência | Resultado |
| --- | --- | --- |
| Produto Vitest (packages, renderer, Electron) | checks/product-tests.json | 448 PASS, 3 pending, 0 falhas, 451 total |
| Harnesses escritos para Vitest | checks/vitest-harness-tests.json | 72 PASS |
| Harnesses escritos para node:test | checks/node-harness-tests.tap | 253 PASS |
| Typecheck renderer/Electron + sete packages | checks/typecheck-*.log e checks/build.log | PASS; logs vazios de tsc indicam saída 0, registrada nesta execução |
| Lint produto | checks/product-lint.json | 305 arquivos, 0 erros/avisos |
| Lint novos harnesses | comando da reprodução abaixo | PASS após declarar apenas globais efetivamente usados |
| Lint repositório inteiro | checks/historical-lint.json | BLOCKED; 17 arquivos históricos intactos com 186 erros mesmo após resolver ambiguidade temporária |
| Build completo isolado | checks/build.log | PASS; warning de bundle 833.54 KB |
| Library/Builder/Paths UI | checks/native-library.json | PASS, incluindo Preview sem mutação e Apply explícito |
| Versionamento/drafts/100-node Path | checks/native-library-closure.json | PASS; medições de smoke, não benchmark estatístico |
| Execução oficial Codex | checks/native-codex.json | PASS; review read-only real e retorno com executor codex |
| Temas/gateway/WCV/partições/teclado | checks/native-quality.json | PASS no escopo local; login/chat seguem BLOCKED |
| Dois dogfoods/restart em banco novo | checks/native-dogfood.json | PASS local; ownership do Result verificado |
| Freeze/segredos/Git | checks/final-audit.json | 498 hashes EV14 conferidos; diferenças 0; scan limitado explicado |

O comando raiz Vitest mistura 34 arquivos node:test com suites Vitest, gerando "No test suite found" já presente no baseline. Esses scripts foram executados com o runner correto; nenhuma falha de assertion foi escondida. O lint raiz também encontra configs copiadas em .tmp/v3-eol-GQr4bR, que existem desde 2026-10-03, e não foram removidas. A configuração de validação externa apenas fixa tsconfigRootDir e exclui essa área temporária; o resultado global continua vermelho em históricos EV12/EV15-C. Essa separação permite auditar a mudança sem declarar um gate completo verde.

Os testes novos cobrem rollback de transação, versão/draft/restart, capability/ID/I-O/ciclo, Sources não escolhidos excluídos, ownership cruzado, Result idempotente, IPC de remetente não confiável, Origin/partição e expiração/mudança de perfil durante ASK. O dogfood encontrou e corrigiu Focus cobrindo o Run workspace e ASK inacessível no modal de Preview. O teste final usa banco/profile/workspaces novos; fixtures anteriores com 100 nós e preferências de outro projeto não são a prova final do loop.

A prova final reforçada está em checks/native-dogfood.json: ambos os projetos configuraram Preview/Apply pela UI do Builder, usaram a Conversation pertencente ao novo Path e conferiram literalmente trecho/instrução do Preview antes de Run. O novo conjunto de lint de produto mais harnesses está em checks/product-and-harness-lint.json, sem erros/avisos. A última auditoria de freeze/segredos conferiu 498 hashes e 108 arquivos de texto/código/evidência da mudança, sem divergências ou deteções nos padrões descritos.

## Dogfoods e limites

**Greenfield:** intenção de loja de bicicletas em Fortaleza, Blueprint Web App configurado pela UI, Preview/Apply, seleção explícita da Conversation pertencente ao Path recém-criado salva em History, Handoff/Preview/Run Terminal real e catálogo JSON criado no workspace sintético. O harness final confere literalmente trecho e instrução no Preview. Result observável retornou à Conversation local e permaneceu após restart. Não é uma alegação de loja de produção pronta ou de discussão autenticada com ChatGPT.

**Sistema existente:** sum.cjs + sum.test.cjs, Blueprint Existing System / Project Investigation configurado pela UI, Conversation do novo Path, seleção/Handoff/Preview literal, comando real node --test, módulos preservados e Result local persistente. Separadamente, o Codex oficial instalado executou review read-only real dos dois arquivos e encerrou COMPLETED; o Result retornou com executorId=codex. Claude Code/Gemini CLI não foram encontrados e foram mostrados Unavailable. O adaptador Codex continua sem resume integrado; novo Handoff não é retomada remota de sessão.

O cenário completo aprovado, incluindo discussão real autenticada num provedor, permanece BLOCKED. Não foi feita inferência de autenticação pela carga da página nem usado login/credenciais pessoais sem ação legítima do usuário.

## Auditorias e findings abertos

**Critical:** nenhum novo Critical identificado no código implementado e nos testes de fronteira. Isso não certifica os componentes remotos ainda bloqueados.

**Important:** autenticação/retomada/conversa dos três providers não qualificadas; sender/credenciais/eval de Nemotron/GPT-OSS bloqueados; pesquisa automática e conectores Google/GitHub sem implementação/autorização configurada; lint global histórico vermelho; dogfood completo autenticado e qualificação completa de acessibilidade pendentes. Estes findings impedem fechamento da evolução e versionamento sob a seção 105.

**Polish/limites:** draft digitado antes de Preview não persiste; editor de versão na Library modifica metadados, enquanto composição visual ocorre no Canvas e Save as Blueprint; viewport mínimo mostra parte de cadeia linear de 100 nós (o documento conserva todos); bundle principal grande; compare/upgrade/shared nodes não adicionados. Qualificação narrow/screen reader não é alegada. As três paletas, semântica além de cor e teclado modal foram verificados em desktop nativo.

**Desempenho:** smoke único de Path 100 nodes/99 edges: Draft 11.8 ms, Apply 35.7 ms, Focus 51 ms. Cards usam SVG em vez de múltiplos React Flow; somente uma superfície remota fica leased. Não reabri a certificação EV14 e não extrapolei uma medição para benchmark de produção ou memória prolongada de login.

**Revisão automática de aprovação:** foi rejeitada uma implementação que enviaria intenção/answers/IDs Library a NVIDIA NIM/OpenRouter, por possível exposição de dados de projeto e ausência de autorização específica do payload/destinos. O patch foi rejeitado atomicamente e não foi aplicado. A pergunta de autorização específica está pendente no chat; nenhum sender/credencial foi implementado ou request enviado. Este bloqueio não foi contornado. [API oficial NVIDIA NIM](https://docs.api.nvidia.com/nim/reference/llm-apis); [candidato Nemotron consultado](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b). Não há ranking/custo/qualidade inferidos de documentação.

## Reprodução e arquivos

Harnesses de evidência estão em harness/. Os caminhos de runtime/output são explícitos e correspondem ao host desta execução. validation-build.mjs e validation-vite.config.mts emitem no workspace de validação; nenhum output congelado é sobrescrito. A sequência nativa pressupõe criação inicial com native-product.mjs; rode native-codex e native-quality antes de native-library-closure, que adiciona a fixture de escala. prepare-final-loop e native-loop-final criam/validam um banco novo independente para os dois dogfoods. Todos os fixtures são sintéticos; usar banco pessoal invalida o escopo.

Com Node 24 e dependências atuais já disponíveis:

```powershell
$nodePath = 'C:\Users\dluxa\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
Set-Location 'C:\Users\dluxa\Documents\Codex\Nodus'
& $nodePath node_modules/vitest/vitest.mjs run packages apps/desktop/src apps/desktop/electron --exclude '.tmp/**' --maxWorkers=2
& $nodePath node_modules/eslint/bin/eslint.js packages apps/desktop/src apps/desktop/electron docs/evidence/post-ev15-c/harness --config 'C:\Users\dluxa\Documents\Codex\Nodus\docs\evidence\post-ev15-c\harness\validation-eslint.config.mjs' --max-warnings=0
& $nodePath docs/evidence/post-ev15-c/harness/validation-build.mjs
& $nodePath docs/evidence/post-ev15-c/harness/validation-tests.mjs
$env:NODUS_VALIDATION_OUTPUT = 'C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/native-loop-replay'
& $nodePath docs/evidence/post-ev15-c/harness/prepare-final-loop.mjs
& $nodePath docs/evidence/post-ev15-c/harness/native-loop-final.mjs
```

Não foram copiadas databases, perfis, cookies, cache autenticado, saída privada de Codex ou arquivos de autenticação. Apenas sources dos harnesses próprios, resultados de testes, metadados seguros e capturas sintéticas/públicas. FILES_CHANGED.json lista paths desta evolução; pre-existing evidências EV14 não fazem parte do changeset.

## Versionamento e integridade

HEAD segue 256f0a8791baa4e803e11b86d4d2c31e57a8dd9a, branch codex/ev14-full-regression-product-audit, upstream origin/codex/ev14-full-regression-product-audit, ahead/behind 0/0. Source/evidence permanecem no checkout autorizado para revisão. Nenhum commit, push, force push, reset ou limpeza de evidências históricas foi feito. O freeze EV14 tem 498 hashes sem divergência. EV15-C permanece PASS histórico e EV15-D não foi iniciado.
