# Nodus — Human Product Review

Revisão local concluída com ajustes funcionais e visuais estreitos. A qualificação global permanece parcial: login/API real, barra de tarefas real, dimensionamento de textos longos em decisões e um teste CLI congelado não foram aprovados como PASS. Não houve redesign, novo sistema de execução ou EV16.

## Publicação

- HUMAN_PRODUCT_REVIEW_STATUS = PARTIAL (local polish qualified; open limitations documented)
- BASELINE_COMMIT = 2cb8f7570932fe3f41bfb1a1c417efbd6d2ce0ae
- FINAL_COMMIT = Publication commit containing this report (git log -1 --format=%H -- docs/evidence/human-product-review/REPORT.md); exact hash recorded in local PUBLICATION.json after commit
- BRANCH = codex/nodus-brand-integration
- PUSH_RESULT = Recorded after publication in local PUBLICATION.json; verify remote before relying on this checkpoint

## Resultado por superfície

| Campo | Resultado e limite |
| --- | --- |
| NAVIGATION_STATUS | PASS nas saídas locais exercitadas. Back, Close e Escape mantêm suas funções; sidebar de fundo fica inerte durante modal. |
| SETTINGS_STATUS | PASS. Root pesquisável, seções com retorno, self-link removido; largura nativa mínima suportada ~962 CSS px validada. O suposto dead-end de Escape não se reproduziu no baseline. |
| BUTTON_SYSTEM_STATUS | PASS nas superfícies representativas. Hierarquia existente preservada; ações Files compactas; Favorite ghost. |
| ICON_ALIGNMENT_STATUS | PASS visual representativo. Ícones oficiais dos provedores preservados; quatro controles Focus alinhados. |
| PLACEHOLDER_STATUS | PASS bounded. Padding/contraste coerentes; nenhum trap funcional de placeholder reproduzido. |
| MODAL_STATUS | PASS bounded. Famílias atuais mantidas, cabeçalho/retorno/scroll/foco/Escape exercitados. |
| GLOBAL_ALIGNMENT_STATUS | PASS bounded; não significa comparação pixel a pixel de todas as telas. |
| CANVAS_GRID_STATUS | PASS. Renderer opaco deixou de cobrir o papel; ponto com tamanho físico estável em zoom suportado e contraste por tema. |
| LIGHT_THEME_STATUS | PASS: #ffffff, selecionável e persistente. |
| GRAPHITE_THEME_STATUS | PASS: #181818, distinto de Black. |
| BLACK_THEME_STATUS | PASS: #000000, selecionável e persistente. |
| GLASS_MATERIAL_STATUS | PASS visual bounded. 10px blur somente em grupos flutuantes compactos; painéis densos opacos, fallback reduced-transparency. Desempenho não certificado. |
| TASKBAR_ICON_STATUS | UNQUALIFIED_ACTUAL_TASKBAR. Variante light aprovada selecionada; comparação 16/24/32/48 e recurso ICO nativo com sete frames verificados. Sem screenshot da barra real. |
| BRAND_PLACEHOLDER_STATUS | PASS auditado. Derivados já aprovados preservados, sem novo N/novo tracing/alteração geométrica. |
| CONVERSATION_STATUS | PASS local. Rascunho/manual, Sources e preparo Handoff permanecem explícitos; nova instrução padrão traduzida. Chat remoto ao vivo não qualificado. |
| FILES_STATUS | PASS. Ações de ~1369 px passaram a 111/97/151 px; abrir README não selecionou contexto; Add to Handoff foi separado e explícito. |
| TERMINAL_STATUS | PASS local PTY. Chrome graphite/cwd/status legíveis, texto “ação Ω” observado; exit normal. Backend PTY/xterm intacto. |
| DIAGRAM_STATUS | PARTIAL. Toolbar, diamond, wrap, seleção e undo exercitados. Texto longo em losango pequeno pode invadir bordas; redimensionamento manual existe. Nenhum layout histórico reescrito. |
| LIBRARY_STATUS | PASS fluxo existente: search -> preview -> configure -> Apply; provenance bug@1, cinco nós/quatro relações. |
| BUILDER_STATUS | PASS determinístico. Proposta revisável sem mutar Canvas; Apply explícito e cinco etapas sem sobreposição. |
| CONNECTIONS_STATUS | PARTIAL / truthful. Registry real preservado; páginas de provedor não equivalem a autenticação verificada. |
| GITHUB_STATUS | PARTIAL. Página própria com Git local atual/loading/unavailable; conta remota e operações remotas declaradas indisponíveis. Ambos os workspaces QA devolveram Git unavailable. Available branch/revision render test limitado a typecheck/backend tests, não dogfood nativo de repo disponível. |
| PROVIDER_API_STATUS | UNQUALIFIED_LIVE. Perfil isolado sem credencial protegida; nenhum configure/save/use/remove real nesta missão. Proteção/IPC/consentimento verificados em testes controlados. |
| OPTIONAL_BUILDER_INTELLIGENCE_STATUS | PASS consent boundary controlado; UNQUALIFIED_LIVE. Desativado sem credencial; Builder determinístico disponível, sem fallback oculto. |
| HISTORY_STATUS | PASS. Captura/importação explícita, origem/método/horário claros, políticas traduzidas. Importação UTF-8 com política OFF, leitura imutável e continuação local após restart. |
| PERMISSIONS_STATUS | PASS apresentação e regressões controladas. Projeto/objetivo/duração em primeiro plano; nenhum grant/global policy alterado; fluxo de nova autorização ao vivo não exercitado. |
| NOTIFICATIONS_STATUS | PASS local. Uma mensagem marcada lida, reaberta e persistida após restart; abrir levou a Run histórico, sem dispatch. Labels descrevem Run/Activity/Canvas/Permissions conforme hierarquia real. |
| PROFILE_STATUS | PASS local. Role<=80/bio<=280 opcionais, schema strict/compatível, save/error, avatar local aprovado usado somente como fixture; bytes preservados e fit CSS. Fixture de perfil removida ao final. |
| LANGUAGE_STATUS | PASS EN/PT-BR nas superfícies e matriz exercitadas. Fonte carregada, sem U+FFFD na amostra. Código/caminhos/provider IDs/drafts persistidos não traduzidos. Cobertura arbitrária de todos os glyphs não certificada. |
| MODEL_EFFORT_VISIBILITY | PASS requested/effective distinction. Solicitado aparece antes da prévia; Run histórico Shell = não se aplica. CLI/provider não observado permanece desconhecido, não “default” apresentado como fato. Nenhuma execução LLM nova iniciada. |

