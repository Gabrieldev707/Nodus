# EV15-B — navegador externo e captura explícita

**PASS no escopo da arquitetura aprovada pelo usuário. EV15 permanece OPEN. EV15-C não iniciado.**

## Resultado

Open in ChatGPT/Claude/Gemini usa shell.openExternal com as homepages HTTPS fixas e o navegador padrão do sistema. O Chrome recebeu as três páginas. Nodus registra apenas intenção de abertura; conta, login e conversa remota pertencem ao provider/navegador. Autenticação UNKNOWN, remoteSessionId=null. Nodus não envia mensagens, sincroniza histórico nem retoma sessões remotas.

A janela Electron experimental anterior ficou fora do caminho de produção. Seu código e todas as evidências qualificadas anteriores permanecem preservados. Os antigos IPC de fechar/resetar provider foram retirados do preload e registro de produção. Nenhum cookie foi transferido ou user-agent alterado. Integração oficial/extensão futura é OPTIONAL / NOT_REQUIRED_FOR_0.0.1 e exige revisão separada.

Conversation Focus prioriza conteúdo local, preserva fonte Markdown/código e oferece Copy excerpt, Use as Source e Add to Handoff. Captura mantém o trecho revisado; o campo local nunca envia. Canvas mostra associação/mode local, indicadores Source/Handoff e última captura. Reset/restart restaura apenas estado local; não há login conectado inventado.

Sources preservam provider, timestamp, método EXPLICIT_USER_PASTE, projeto, nodeId, SHA256 de payload/version1 e range=null quando não existe intervalo oficialmente conhecido. Handoff usa o serviço existente com contexto imutável, manifest/hash de serialização, timestamp e projeto; conexão explícita persistida vincula o nó local. IDs remotos continuam indisponíveis. Contagem exata de tokens não é prometida.

## Validação

Matriz A: 28 casos B selecionados. **26 PASS de oracle reclassificado, 2 NOT_APPLICABLE, 0 FAIL, 0 BLOCKED, 0 NOT_RUN.** Os 2 N/A são envio remoto e upload de anexo pelo Nodus, retirados explicitamente pela decisão. Não foram usados para esconder testes suportados não executados. Casos de login/continuidade agora verificam abertura externa, ownership/status desconhecido e restauração apenas local. Agent discovery prova ausência de execução/capacidade inventada, não suporte a um agente. Pesquisa Browser foi testada em documentação localhost própria, não em páginas privadas de providers.

**23 testes unitários/integrados em 10 arquivos e 40 verificações nativas distintas passaram.** Typecheck Electron/renderer, lint de escopo e build separado passaram. A correção final do Canvas foi seguida por novo typecheck/lint/build renderer e 6 verificações nativas específicas. O aviso preexistente Vite >500kB permanece, sem reivindicação de desempenho.

No aplicativo real foram exercitados Source/compile/hash, Handoff sem execução, clipboard (CRLF padrão Windows normalizado para comparar conteúdo), trecho longo, rascunho/provider/instrução no restart, Quick Look sem processo remoto, teclado/retorno de foco, viewport de 962px próximo ao mínimo nativo de 960px, Light/Graphite/True Black, falha controlada do lançador e preservação do draft. O Browser genérico também passou por abertura manual/Read page/Add as Source na UI, reload, socket-failure própria, novo particionamento efêmero, negação de popup/permissão/download/redirect e ausência de window.nodus na página não confiável.

Todas as tentativas permanecem em ATTEMPTS.json. Houve ajustes do harness para clipboard LF/CRLF, espera assíncrona do lançador e viewport/Settings. Checks Browser concluídos foram preservados e apenas os pendentes continuados. A revisão visual reproduziu indicadores Canvas fora da área visível; eles foram compactados e a geometria final aprovou visibilidade (62/61px por arredondamento; tolerância de 1 CSSpx). As imagens finais contêm apenas texto sanitizado/local. Inventário bruto do navegador, cookies, tokens, perfil AppData e SQLite não entram em evidência.

## Auditorias e achados

As 11 auditorias estão em AUDITS.json, com limites de escopo explícitos. **0 Critical / 0 Important / 0 Polish em B.** A-I001 resolveu-se pela arquitetura humana mais implementação externa; A-I005 pela ownership externa da autenticação; B-I001 pela execução de todos os casos aplicáveis do modelo revisado. Nenhum waiver silencioso.

Fora de B: dívidas CLI/Files/Archive e EV4/EV12/version alignment permanecem. O Settings global na largura mínima apresentou interceptação no harness e fica como alvo de revisão EV15-F; a passagem de temas foi feita na largura normal. Não se afirma correção dessa navegação geral. Não há certificação WCAG/leitor de tela, login/send do provider, disponibilidade de rede externa ou reinício de máquina. Estes limites não constituem capacidades prometidas por B.

EV14 permanece congelado: **498/498 hashes iguais; 178 caminhos protegidos preservados**. Os builds para execução foram gerados em pasta separada; não substituem assets congelados ou instalador. Nodus 0.0.1 é o alvo de arquitetura; o package version existente não foi alterado neste escopo.

## Publicação e próxima fase

Commit/push/HEAD final aparecem no JSON de entrega EV15_B_EXTERNAL_STATUS.json. O checkpoint dentro do commit mantém a identidade de entrada/publicação pendente para evitar hash circular. Só o escopo de produção externo e a nova pasta b-external são publicados; evidências b anteriores não foram reescritas.

EV15-C recomendado, sob autorização separada: arquivo imutável de trechos/transcritos capturados, políticas Off/Ask/Always, Sources de transcritos e compilação de contexto de continuação. Não pressupor histórico remoto. **STOP: EV15-B encerrado no escopo aprovado. EV15-C não iniciado.**
