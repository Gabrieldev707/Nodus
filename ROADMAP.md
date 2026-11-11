# Nodus — roadmap até a versão final

Levantamento de 27/10/2026, consolidado a partir de `docs/evidence/ev15/g/RELEASE_BOUNDARY.md`, `docs/evidence/project-memory-audit-2026-10-16/REPORT.md`, `docs/evidence/nodus-mcp/PENDING.md`, `docs/evidence/human-product-review/FOLLOWUP_SPECS.md` e `docs/evidence/brand-integration-reference/REPORT.md`. Marque os itens conforme forem concluídos e qualificados — código existente sem validação real não conta como pronto.

> Observação: a auditoria de 16/10 foi feita em outro checkout com mudanças não commitadas. Antes de começar, confirme se algum item já foi resolvido fora deste `main`.

## Fila de execução — atualizada em 29/10/2026

Ordem de trabalho do Claude, executada em loop sem pedir confirmação (autorizado em 29/10/2026): testar → corrigir → validar no app → commit local na branch → próximo item. Nunca enviar (push) sem pedido, nunca fazer login pelo usuário, usar modelos leves (Haiku, GPT-6-Luna). Achados novos entram na fase certa desta lista. Cada item só fecha com o critério de pronto verificado no app real (perfil de teste `C:\dev\_review\ver-profile`, projeto `C:\dev\_review\proj`), não só com teste automatizado. Itens marcados 🔒 dependem de algo seu.

### Estado atual (o que já foi verificado de verdade)

- Branch local `claude/flow-engine-and-handoff` (commit `31c1fad`), não enviada. Histórico/Uso da outra sessão fora do commit.
- Motor de fluxo: Revisão de arquitetura rodou de ponta a ponta com Claude Code (Haiku); com Codex a tarefa chegou, mas a cota acabou.
- Handoff Conversa (ChatGPT, GPT-6-Luna) → Claude Code (Haiku): aplicou a correção e `node --test` passou 4/4.
- Home com 3 caminhos; 4 fluxos de arquitetura com modelos pt/EN.

### A. Testes que faltaram (fazer antes de construir mais)

1. [x] **Diagramas**: criar, editar, conectar, layout e salvar; usar o diagrama preenchido como etapa de fluxo (até agora a etapa foi sempre pulada vazia). Pronto: o agente recebe os elementos e relações do diagrama.
   - ✅ 29/10: desenhado com mouse (3 blocos, renomear, 3 setas), salvo v1, etapa fechou sozinha e a tarefa do agente trouxe elementos e relações. Corrigido: arrastar o fundo move a vista (Shift = seleção), roda rola e Ctrl+roda dá zoom, ponta da seta aparecia escondida sob o bloco, barra do topo apertada, título "Context flow" e rótulos "Rounded rectangle" em inglês.
2. [x] **Terminal**: shell avulso, vários terminais, agente no nó e em Focar, redimensionar, fechar e reabrir o app e retomar. Pronto: nada se perde e nada fica preso atrás de painéis.
   - ✅ 29/10: shell novo, comandos, 2 shells ao mesmo tempo, Interromper e Encerrar, trocar de tela e reiniciar o app. Corrigido: saída restaurada embaralhada (o log agora grava o tamanho a cada redimensionamento e a reapresentação segue esses tamanhos), "ORPHANED" cru, sessões mortas misturadas às vivas (agora em "Encerradas") e app abrindo numa sessão morta.
3. [x] **Todos os 34 fluxos da Biblioteca no motor**: aplicar → Executar fluxo → ver o que cada etapa automática lê e qual tarefa o agente recebe. Pronto: uma nota por fluxo (funciona / quebra / tarefa inútil).
   - ✅ 29/10: relatório em `docs/product/flow-audit-2026-10-29.md`. 34/34 aplicam; 20 chegam ao agente com a ideia; 14 só documentos. Corrigido: nota com texto modelo contava como concluída (agora pede revisão, com "Usar como está", validado clicando no painel).
4. [ ] 🔒 **Mídia** (`media_*`): imagem e vídeo com o plugin, arquivo salvo no projeto, você no controle de cada passo.
   - 29/10: bloqueado. Os 5 fluxos `media_*` só planejam (briefing, referências, prompt por agente, revisão); não há adaptador de geração de imagem/vídeo no Nodus e a etapa diz "BLOCKED". Precisa de decisão sua: provedor (OpenAI Images, Gemini, Firefly…) e chave de API. Com a regra nova de notas, a etapa de configuração já não passa sozinha.
5. [ ] 🔒 **Outros provedores**: Claude e Gemini na Conversa (web/API); Codex no fluxo quando houver cota (usar modelo leve).
   - 29/10: depende do seu login (Claude/Gemini web) ou chave de API, e de cota do Codex.
6. [ ] 🔒 **Iniciar Builder com a API**: aguardando a chave/configuração que você vai colocar.

### B. Biblioteca