## Ownership e ações

DUPLICATE_ACTIONS_FOUND = 3: General Permissions vs top shield; General Notifications vs top Bell; GitHub vs Connections.

DUPLICATE_ACTIONS_RESOLVED = 3: linha Permissions duplicada removida; General Notifications agora configura enquanto Bell abre inbox; GitHub separado de registry. Quick actions úteis mantidas.

UNCLEAR_ACTIONS_FOUND = 5: Settings sem root claro, Favorite Terminal, History, abrir provedor, requested/effective model.

UNCLEAR_ACTIONS_REMOVED_OR_REFINED = 5. Favorite preservado porque grava atalho de navegação consumido por Commands/Favorites; não favorita processo vivo.

## Integrações observadas

| Integração | Classificação nesta missão | Evidência atual |
| --- | --- | --- |
| Fontes manuais / navegador | FUNCTIONAL local | README e importação explicitamente escolhidos; observação antiga do Browser rotulada não confiável. |
| ChatGPT / Claude / Gemini | PARTIAL; live auth UNQUALIFIED | Local only/auth desconhecida; página isolada/manual, Google no navegador sem transferência automática de login. |
| Google Drive / Calendar / Gmail | UNQUALIFIED / blocked configuration | OAuth e conector do produto não configurados; nenhum acesso declarado. |
| GitHub remote | UNQUALIFIED / blocked configuration | Nenhuma conta verificada; Git local independente. |
| Web search connector | UNQUALIFIED / blocked configuration | Sem conector configurado; Sources manuais disponíveis. |
| OpenRouter Builder | UNQUALIFIED_LIVE | Nenhuma credencial configurada; free-only registry existente não foi tratado como catálogo ao vivo verificado. |

Nenhuma integração inexistente foi classificada como BROKEN, nem um login de navegador como conta conectada no Nodus. Nenhuma chave, cookie, auth payload ou imagem pessoal foi usada/commitada.

## Validação

