# EV15-B — checkpoint de implementação e decisão pendente

EV15 permanece OPEN. EV15-B: **BLOCKED / NEEDS_HUMAN_DECISION**. O usuário informou: “meu acesso usa google”. Nenhuma autenticação, mensagem remota ou sessão retomada foi declarada como aprovada. EV15-C não foi iniciado.

## Arquitetura e limite demonstrado

Um runtime dedicado abre a página real em BrowserWindow de nível superior, separado do Browser genérico efêmero. Cada provider tem uma partição persistente isolada em userData do sistema; nenhum cookie/token é lido ou copiado para projeto/SQLite. Focus contém captura local explícita e abre a página remota em outra janela. Não é um chat embutido ou um cliente de API. A arquitetura pública está implementada; a experiência autenticada completa continua sem qualificação.

Google proíbe OAuth em agentes embutidos: [política oficial](https://developers.google.com/identity/protocols/oauth2/policies). O acesso Google informado pelo usuário é incompatível com o fluxo implementado. Um navegador externo compatível pode autenticar, mas sua sessão não é a partição Electron. Não há transferência de cookies, alteração de user-agent ou tentativa de contorno. É necessária uma decisão humana sobre um fluxo com navegador externo/captura explícita, ou um método de login não Google suportado pelo provider para posterior qualificação.

A persistência de partições é documentada pelo [Electron](https://www.electronjs.org/docs/latest/api/session); a prova realizada usa exclusivamente marcador sintético em localhost próprio. Ela não prova persistência de login ou continuidade de conversa.

## Mudanças

- Lifecycle explícito, origens HTTPS exatas, sandbox/contextIsolation, sem Node/preload remoto; permissões, popups e downloads negados. Reset exige confirmação nativa e só apaga armazenamento local do provider.
- Estados de página CLOSED/LOADING/PAGE_OPEN/UNAVAILABLE; autenticação UNKNOWN e remoteSessionId=null. Abrir Focus/Quick Look ou restaurar o aplicativo não abre provider implicitamente.
- Canvas compacto; Focus identifica conteúdo local, preserva Markdown/código como fonte exata, retém o trecho após captura e oferece Source/Handoff explícitos. Nenhum envio é simulado.

## Evidência e limites

11 testes relevantes passaram, 1 teste opcional de CLI real foi ignorado por estar fora de B. Typecheck Electron/renderer, lint do escopo alterado e builds separados passaram. O aviso existente de chunk Vite >500kB permanece.

12 verificações individuais no aplicativo nativo passaram: launch, Focus, fidelidade de texto, Source/compile/proveniência, Handoff sem terminal, visibilidade após pedido de resize, janela real ChatGPT sem preload, fechamento independente, armazenamento sintético/restart, rascunho local/restart e ausência de falso estado conectado. O harness original terminou BLOCKED ao localizar dois botões iguais na etapa final de autenticação; um launcher posterior limitado ao diálogo Focus abriu a janela corretamente. As duas tentativas anteriores e erros de preparação permanecem registrados; não foram apagados ou convertidos em PASS.

ChatGPT público, login público Claude e Gemini público carregaram independentemente em Electron44.2.0/Chromium152.0.7977.76. Isto não comprova paridade, login, reply, anexos ou retomada.

A captura de resize pediu 680x780, mas o PNG tem 1202px de largura: não há qualificação comprovada do viewport de 680px. Light/local e páginas anônimas foram revisadas; conectado, conversa longa, Graphite/True Black, teclado/leitor de tela, zoom, logout/expiração, troca de projeto, offline/crash/reset real continuam NOT_RUN/BLOCKED.

A matriz A seleciona 28 casos B: 10 BLOCKED, 18 NOT_RUN, 0 PASS completo, 0 FAIL de aceitação, 0 NOT_APPLICABLE. 21 receberam avaliação parcial/subfluxo; isso não equivale à execução completa. Sucessos individuais são contabilizados separadamente. As oito dimensões estão registradas por caso, sem PASS global.

## Auditorias, governança e publicação

As 11 auditorias estão em AUDITS.json com escopo/limites. Critical=0; Important abertos: A-I001, A-I005 e B-I001 (qualificação pendente). Nenhum waiver foi inferido. Dívidas de C/D, EV4 e EV12 permanecem.

EV14: 498 arquivos conferidos, 178 caminhos protegidos preservados e nenhum benchmark executado. Os builds originais congelados não foram substituídos. Somente 10 arquivos de implementação e a nova pasta de evidência B entram no checkpoint; dados brutos EV14 preexistentes, perfil AppData e SQLite ficam fora.

O JSON EV15_B_STATUS.json de entrega registra commit/push/HEAD final. EV15_B_CHECKPOINT.json dentro do commit registra o checkpoint antes da publicação, evitando identidade de commit circular. Consulte também PROVIDER_COMPATIBILITY_MATRIX.json, EV15_B_TEST_MATRIX.json, NATIVE_RESULTS.json, ATTEMPTS.json, BUILD_IDENTITY.json, SCREENSHOTS.json, FINDINGS.json e VALIDATION.json.

**STOP: B bloqueado por decisão legítima de arquitetura/autenticação. C não iniciado.**