7. [x] Revisar os 30 fluxos sem modelo (15 blueprints simples + 10 `flow_*` + 5 de mídia): modelo pt/EN como nos de arquitetura, títulos de etapa em pt, orientação útil para o agente.
   - ✅ 29/10: notas criadas em pt-BR agora saem em português (título e orientação), via dicionário `libraryPtBR` no domínio com os 125 títulos, 15 orientações e rótulos de arquitetura; teste garante cobertura de todo fluxo novo. A tarefa do agente também leva os títulos em pt. Validado aplicando `media_create_image` no app. A orientação do agente nos fluxos simples segue no 8b.
8. [x] Decidir e fundir as duplicações (ex.: `feature` × `flow_feature_delivery`, `bug` × `flow_bug_fix`, `web_app` × `flow_web_app`).
   - ✅ 29/10: as versões `flow_*` (mais etapas, tarefa com mais contexto na auditoria) ficaram como oficiais; 6 curtas saíram do catálogo e das sugestões do Builder, mas seguem resolvíveis por id para Paths antigos. Biblioteca no app mostra 28.
8a. [x] Sobreposição restante: "Design de arquitetura" (`architecture`, 5 etapas manuais) × os 4 fluxos novos de arquitetura.
   - ✅ 29/10: `architecture` passou a apontar para a Revisão de arquitetura (`arch_layer_review`, mesma descrição, com agente). Catálogo no app: 27.
8b. [x] Etapa de agente dos blueprints simples manda só "Implement explicitly": incluir o objetivo concreto (ideia do usuário) na tarefa.
   - ✅ 29/10: o Path guarda a ideia do usuário (`objective`) e toda tarefa de agente começa com "Objetivo do fluxo: …". Validado no app com o fluxo de refatoração.
8c. [x] Aplicar vários fluxos coloca todos numa fileira longa no Canvas; posicionar cada Path novo em área livre.
   - ✅ 29/10: cada Path novo começa abaixo do conteúdo existente, alinhado à esquerda (teste novo); validado no app aplicando 2 fluxos.
9. [x] Builder sugere o fluxo certo: testar `suggestBlueprint` com frases reais em pt e EN.
   - ✅ 29/10: 32 frases reais viraram teste (eram 24/30 certas; agora 32/32). Padrão neutro sem intenção = "Levantamento do projeto" (antes caía em "Pesquisa de mercado"). No app, o Builder agora sugere o fluxo e o objetivo enquanto você digita, até você escolher à mão.

### C. Motor de fluxo

10. [x] Resultado do agente volta sozinho para a etapa (sem colar): usar o mesmo motor do Handoff, com opção de abrir no terminal para acompanhar.
   - ✅ 29/10: "Aprovar e executar" roda o agente sem terminal e conclui a etapa com a resposta, arquivos alterados e ações negadas; "Acompanhar no terminal" mantém o caminho antigo. Validado no app com Claude Code (Haiku) na Revisão de arquitetura: etapa concluída sozinha, fluxo foi a 7/8.
11. [x] Etapa de Conversa dentro do fluxo (ChatGPT conversando, saída vira contexto da próxima etapa).
   - ✅ 29/10: no fluxo Conversa → Handoff → Execução, conversei com o ChatGPT (GPT-6-Luna) dentro do bloco; "Executar fluxo" fechou a etapa com a troca e a tarefa do agente trouxe a conversa logo abaixo do objetivo. Corrigido: chips do painel em inglês ("Conversation") e traduções pt-BR com "Conversation" misturado.
12. [x] Rótulos "USER:"/"ASSISTANT:", "Selected files:", "Elements:" ainda em inglês dentro da tarefa. Tarefa enviada com títulos localizados e quebras de linha preservadas; checar prontidão também quando a sessão já está aberta.
   - 29/10 (parcial, sem validar no app): rótulos da tarefa em pt (teste novo); sessão já aberta agora lê a tela antes de colar (login/confiança bloqueiam). Validado 30/10: com a sessão aberta e o Claude parado numa pergunta de permissão, o painel avisou "esperando uma resposta sua" e não colou nada. A leitura agora usa a tela real (histórico reproduzido num xterm invisível), porque o ConPTY só redesenha células e o fluxo bruto engana. Quebras de linha chegam como colagem multilinha.
13. [x] Arestas coloridas por estado; aviso de etapa desatualizada quando algo anterior muda; contador do painel atualiza quando a etapa é concluída por fora.
   - ✅ 30/10: painel se atualiza sozinho (3 s e ao focar a janela); conexões do fluxo no Canvas ficam verdes (entregue), animadas (agente trabalhando) ou amarelas (desatualizada); editar uma nota anterior marca a etapa do agente como desatualizada em ~4 s, com "Refazer a partir desta etapa", que a volta para aprovação. Validado no app; teste novo no motor.

### D. Usabilidade do Canvas e telas

14. [x] Nós sobrepostos: a Conversa criada pelo dock ficou exatamente embaixo de outro nó (clicar nela seleciona o diagrama).
   - ✅ 30/10: não havia sobreposição nos dados; o conteúdo interativo (conversa, terminal) impedia a seleção do bloco, e Focar/Inspetor agiam no bloco anterior. Agora qualquer clique dentro do bloco o seleciona; validado no app (Focar abriu a Conversa clicada).