- TYPECHECK = PASS: sete pacotes e Electron no build completo; renderer repetido no pacote release final.
- LINT = PASS: 127 arquivos, zero diagnósticos, repetido após os ajustes finais.
- BUILD = PASS: Vite renderer e pacote Windows 0.0.1; startup do pacote release observado.
- TESTS = PASS product: 589 passed / 0 failed / 3 skipped (592). Complete baseline-inclusive run PARTIAL: frozen CLI guard timeout retained.
- SECRET_SCAN = PASS no escopo alterado (padrões de alta confiança; valores não impressos). UTF-8 válido, zero U+FFFD em source alterado.
- HEADED_UI_VALIDATION = 42 PASS / 3 INVALID_OBSERVER_ASSUMPTION; nenhum desses três casos era falha do produto.
- THEME_MATRIX = 6 combinações EN/PT-BR x Light/Graphite/True Black, fontes carregadas, sem overflow horizontal de página na largura 1442 CSS px.
- NARROW_WINDOW = ~962 CSS px, limite nativo suportado, Settings/Appearance/Connections/Inspector modal e pan validados. Não certifica viewport abaixo do mínimo nativo.
- KEYBOARD_FOCUS = Back/Escape/restauração, Inputs e modal ownership exercitados; narrowed Inspector corretamente bloqueou a sidebar até Escape.
- REDUCED_MOTION = controles sem transição na observação; contrastes visualmente revisados, não auditoria WCAG integral.
- NATIVE_STARTUP = PASS; tema/idioma/importação/unread count e perfil preservados em restart normal.
- EV14_FREEZE = PRESERVED: 498 hashes idênticos; 50 arquivos EV14 preexistentes não rastreados mantidos fora desta publicação.

A regressão ampla inicial teve 610 passed / 2 failed / 3 skipped (615), incluindo uma expectativa desatualizada de shutdown e timeout CLI. Após corrigir somente a expectativa, o segundo run teve 609 passed / 3 failed / 3 skipped: owned stop terminou fora da espera curta e dois guards CLI excederam 5s. A repetição serial focada passou 25/26, incluindo owned stop e shutdown; o guard Palette congelado permaneceu timeout. Nenhum timeout foi ampliado e nenhum arquivo do protocolo foi editado. A regressão final serial, mantendo os timeouts, passou 589/592 com zero falhas e três skips; os dois arquivos de guards congelados foram registrados separadamente (23 casos), não omitidos da evidência ampla.

Os guards EV14 apenas verificam recusa antes de fixtures/launch; não executamos benchmark ou certificação. Logs completos das tentativas ficam na pasta local validation; não são escondidos por um resumo verde.

## Usabilidade (0–10)

Estimativa de um reviewer em dogfood nativo, sem estudo controlado com usuários novos. As notas não derivam de qualidade do código. Os valores de baseline First use 6.8 / Learned use 8.4 vieram da especificação; Overall baseline não foi medido nesta missão.

USABILITY_SCORE_BEFORE = First use 6.8; Learned use 8.4; Overall não medido.

USABILITY_SCORE_AFTER = Overall 8.0; FIRST_USE_SCORE = 7.5; LEARNED_USE_SCORE = 8.5.

| Superfície | Depois |
| --- | ---: |
| Overall | 8.0 |
| First use | 7.5 |
| Learned use | 8.5 |
| Builder | 8.1 |
| Library | 8.0 |
| Canvas | 8.4 |
| Conversation | 7.6 |
| Files | 8.4 |
| Notes | 8.0 |
| Diagram | 7.4 |
| Handoff | 8.3 |
| Run | 8.4 |
| Result | 8.1 |
| Terminal | 8.4 |
| Browser | 7.4 |
| History | 8.0 |
| Connections | 6.4 |
| GitHub | 6.0 |
| Permissions | 8.3 |
| Notifications | 8.2 |
| Settings | 8.3 |
| Profile | 8.0 |

LEARNABILITY = 7.5; DISCOVERABILITY = 7.6; VISUAL_CLARITY = 8.3; WORKFLOW_CONTINUITY = 8.2; SYSTEM_FEEDBACK = 8.0; ERROR_RECOVERY = 7.8; CONSISTENCY = 8.3.

Melhora observada: Settings tem destino/retorno visíveis, Files não compete visualmente com conteúdo, grid permanece presente, GitHub/Connections têm funções diferentes, History e execução explicitam próximo passo. Limite: raciocínio com provedores externos ainda depende de sessão/captura manual e configurações ausentes; por isso Connections/GitHub recebem notas menores. Diagram e Browser tiveram validação local limitada.

