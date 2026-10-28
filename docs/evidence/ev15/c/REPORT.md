# Nodus EV15-C — relatório de conclusão

EV15-C: **PASS no escopo autorizado**. EV15 permanece OPEN. History captura explicitamente texto local, mantém o histórico imutável e deriva um novo contexto separado. EV15-D não foi iniciado. EV14 permanece OPEN / BLOCKED_BY_BENCHMARK_ENVIRONMENT; 498 arquivos do freeze conservam seus hashes.

## Entrega e decisões

History foi integrado à navegação com busca literal, filtros de projeto/origem/provider/pin, lista cronológica paginada, leitura do conteúdo, pin/unpin, importação explícita e seleção total ou parcial. A seleção vira Source, Handoff local ou Preview de novo contexto. O usuário pode copiar esse contexto e abrir uma nova conversa; não há retomada inventada de sessão oficial.

Captura global começa Off. Ask pergunta antes de arquivar uma ação local elegível; Always salva essas ações após opt-in. Ações elegíveis são Use as Source/Add to Handoff no trecho colado em Conversation. Editar rascunho e visitar páginas externas não arquiva conteúdo. Save to History e importação são explícitos e funcionam com Off.

A migração é aditiva no SQLite existente. Texto histórico e proveniência são imutáveis, com SHA-256 de conteúdo e registro, verificação na leitura e trigger contra edição. Pin altera somente metadados com auditoria. CRLF/CR viram LF; espaços, Markdown, código e Unicode são preservados. Limite de 2 MB UTF-8; seleção por offsets UTF-16 sem cortar pares Unicode. Retry usa a mesma identidade da captura, sem duplicar um commit já confirmado.

Source e Handoff carregam CAPTURED_TRANSCRIPT_SELECTION e hashes/intervalo/proveniência. Source verifica o arquivo histórico durante criação e compilação. Corrupção, ausência ou projeto incorreto bloqueiam a derivação; Handoff já criado permanece intacto. O histórico raw fica exato no dispositivo; a redação de segredos existente atua somente no contexto derivado.

Os provedores continuam no navegador externo. Autenticação UNKNOWN, ID remoto null/UNAVAILABLE, sem leitura de DOM/cookies/histórico ou sincronização. CLI/runtime têm slots de modelo e rejeitam captura não suportada; integração real fica para D. Não foram inventadas relações com files/run/commit.

Capturas são retidas, sem API de exclusão/edição. History não entra nos bundles .nodus existentes; a UI informa isso e orienta cópia/importação explícita para transferência de texto. O binário instalado e os dist congelados foram preservados: a execução usou um build completo separado com perfis e bancos de teste isolados.

## Execução real e limites da evidência

Fluxo 1: resposta fornecida pelo usuário após cópia no ChatGPT, 2063 caracteres, hash 521ddd685c1357d627b53963c40f1485a3da9e8547bc86ed78f5b86c9f4bbd0a. Houve lançamento real do ChatGPT pelo sistema operacional, captura por paste explícito, reinício do Electron, busca/leitura, seleção parcial, Source/Handoff e novo contexto com histórico intacto. A resposta já havia sido copiada pelo humano antes desse lançamento automatizado; não se afirma geração/autenticação automatizada. O texto completo e o banco local ficaram fora do Git.

Fluxo 2: Conversation local e importação de Markdown sintético com português, bloco de código e Unicode; captura/reinício/pin/busca/filtros/seleção/Preview. Off, Ask aceitar/recusar/Escape, Always e revogação exercitados na UI real.

Recuperação: encerramento abrupto após commit preservou exatamente uma captura; requisição repetida foi idempotente. Fechamento com importação editada antes de Save não criou captura. Um processo SQLite isolado foi interrompido dentro de transação não confirmada e o restart fez rollback. Não se afirma interrupção no meio de uma chamada IPC. Conteúdo corrompido/ausente bloqueou Source/Continue de forma visível, preservando Handoff histórico.

Acessibilidade: rótulos, Tab/Shift+Tab, Enter, Escape, retorno de foco do Ask, mouse real em 960px e zoom 125%, reduced motion. Screenshots sintéticos revisados em Pure Light, Graphite e True Black, incluindo leitura em janela estreita. Isto não é certificação completa de WCAG ou leitor de tela.

Observação diagnóstica: 100 entradas de fixture, 30 resumos por página, transcript de 564027 caracteres aberto sob demanda. Nesta execução: seed 225ms, busca 48ms, abertura 464ms. Não são metas contratuais, médias de benchmark nem substituição de EV14. Build manteve o aviso já existente de chunk >500kB.

## Resultado dos checks

- Matriz C: **18 selecionados, 15 executados/PASS, 3 NOT_APPLICABLE, 0 FAIL/BLOCKED/NOT_RUN**. Autoridade original de 217 casos preservada. As três N/A são execução CLI Codex, execução CLI Claude Code e relações verificadas run/commit inexistentes nos caminhos C.
- Contratos/regressão: **45 PASS / 10 arquivos**, resultado mais recente de archive substitui sua execução anterior, sem dupla contagem.
- Produto nativo: **39 checks PASS**, em quatro lanes; erros de página 0 nas lanes finais.
- Typecheck Electron/renderer, lint dos arquivos TS alterados/novos e build completo separado: PASS.
- 14 auditorias: PASS_SCOPED; **0 Critical e 0 Important pendentes**. Quatro problemas Important foram corrigidos e repetidos: sobreposição no Focus, Inspector oculto impondo inert em History, lista estreita colapsada e foco/Escape do prompt aninhado.
- Secret check e publicação: ver STATUS.json final de entrega; esse checkpoint registra o estado anterior à sua própria publicação para evitar identidade circular.