14b. [x] Arrastar o fundo do Canvas não move a vista em algumas áreas.
   - ✅ 30/10: não é bug: medido no app, arrastar o fundo move a vista (+150/+40). O teste anterior começou o arrasto sobre um painel.
14a. [x] Painéis flutuantes (Visualizar/Editar, Conectar/Inspetor, Path) não podem cobrir nós; nó novo não pode nascer atrás do dock ou do painel do fluxo.
   - ✅ 30/10: ao ir para uma etapa, o enquadramento desconta as barras de cima, o painel do fluxo e o dock; 8/8 etapas do fluxo de teste ficaram livres. Resta: bloco mais alto que a área livre (Conversa 720×560) ainda encosta ~20px no painel.
15. [x] Dock desabilitado em Visualizar precisa dizer por quê, em pt, sem depender de passar o mouse.
   - ✅ 30/10: o dock não fica mais desabilitado: clicar num bloco no modo Visualizar muda para Editar e cria o bloco já selecionado. Validado no app (Nota criada a partir de Visualizar, depois desfeita).
15a. [x] Criar um bloco pelo dock não entra no histórico.
   - ✅ 30/10: não se reproduz: criar (de Editar ou de Visualizar) habilita o Desfazer, e dois Desfazer removeram as duas notas da tela. A leitura anterior foi feita depois de já ter desfeito.
15b. [x] Remover um bloco tira do Canvas mas mantém o registro do nó nos dados (snapshot continua contando); decidir se precisa de limpeza/lixeira visível.
   - ✅ 30/10: é proposital (`canvas-structure-service`: nós omitidos mantêm conteúdo, histórico e processos). A lacuna de produto foi para a fase I (item 33a: lixeira para ver/restaurar/apagar blocos removidos).
16. [x] Terminal do agente no nó com altura útil (hoje 13 linhas; menus do Codex não cabem).
   - ✅ 30/10: dentro do bloco, o título repetido, a dica de comandos e os detalhes técnicos ficam só no Focar; área do terminal de 277px para 372px (~6 linhas a mais), medido no app com a CLI aberta.
17. [x] Agente em 1 clique.
   - ✅ 30/10: "Agente" no dock repete a última escolha (Codex/Claude + perfil) e cria direto; a setinha ao lado abre o seletor; na primeira vez abre o seletor. Validado no app: seletor → Claude Code criado e lembrado; clique seguinte criou outro Claude Code sem diálogo.
17a. [x] Primeiro uso de 7 para 2 passos.
   - ✅ 30/10 (perfil zerado): o assistente de 7 etapas não abre mais sobre a Home quando ainda não há projeto (fica opcional por link na Home e comando). Caminho real: Começar revisão → pasta → Ver alterações → Aplicar = fluxo no Canvas com "Executar fluxo". Builder já vem com o objetivo certo (Revisão). Resta: foco automático na ideia não pega (o diálogo foca o botão de fechar).
17b. [x] Arestas arrastáveis (reconectar uma conexão arrastando a ponta).
   - ✅ 30/10: arrastar a ponta de uma conexão até o ponto de entrada de outro bloco cria a nova e remove a antiga (validado no app: A→B virou A→C). Conexões de um fluxo ficam travadas (o Path as lista). Ponto de atenção: o pegador de conexão do bloco cobre o centro da ponta; é preciso pegar a borda.
18. [x] Seletor de Path mostra dois Paths com o mesmo nome sem como diferenciar.
   - ✅ 30/10: nomes repetidos ganham o objetivo do usuário (ou a data, nos antigos): "… · 28/10, 02:12" e "… · 28/10, 21:40" no app.
17b. [x] Remover um projeto do Nodus pela interface sem apagar a pasta ou o histórico.
   - ✅ 04/11: a função já existia em Comandos → Remover projeto do Nodus. Validado no app: remover Downloads da navegação, restaurar via SHOW_PROJECT e conferir os mesmos IDs de sessão. 10 testes de sessões passam. Evidência em `docs/evidence/roadmap-2026-11-04/project-removal/`.
18a. [ ] 🔒 Terminal abre `cmd` por padrão no Windows: decisão sua. Recomendo PowerShell (padrão do Windows Terminal); mudar exige revisar testes que esperam `cmd`.
   - 30/10: o "separador sobrando" no cabeçalho não existe; era a leitura de texto juntando o ícone ao rótulo (na tela: "Shell · Encerrada ao fechar o app").
18a2. [x] Painel lateral do diagrama lista relações com IDs internos (`el_7978…`) em vez dos nomes dos blocos.
   - ✅ 30/10: origem e destino mostram o nome do bloco ("api (handler.js)" → "domain (order.js)"), validado no Inspetor do diagrama.
18b. [x] Status "Rascunho da sessão restaurado" aparece mesmo quando o rascunho é igual ao salvo.
   - ✅ 30/10: rascunho idêntico à versão salva aparece como "Salvo localmente · vN"; validado salvando, recarregando e reabrindo (v2). Com mudança real não salva, segue avisando.