REQUIRED_INTERNAL_PRODUCT_KNOWLEDGE = NO para o fluxo local qualificado. O usuário precisa compreender Sources/Handoff/autorizar, mas não GraphQL, stores, ownership do PTY ou localização interna de logs.

NODUS_CENTER_OF_WORKFLOW = MOSTLY (local); conversa ao vivo com provedor continua parcialmente externa.

NODUS_TOLD_USER_WHAT_TO_DO_NEXT = MOSTLY.

## Respostas ao product review

1. Visualmente coerente? Sim, mais consistente nas superfícies exercitadas; decisão com texto longo permanece limitada.
2. Parece um produto único? Mais, sobretudo grid, ações e modais; integrações remotas ainda são fronteiras explícitas.
3. Saída sempre clara? Clara nos caminhos testados; Back/Close/Escape rotulados. Não afirmamos cobertura de toda combinação possível.
4. Ações priorizadas? Sim: explorar pasta primário, abrir secundário, atualizar menor; execução após revisão.
5. Modais/botões/ícones consistentes? Sim no conjunto representativo, sem refazer famílias.
6. Canvas é Nodus nos três temas? Sim, papel pontilhado e controles consistentes; Graphite e Black distintos.
7. Connections vs GitHub compreensível? Sim: registry versus contexto de repo; conta remota indisponível é explícita.
8. Modelo/effort efetivo visível? Onde observado, sim; requested separado, desconhecido mantido desconhecido.
9. Conversation é centro natural? Mostly para planejar/contexto local; live provider chat ainda parcial.
10. Execução explícita e segura? Sim no fluxo e regressões controladas; Handoff não dispara executor.
11. UI guia? Mostly: descrições e destinos reduzem adivinhação; fontes/provedores ainda exigem aprendizado.
12. Primeiro uso melhorou materialmente? Estimativa do reviewer +0.7; não medição causal com usuários.

## Escopo fechado e futuro

IMPLEMENTED_ITEMS = ajustes HR01–HR19 em ISSUES.md; HR20 alinha somente teste de shutdown com comportamento já existente. A listagem distingue observação, causa, evidência e validação.

SPEC_ONLY_ITEMS = Library conhecimento/asset provenance, Frontend Skills consultivas, Completion Review explícito, auto-layout geometry-only, classificação de configuração por evidência. Ver FOLLOWUP_SPECS.md; nenhum marketplace/novo executor/novo grant.

DEFERRED_ITEMS = qualificação taskbar real, login/API real autorizado separadamente, repo local disponível nativamente, branches complexos/auto-size em Diagram, integração remota, auditoria de toda coleção Unicode e macOS nativo.

REGRESSIONS_FOUND = expectativa baseline stale de shutdown; temporização owned stop/CLI nos runs amplos; durante implementação, typo History typecheck, prop Sidebar sem uso no lint e classe CSS Focus traduzida indevidamente.

REGRESSIONS_FIXED = expectativa shutdown e os três problemas introduzidos antes da release; owned stop passou na repetição focada sem modificar backend.

REGRESSIONS_OPEN = guard Palette EV14 congelado timeout 5s; zero falhas na regressão final do produto; três skips existentes. Não foi atribuído a estes ajustes sem evidência. O limite de texto em diamond é finding visual existente, não regressão comprovada.

EV14_STATUS = BLOCKED_BY_BENCHMARK_ENVIRONMENT

EV14_FREEZE = PRESERVED

EV16_STATUS = NOT_STARTED

NEW_FUNCTIONAL_FAILURES = 0 no produto qualificado; NEW_SECURITY_REGRESSIONS = 0 observadas nos testes e escopo alterado. Limites externos não certificados.

## Evidências

SCREENSHOT_ROOT = C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/human-product-review/screenshots

[Galeria local](gallery.html) · [Achados](ISSUES.md) · [Especificações futuras](FOLLOWUP_SPECS.md). 73 capturas acumuladas de antes/depois/matriz e correções intermediárias; a galeria destaca comparações representativas. Imagens temporárias e traces de perfil ficam fora da produção/Git. Screenshot manifest registra hashes; nenhuma imagem pessoal.

Pacote executável local: work/human-product-review-release/package/Nodus.exe. Publicação não representa autorização de release ou certificação de desempenho.