| Caso | Resultado | Escopo e evidência |
| --- | --- | --- |
| EV15-HIS-001 | PASS | Native empty view, literal search, open, project/source/provider/pinned filters and bounded chronological pages. Unit tests additionally isolate different projects. |
| EV15-HIS-002 | PASS | Scoped source model: ChatGPT/Claude/Gemini explicit pasted captures, Nodus Conversation and Manual Import; enum slots for three CLI/runtime kinds reject unsupported capture. No claim of seven live integrations. Human ChatGPT + native local/paste/file paths exercised; remaining web labels contract tested. |
| EV15-HIS-003 | PASS | Fresh SQLite Off; node creation and draft editing do not archive. Explicit Save/import still work. Actual Source event under Off produces no capture. |
| EV15-HIS-004 | PASS | Ask accepts once, decline/Escape stores nothing; visible policy/status. Native keyboard Tab/reverse Tab/Escape returns to Focus after nested-dialog repair. |
| EV15-HIS-005 | PASS | Explicit global Always setting saves one eligible Source/Handoff action; revoked Off persists across navigation/restart and stops captures. |
| EV15-HIS-006 | PASS | LF canonical raw text, whitespace/code/Unicode preserved; content and immutable record SHA-256 verified on read. Trigger blocks historical writes. Pin has a separate metadata version/audit. |
| EV15-HIS-007 | PASS | Exact whole/subset UTF-16 range with end exclusive and surrogate boundary checks; separately compiled CAPTURED_TRANSCRIPT_SELECTION + instruction, local Preview/copy. Original hash unchanged, no session launched/resumed. |
| EV15-HIS-008 | NOT_APPLICABLE | NOT_APPLICABLE in C: actual Codex CLI continuation/execution belongs to EV15-D; C provides the new context Preview/copy under HIS-007 and reports official ID unavailable. No official resume implemented. |
| EV15-HIS-009 | NOT_APPLICABLE | NOT_APPLICABLE in C: actual Claude Code CLI continuation/execution belongs to EV15-D; C provides the new context Preview/copy under HIS-007 and reports official ID unavailable. No official resume implemented. |
| EV15-HIS-010 | PASS | Native subset creates Source and local immutable Handoff; capture/range/hash provenance retained. Refresh/compile verifies backing archive and rejects forged, corrupt or missing provenance. No dispatch. |
| EV15-HIS-011 | PASS | Native pin/unpin/search plus SQLite metadata audit; content/record hash unchanged. Related files are not supplied by these capture paths and are omitted, never inferred. |
| EV15-HIS-012 | NOT_APPLICABLE | NOT_APPLICABLE: supported explicit capture paths provide no verified run/commit associations. Those fields are omitted; no fabricated links or CLI telemetry added. |
| EV15-HIS-013 | PASS | Foreign-project lookup rejected; damaged/missing record blocks Source compilation visibly. Existing Handoff serialization is preserved. Damage introduced only into isolated synthetic test database. |
| EV15-HIS-014 | PASS | Human and synthetic local captures persist after actual Electron restart, along with policy/pin metadata; durable commit survives abrupt app exit. |
| EV15-HIS-015 | PASS | Existing .nodus artifact policy excludes History; contract export test and visible portability disclosure. Raw archive stays exact locally; derived context uses existing secret redaction. No archive DB, human transcript or credentials committed. |
| EV15-C-MIG-001 | PASS | Old-shaped project survives migration; conflicting table rolls back only new migration, no phantom marker, repair/retry idempotent. |
| EV15-C-REC-001 | PASS | Native durable exit/retry keeps exactly one capture; staged UI close no phantom; isolated SQLite child killed before COMMIT rolls back. |
| EV15-C-SCALE-001 | PASS | 100 synthetic captures through bounded IPC; metadata-only 30-row UI pages; 564027-character record opened/scrolled/selected; malformed Unicode, NUL and 2MB bounds refused. |

## Evidências e reprodução

Arquitetura: ARCHITECTURE.md. Resultados: UNIT_RESULTS.json e NATIVE_RESULTS.json. Auditorias/finding: AUDITS.json e FINDINGS.json. Tentativas e distinção entre falha de harness e bug real: ATTEMPTS.md. Capturas revisadas: screenshots/. Procedimento e scripts nativos de host: REPRODUCTION.md e harness/. STATUS.json contém todos os campos solicitados no §57; a cópia de entrega é atualizada depois do commit/push com identidades reais.

Nenhum arquivo EV14/B foi modificado, nenhuma série formal executada, nenhuma captura humana completa versionada. Os 50 arquivos raw EV14 preexistentes não rastreados foram preservados e excluídos do checkpoint.

Próximo escopo recomendado, somente mediante instrução futura: EV15-D para interfaces oficiais CLI, criação real de sessão com contexto selecionado e relações verificadas de run/files. **STOP: EV15-D NOT_STARTED.**