18c. [x] Depois de um Handoff, a instrução fica no campo de mensagem da Conversa.
   - ✅ 30/10: não é do app: nenhum caminho do código preenche o campo com a instrução; o texto foi escrito ali pelo meu script de teste (que procurou o primeiro campo do diálogo).
18d. [x] Textos errados/em inglês.
   - ✅ 30/10: "nenhum provedor conectado" virou "Trechos e resultados guardados neste dispositivo"; pedidos de permissão de execução e de mensagem a provedor agora em pt com contagem e cobrança certas (validado: "Enviar mensagem ao ChatGPT · … O uso conta no seu plano do ChatGPT"). Também: avisos e lista de notificações traduzem título e partes do corpo ("Permissão necessária", "proj · pedido aberto", teste novo); botão da nota agora diz "Editar nota" (o outro "Editar" é o modo do Canvas).
19. [x] Página "Login concluído" do ChatGPT bonita; pesquisar se o login da OpenAI aceita o logo do Nodus. — Sucesso e erro agora usam a mesma página com a marca (Nodus ↔ GPT, claro/escuro, sem script, mesma CSP); o erro deixou de ser texto puro. Renderizado no Edge headless; chatgpt-account.test 8/8. Logo na tela de consentimento: a doc oficial de "Sign in with ChatGPT" (developers.openai.com/siwc) só tem `agent_name_hint` (nome editável pelo usuário), nenhum parâmetro de logo — o robô é da OpenAI e não dá para trocar daqui. Botão já diz "Continuar com ChatGPT", como pede a guia.
20. [x] Modais: integrar a branch `claude/frosty-dhawan-db47f3` (commit `52e1ee3`).
   - ✅ 04/11: conflitos resolvidos preservando Home, sugestão de fluxo/objetivo e mensagens localizadas do Builder. No Electron real (perfil ver-profile, porta 9446): Configurações, Notificações, Perfil (foco e Enter), Aparência, Builder em painel (configurar → prévia sem alterar Canvas → voltar → Esc). Sem erros de página; lint, typecheck e 22 testes de navegação passam. Evidência: `docs/evidence/roadmap-2026-11-04/modals/`. Corrigida também a tipagem da configuração opcional no inspetor de Diagrama.

### E. Diagramas para engenharia

21. [x] Mapa de dependências gerado a partir dos imports do projeto.
   - ✅ 04/11: editor → Engenharia → Gerar dos imports → prévia → Usar mapa → Salvar. Parser JS/TS (ESM, re-export, require e import literal), sem executar código; mapa por dependências com ciclos agrupados, limites explícitos, pacotes/aliases e imports não resolvidos contabilizados. Links externos recusados. No app real: 7 arquivos/6 imports locais do proj, salvar/reabrir preserva o mapa. Evidência em `docs/evidence/roadmap-2026-11-04/diagram-engineering/`.
22. [x] Exportar diagrama em Mermaid.
   - ✅ 04/11: editor → Exportar Mermaid → Baixar .mmd. Exporta o rascunho atual, IDs estáveis e rótulos escapados; não exporta links executáveis. Download comparado byte a byte à prévia, preservado após reabrir. 14 testes de mapa/exportação/IPC/idioma, lint, typecheck e build passam. Sintaxe de entidades conforme `https://mermaid.js.org/syntax/flowchart.html#entity-codes-to-escape-characters`.

### F. Fechamento

23. [ ] 🔒 Enviar a branch e abrir PR (quando você pedir); integrar o trabalho de Histórico/Uso da outra sessão.
24. [x] Estabilizar testes que estouram 5 s com a suíte inteira (ev7, ev8-ev9, git-service, context-surface) — já falham sem as mudanças recentes.
   - ✅ 04/11: regressão completa final com 2 workers: 1056 testes passam, 3 testes de provedores reais ignorados; nenhum timeout nos grupos acima. Expectativa antiga de ORPHANED corrigida e inventário ajustado para a migração da lixeira. Mais 253 testes Node passam; build, lint e tipos aprovados. Após os últimos ajustes de idioma, regressão dos módulos afetados: 43/43. Logs em `docs/evidence/roadmap-2026-11-04/regression/`.

### G. Segurança (tentar quebrar)

25. [x] Handoff e fluxo: preservar a fronteira de dados não confiáveis e remover segredos do contexto enviado.
   - ✅ 04/11: tarefas de fluxo agora incluem as entradas em JSON dentro de UNTRUSTED_DATA, escapando delimitadores e controles de terminal; títulos, saídas e tarefa final passam pela remoção de segredos. Codex/Claude sempre recebem a regra de tratar o snapshot como dados, inclusive sem ExecutionContract. Testes com chave sintética, fechamento de delimitador e escape de bracketed paste passam; verificado também no motor real do Electron sem enviar a provedor. Evidência: `docs/evidence/roadmap-2026-11-04/security/flow-context.json`. Isto qualifica o payload e sua fronteira; isolamento de ferramentas é o item 28.
26. [x] IPC: chamar cada método do preload com entradas inválidas/caminhos fora do projeto (`..`, absolutos, links) e confirmar recusa.
   - ✅ 04/11: matriz descobre as 25 famílias de registradores e testa todos os canais invocáveis contra remetente não confiável e payloads malformados, sem alcançar serviços. Corrigidos argumentos ignorados em operações sem entrada e validação tardia nos wrappers de GitHub/Builder/MCP (sem ampliar capacidade nem alterar a política do MCP). Mais 17 chamadas reais pelo preload recusadas (travessia, absoluto, barra invertida, ADS, projeto/tipo inválidos), com leitura válida preservada; links externos cobertos por testes do serviço de arquivos/mapa. Evidência em `docs/evidence/roadmap-2026-11-04/security/` e `ipc-trust-matrix.test.ts`.
27a. [ ] Em 30/10 um pedido de mensagem ao ChatGPT foi aprovado ~1–3 s depois de aparecer, sem clique dos scripts; não há aprovação automática no código para esse recurso. Confirmar com o usuário se clicou; se não, investigar e registrar a origem de cada decisão.
27. [x] Permissões: a aprovação de "Aprovar e enviar"/"Executar com" só resolve o pedido exato, uma vez; nunca outro recurso.
   - ✅ 04/11: removida a busca genérica por executor. Pedido de Run inclui o previewId; abertura interativa recebe nonce único e recusa juntar abertura com outra aprovação. A UI confere projeto, recurso, capacidade e ação exata, sem regra persistente e sem repetir a concessão. Testes de pedidos antigos/concorrentes/estranhos e falha assíncrona; no app real, execução shell revisada avançou e o pedido antigo do mesmo executor ficou pendente até negação explícita. Zero chamadas a provedor. Evidência: `docs/evidence/roadmap-2026-11-04/security/approval.json`. O episódio 27a segue inconclusivo.
28. [ ] Perfil de execução: `workspace-write` do Claude não escreve fora do projeto; `read-only` realmente não edita.
   - 04/11 (parcial): `read-only` antes caía nas permissões padrão da CLI; corrigido para plan + ferramentas Read/Glob/Grep, safe-mode (sem customizações/hooks) e strict-mcp-config. CLI instalada 2.1.302 aceita as flags. A documentação oficial confirma que comandos Claude rodam sem sandbox de SO no Windows nativo (`https://code.claude.com/docs/en/sandboxing`); `acceptEdits` não prova confinamento e `--add-dir` também inclui o diretório do contexto. Workspace-write segue sem certificação de isolamento; exige executor isolado (WSL2/container ou equivalente), sem alterar configuração global.

### H. Desempenho

29. [ ] FPS do Canvas com 50/200 nós, arrastar e dar zoom; comparar com a EV congelada (sem alterar a evidência).
   - 04/11 (parcial): gestos reais de pan, zoom e arrasto de bloco passam em 50/100 e 200/400 nós/conexões, com todos os blocos montados. Não foi certificado FPS: processo raiz do teste tem MainWindowHandle=0 e a janela não aparece no controle nativo; DOM visível/focado não prova ausência de oclusão. Baseline EV3 lido e hash anterior/posterior idêntico. Evidência: `docs/evidence/roadmap-2026-11-04/performance/`.
30. [ ] Tempo de abertura do app, do primeiro terminal e do agente; memória do renderer após 30 min com fluxo rodando.
   - 04/11: continua pendente de uma sessão nativa observável e estável; latência do agente depende também dos provedores bloqueados no item 5. O teste funcional de abertura/encerramento de Shell passou, mas não substitui a medição nem os 30 minutos.

### I. Robustez e dados

31. [x] Fechar o app no meio de um fluxo e de um Handoff: ao reabrir, estado honesto (sem "rodando" eterno), nada perdido.
   - ✅ 04/11: corrigido RUNNING eterno de etapa: na retomada volta a WAITING_APPROVAL com aviso de interrupção, sem repetição automática. Teste real: interrompido Electron 9446 com etapa aprovada e comando shell em andamento; após abrir, etapa aguardando aprovação, Run/Result INTERRUPTED, saídas concluídas e IDs de Handoff idênticos. Evidência em `docs/evidence/roadmap-2026-11-04/restart/`; regressão de recuperação passa.
31a. [x] Conflito em nota restaurada: comparar com a versão salva e escolher qual manter.
   - ✅ 04/11: Comparar versões apresenta salva/rascunho lado a lado no diálogo; Manter edição local grava com a versão revisada e volta a detectar conflito se houver outra mudança; Usar versão salva só troca o rascunho local. Testado no Canvas real com duas gravações concorrentes; Enter na superfície crítica não escolhe uma versão, Enter no botão focado funciona. Evidência em `docs/evidence/roadmap-2026-11-04/note-conflict/`.
32. [x] Backup → restaurar no perfil de teste com fluxos, conversas e execuções; conferir que tudo volta.
   - ✅ 04/11: serviço de backup do Nodus copiou 41 arquivos do ver-profile; integridade verificada, bloco-canário criado após a cópia, restauração aplicada na próxima abertura real do Electron. Hashes de projetos, nós, conexões, notas, diagramas, Paths, conversas/mensagens, Runs/Results e respostas idênticos à cópia. Estado substituído mantido em pre-restore; backup.state do Electron confirma a restauração, sem falha. Evidência: `docs/evidence/roadmap-2026-11-04/backup/`.
32b. [ ] Qualificar os seletores nativos de pasta de backup/restauração na sessão visível do Windows (a instância de teste 9446 não aparece no controle nativo disponível; o ciclo do serviço e da reabertura foi validado no 32).
33a. [x] Lixeira de blocos removidos: ver, restaurar ou apagar de vez (hoje ficam guardados sem acesso).
   - ✅ 04/11: Blocos removidos no Canvas e nos Comandos; restauração preserva conteúdo, seleciona e enquadra o bloco. Exclusão exige botão explícito e recusa blocos visíveis, de outro projeto, ativos, vinculados a fluxos/Fontes ou com histórico. Registro de exclusão permanente impede reaparecer por Undo ou snapshot antigo, inclusive após reiniciar. Arquivos, capturas históricas e backups são mantidos e isso é informado. Testes de serviço/rollback, migração populada, IPC e Undo; ciclo real da interface com nota descartável aprovado. Evidência: `docs/evidence/roadmap-2026-11-04/canvas-trash/`.
32a. [ ] Toda falha de inicialização mostra "não consegui abrir o armazenamento", mesmo quando a causa é outra; a janela de erro fica escondida se o app abrir minimizado. Agora o tipo da falha vai para o log de erro; falta mostrar uma mensagem certa por causa.
   - 04/11 (parcial): mensagens por código estável para bloqueio, falta de espaço, acesso negado, corrupção e falha genérica de inicialização, em pt/EN e sem mensagens/caminhos brutos. Janela principal é restaurada, mostrada e focada antes do diálogo associado. 6 testes passam; confirmação visual nativa pendente pela mesma limitação do 32b.
33. [x] Projeto sem Git, projeto com Git sujo e pasta com espaço/acentos no caminho.
   - ✅ 04/11: projetos descartáveis Árvore sem Git e Revisão Git com espaço; leitura de `src/ação.js` preserva acentos. Sem Git informa diff indisponível; Git alterado mostra MODIFIED e diff correto. Testado no Electron, sem chamadas a provedores. Evidência: `docs/evidence/roadmap-2026-11-04/project-cases/`.

### J. Idioma e acessibilidade

34. [x] Varredura de textos em inglês na interface pt-BR (todas as telas tocadas nesta fila).
   - ✅ 04/11: revisados modais, Builder/Biblioteca/fluxos, notas/comparação, diagramas/engenharia, arquivos, terminal, revisão de execução e lixeira. Corrigidos tipos/títulos nos inspetores, destinos e políticas de conexão, motivos de inclusão e instrução padrão da Nota; títulos personalizados e payload/manifesto exatos são preservados. Encontrado e corrigido o evento de Executar com de Nota que era descartado na interface. Prévia e echo local real aprovados. Evidência: `docs/evidence/roadmap-2026-11-04/language/`. Diálogo nativo de inicialização continua no 32a.
35. [x] Fluxo completo só com teclado (Tab/Enter/Esc), foco visível, rótulos para leitor de tela no painel do fluxo e nos cards de execução.
   - ✅ 04/11: Builder → fluxo manual concluído pelas oito etapas, Shell criado/renomeado/encerrado e revisão de Nota → echo local → Result concluído, com Tab/Enter/Esc; foco visível registrado. Etapa de agente foi pulada, respeitando o item 5. Etapas anunciam título/estado/etapa atual e Result anuncia status. Corrigida captura de Tab no xterm: controle visível e Ctrl+M alternam navegação entre controles e autocomplete. Enter na superfície crítica não confirma; botão focado confirma e Esc fecha. Evidências em `keyboard/`, `language/` e `note-conflict/`; qualificação com leitor de tela físico segue em P8.

### K. Ajuda e primeiro uso

36. [x] Explicação curta dentro do app de como um fluxo roda (etapas automáticas, aprovação, resultado), sem tutorial longo.
   - ✅ 04/11: "Como um fluxo funciona" no painel explica contexto salvo, revisão manual, aprovação e retorno do resultado em um parágrafo. Abre/fecha com teclado; validado no app após aplicar o fluxo de correção de bug.
36a. [x] Dica após aplicar um Path aponta para Executar fluxo no painel do fluxo.
   - ✅ 04/11: Builder aplicado pela interface; orientação mostra Executar fluxo e deixa claro que aplicar não executa. Evidência: `docs/evidence/roadmap-2026-11-04/flow-help/`.
37. [x] Estados vazios com próxima ação clara em Biblioteca, Conversa, Terminal e Diagrama.
   - ✅ 04/11: Biblioteca sem resultados oferece Explorar todos os fluxos e limpa filtros; Diagrama vazio explica desenhar ou Gerar dos imports. Conversa apresenta os modos disponíveis e Terminal oferece Novo Shell. Percursos reais e recuperação da busca vazia aprovados em `docs/evidence/roadmap-2026-11-04/project-cases/`.

Depois desta fila, seguir as seções P1–P9 abaixo. Já avançado nesta rodada: backup com verificação de integridade (P1), Claude Code real com login e primeira tarefa (P3, falta continuação), atribuição de alterações com baseline no Handoff (P7).

## Já entregue (referência)

- [x] Canvas local, seis primitivas e Paths
- [x] Library e Builder offline (Recipes e 15 Blueprints)
- [x] Histórico com captura explícita e proveniência
- [x] Handoff, Files/Sources, Note e Diagram
- [x] Terminal (até 5 PTYs), Run → Result → volta para a Conversation
- [x] Codex real com continuação oficial (com limitações)
- [x] RC usability: UC-001 a UC-025 fechadas
- [x] Integração da marca aprovada (PR #3)
- [x] Pacote Windows x64 em diretório, sem assinatura (0.0.1)

## P1 — Dados, backup e proteção

- [x] Backup de perfil versionado com conversas nativas, execuções, Results, `.data` e logs, manifesto e hashes; credenciais, sessões de provedores e cache ficam explicitamente excluídos (qualificado no 32). Arquivos externos do projeto não são copiados pelo backup de perfil.
- [x] Restauração testada a partir do backup (item 32; dados anteriores preservados e hashes conferidos).
- [ ] Proteção em repouso do `nodus.sqlite` e dos artefatos
- [ ] Política de retenção e limpeza, sem apagar dados implicitamente
- [ ] Rotação de logs em disco preservando dados relevantes

## P2 — Memória de projeto

- [ ] Ficha durável por projeto: objetivos, restrições, decisões, preferências e pendências
- [ ] Inclusão rastreável de fatos (origem, data, versão, revisão humana, esquecer/corrigir)
- [ ] Resumos para continuidade de conversas longas, com acesso às fontes originais
- [ ] Recuperação de material relevante por projeto/tarefa (começar com busca local + metadados)
- [ ] Orçamento de contexto por modelo e visibilidade do que entrou/ficou de fora
- [ ] Separar preferências globais, conhecimento do projeto e contexto temporário
- [ ] Tela para inspecionar memória, uso de disco, exportação e exclusão

## P3 — Terminal e agentes

- [ ] Escolher modelo/esforço pela interface, confirmando o valor efetivo
- [ ] Medir latência: abertura, permissão, primeiro prompt e resposta
- [ ] Retomar conversa interativa do agente após reiniciar o app
- [ ] Clareza entre Tarefas salvas e Execuções
- [ ] Qualificar Claude Code real (instalação, login, primeira tarefa, continuação)
- [ ] Agente via API com ferramentas, permissões, limites, cancelamento e recuperação

## P4 — Mídia e recursos

- [ ] Um caminho real de imagem: adaptador de geração/edição → arquivo → revisão → exportação
- [ ] Depois: vídeo e campanha sobre a mesma base
- [ ] Biblioteca geral de Assets por projeto (originais, variantes, metadados, proveniência, prévia, reuso)
- [ ] Ciclo de vida e exclusão de arquivos gerados

## P5 — Provedores e conversa

- [ ] Resolver PROVIDER-AUTH-001: login embutido de ChatGPT qualificado
- [ ] Login/uso de Claude dentro do Nodus pelo fluxo oficial suportado (AI-01)
- [ ] Login/uso de Gemini dentro do Nodus pelo fluxo oficial suportado (AI-02)
- [ ] Conversa nativa com streaming
- [ ] Anexos de imagem/áudio e tratamento multimodal
- [ ] Notificação de resposta de conversa
- [ ] Pesquisa web integrada

## P6 — Conexões e MCP

Infraestrutura necessária (decisão e contratação suas):

- [ ] INFRA-01: endereço HTTPS público para o MCP do Nodus
- [ ] INFRA-02: projeto Google Cloud + cliente OAuth

Produto:

- [x] SUPERVISOR-LOCAL (05/11): plugin PowerShell + MCP stdio com Haiku; leitura de critérios dos fluxos, revisão em nota própria com evidências e delegação até revisão local. Validado em perfil isolado `.tmp/supervisor-real/profile`: 10/10 perguntas finais, três notas originais intactas, duas conexões e tarefa recusada sem execução. Evidências e limites em `docs/evidence/supervisor-mcp-2026-11-05/`; guia em `packages/mcp-server/README.md`. HTTPS, OAuth e autonomia permanente continuam separados.
- [ ] MCP-01: conectar a clientes de IA compatíveis em geral (não só Claude Code)
- [ ] MCP-02: link MCP copiável (depende de INFRA-01)
- [ ] MCP-03: prova de conexão externa dentro do app (data, estado observado)
- [ ] UX-01: refazer a tela "Conecte seu Nodus"
- [ ] Recusar projeto não autorizado e bloquear após pausa/revogação

Congelados por decisão sua (só retomar quando quiser):

- [ ] DATA-01 Google Drive · DATA-02 Calendar · DATA-03 Gmail · DATA-04 Notion

## P7 — Qualidade do produto

- [ ] Diff por tarefa/agente com baseline de início e atribuição correta de alterações
- [ ] Completion Review (Result → findings → novo Handoff escolhido pelo usuário)
- [ ] Telemetria confiável de modelo efetivo e custos onde houver suporte; orçamento/avisos definidos
- [ ] Performance: projetos e históricos grandes, memória do renderer, polling em segundo plano
- [ ] Reduzir o alerta de bundle grande
- [ ] Certificação formal de performance EV14 (Phase B pendente)
- [x] Corrigir timeout de Sources na suíte geral de testes (item 24: nenhuma falha de timeout na regressão de 04/11).
- [ ] Reconfirmar achados históricos: erro ao duplicar Source do Histórico, redesenho em logs Windows, rótulos técnicos em inglês
- [x] Regressão completa da rodada de 04/11 (1056 passam, 3 dependentes de provedor ignorados; testes Node 253/253, build/lint/tipos aprovados).

## P8 — Visual, idioma e acessibilidade

- [ ] UX01–UX07 da revisão de usabilidade de 05/11: alinhar intenção/objetivo da Home, esclarecer primeira entrega e próxima ação, reduzir termos iniciais, orientar configuração por tarefa, modo guiado e visão de continuidade do projeto. Diagnóstico e prioridades em `docs/product/usability-review-2026-11-05.md`; percurso local no Electron com projeto fictício, sem modelo ou execução. Não substitui teste com usuários novos.
  - 10/11: UX01 corrigido; ação do terceiro cartão explicitada como planejamento de arquitetura; rótulo de atualização de progresso e seleção inicial da revisão corrigidos (parte de UX03). Validado no Electron com três cartões, recarregamento e 960 px; 15 testes direcionados, lint, tipos e build aprovados. Detalhes e limites em `docs/product/usability-fixes-2026-11-10.md`. Primeira entrega guiada e o restante de UX02–UX07 continuam pendentes.
- [ ] Polimento visual final (plano de 220 capturas)
- [ ] Revisão final de textos EN/PT-BR com screenshots de todos os estados
- [ ] Regressão dos modais e estados restantes
- [ ] Qualificar DPI, trackpad e dispositivos reais
- [ ] Acessibilidade com leitor de tela / WCAG

## P9 — Contas e distribuição

- [ ] Contas Nodus: escolher backend, login Google/e-mail, sessão e revogação
- [ ] Sincronização (trabalho separado das contas)
- [ ] Instalador e desinstalador
- [ ] Assinatura do executável
- [ ] Auto-update e rollback
- [ ] Validar o app nativo no macOS
- [ ] Release pública e tag

## Futuro (opcional)

- [ ] Library expandida: prompts, packs de referência, fontes, recipes de API/auth/deploy
- [ ] Conselhos de frontend/UX junto ao Builder (sem mutar o Canvas)
- [ ] Layout automático do Diagram somente por geometria (Vertical/Horizontal/Decision/Compact)
- [ ] Classificar alterações em arquivos do projeto, configuração do projeto e configuração global
- [ ] Execução coordenada de fluxos da Library (agendador)


## Revisão de engenharia — 05/11/2026

- [x] Corrigir E01–E07 da auditoria de 04/11: conteúdo dos arquivos na validade, orçamento íntegro da tarefa, execução durável no Core, qualificação explícita, método/análise revisável, preservação de modelos editoriais e sugestões opcionais após resultados.
- [x] Versionar os 22 fluxos ativos de projeto para v2, preservando resolução de v1 e a qualificação separada dos fluxos criativos.
- [x] Verificar no Electron a aplicação v2, prévia somente leitura e cancelamento/Enter sem dispatch; corrigir e repetir medição da barra em 1440/960/700 px.
- [ ] Após configuração da API, qualificar autenticação, resposta real, qualidade e consumo; testes de ciclo nesta revisão usaram CLI sintética.
- Pesquisa: `docs/product/engineering-workflows-research-2026-11-04.md`. Auditoria original: `docs/product/engineering-flow-review-2026-11-04.md`. Correções e limites: `docs/product/engineering-flow-fixes-2026-11-05.md`. Evidências novas separadas em `docs/evidence/engineering-flow-fixes-2026-11-05/`.


## OpenRouter e validação do Builder — 05/11/2026

- [x] Validar seleção de fluxos com API real: Nemotron 3.5 Super VL gratuito passou nos 10 casos sintéticos previamente definidos; explicações, perguntas, contrato e aplicação explícita registrados.
- [x] Corrigir orçamento de raciocínio, catálogo enviado divergente da interface e geração com JSON Schema estrito; preservar rejeição de respostas inválidas.
- [x] Verificar proposta remota e aplicação pelo Electron; chave no armazenamento protegido do perfil de teste, sem segredo nas evidências.
- [x] Após o critério Nemotron, habilitar/selecionar Claude Haiku 5.5 com revisão de tarifa por chamada e validar uma resposta real (US$ 0,0008164 informados pelo provedor).
- [ ] Qualificar engenharia executada sobre código real e a bateria completa de qualidade do Haiku; a validação acima cobre o Builder e um smoke do Haiku.
- Relatório: `docs/product/nemotron-builder-validation-2026-11-05.md`. Respostas, falhas preservadas, critérios e capturas: `docs/evidence/nemotron-builder-2026-11-05/`.
