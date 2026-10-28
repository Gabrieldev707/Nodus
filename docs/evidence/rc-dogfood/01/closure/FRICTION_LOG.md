# Friction log — RC Dogfood 01

Observações do produto separadas de falhas da automação. Sem correções cosméticas ou redesign.

| ID | Classe | Observação | Evidência | Estado |
| --- | --- | --- | --- | --- |
| F01 | BLOCKER / EXPECTED_LIMITATION | Codex recusou o primeiro Run por limite de uso da conta. | Duas tentativas reais: a12977a9, 8,4 s, e eafa1ee8, 5,6 s; exit 1 e zero arquivos em ambas. Logs visíveis 17 e 23. | Resolvido pela troca humana de conta; tentativas anteriores preservadas. |
| F02 | BLOCKER / BUG / DISCOVERABILITY / TOO_MANY_CLICKS | Ver erro abriu visão geral do Ambiente; o log da sessão de Run estava desabilitado. | Tentativas em Run, Ambiente, Handoffs e Notificações não expuseram stderr. Run.logPath existia; TerminalSession.logPath era nulo. | CORRIGIDO: fallback ao log do último Run da sessão/projeto, com contenção por diretório e testes. Revalidado pela UI após reinício. |
| F03 | BUG / FRICTION | Inspector acumulou superfícies anteriores sob o cabeçalho do nó atual. | 14-canvas-edit.png mostra cabeçalho Conversation com editor Note abaixo; algumas versões ficaram antigas até selecionar novamente. | Não alterado. Focus e reabertura permitiram continuar; requer investigação posterior. |
| F04 | FRICTION / DISCOVERABILITY | Fechar janela principal não encerrou o navegador isolado; reabrir o mesmo perfil não mostrou a janela principal. | Inventário nativo confirmou só janela Trek viva; segundo lançamento saiu com código 0 até fechar essa janela. | Retomada realizada fechando normalmente as duas janelas próprias. Registrar recuperação de segunda instância como candidato. |
| F05 | CONFUSION / DISCOVERABILITY | Adicionar ao Handoff capturou contexto pronto, mas não abriu o envio ao agente. | Captura ea5b379e; foi preciso usar Enviar ao agente para compor o pedido. | Comportamento explícito preservado; tornar próximo passo mais claro. |
| F06 | CONFUSION / NO_FEEDBACK | Codex apareceu brevemente como Indisponível antes da descoberta assíncrona terminar. | Clique com rótulo antigo não chegou ao controle; depois Codex foi encontrado, disponível e selecionado. | Qualificado como corrida da automação e possível feedback de loading; não como executor indisponível. |
| F07 | FRICTION | Avisos de permissão desapareceram antes dos cliques da automação. | Passos 29 e 38. Central de permissões permaneceu acessível pela navegação após sair de Focus. | Latência da automação contribuiu; não classificar expiração como falha humana comprovada. |
| F08 | FRICTION / DISCOVERABILITY | Focus encobriu o controle global de permissões. | Passo 39: overlay interceptou o clique. Foi necessário voltar ao Canvas e abrir a Central pela sidebar. | Contornado pela UI normal; sem force-click. |
| F09 | VISUAL / FRiction | Diagrama com labels longos ultrapassou caixas padrão; desenhar seta exigiu descobrir clique origem/destino. | 10-diagram.png e 20-recovered-diagram.png; drag inicial não criou relação, clique-clique criou duas. | Observado, sem correção visual durante dogfood. |
| F10 | VISUAL / CONFUSION | PT-BR misturou inglês em estados, nomes do blueprint e instruções. | Trás, Switch to Edit, unavailable, labels de contexto e títulos dos nós. | Não alterado; candidato para fechamento de vocabulário. |
| F11 | CONFUSION | Builder exibiu entrada JSON técnico na etapa da ideia. | Fluxo local funcionou, mas o payload técnico competiu com escolhas de produto. | Não alterado. |
| F12 | FRICTION / CONFUSION | Browser Focus e Inspector mostraram URLs/observações diferentes após navegação/leitura. | Página real capturada no Inspector, enquanto tab Fontes do Browser dizia sem observação; campo URL anterior permaneceu. | Não há evidência de perda da Source; validar sincronização entre superfícies depois. |
| F13 | FRICTION | Files novo apareceu sobreposto ao Terminal; clique no centro foi interceptado. | Passo 123 falhou; depois clique no título visível abriu Files, que confirmou pasta vazia. | Sem alteração visual; registrar posicionamento de novos nós. |
| F14 | EXPECTED_LIMITATION | Perfil novo sem login de provedor ou API remota do Builder. | Conversation Apenas captura local; nenhum chat remoto nem resposta de IA simulada. | Captura local explícita utilizada; sem autenticar ou ler credenciais. |
| F15 | EXPECTED_LIMITATION / CONFUSION | History iniciou vazio por política OFF. | UI orientou salvar explicitamente; captura local posterior apareceu com proveniência imutável. | Funcionou. Nenhuma alteração na política de captura. |
| F16 | BLOCKER / EXPECTED_LIMITATION | Revisão automática de permissões não completou uma checagem Git elevada por limite de uso. | Ferramenta informou revisão indisponível, não determinação de ação insegura; ação Git não executada. | Resolvido após continua: revisão voltou, checagem 0/0 e 50 untracked preservados, commit/push f567c0c concluídos sem contornar aprovação. |
| F17 | IDEA / VISUAL | Canvas com cadeia horizontal de seis nós exigiu enquadrar/selecionar e aumentou densidade ao abrir Inspector. | Path, Fit, Edit/pan e Quick Look foram usados; Path/zoom não substituem instrução do próximo passo. | Somente observação; nenhum redesign. |

## Limitações da automação

Passos 13, 116 e 119 tiveram resultado sobrescrito por falhas de wait/screenshot; Apply, iniciar PTY e dir /a ocorreram e foram observados pela UI. Rótulos duplicados/mutáveis, toast expirado e sobreposição deram nove cliques não entregues; não são automaticamente nove bugs do produto. page.keyboard Alt+F4 não fechou janela nativa; fechamento foi realizado com sky no alvo próprio. Três launches de suporte falharam enquanto o perfil permanecia ocupado ou no sandbox; não se apagou o perfil. Um teste antigo atingiu 5 s durante build concorrente e passou isoladamente. Logs originais não apagados.

## Retomada após troca humana de conta

| ID | Classe | Observação | Evidência | Estado |
| --- | --- | --- | --- | --- |
| F18 | FRICTION / EXPECTED_LIMITATION | Limite de 10 minutos interrompeu a fundação e o corretivo depois de arquivos reais; UI não perdeu os arquivos nem fabricou COMPLETED. | Runs e892a77a e a898114e; continuações oficiais cb0ca0c4 e 91b3ccbb concluídas. | Contornado por Handoff/retomada oficial; granularidade e teto ficam candidatos. |
| F19 | BLOCKER / BUG | Terminal em Canvas/Focus tinha dimensões transformadas, consumidores competindo e limpeza de stream antigo removendo o atual. | Screenshots 27/28; testes 18/18 e screenshot 38 com marcadores 1–15 ao vivo. | CORRIGIDO em 9a136293; revalidado no mesmo perfil nativo. |
| F20 | VISUAL / FRICTION | Saída Windows redirecionada de npm exibiu alguns símbolos UTF-8 como mojibake no cmd. | CYCLE2_PTY_VALIDATION_VISIBLE; Files mostrou logs legíveis. | Não alterado; comandos e resultados válidos. |
| F21 | EXPECTED_LIMITATION / FRICTION | Result falho não oferece a ação explícita Result -> Conversation disponível no COMPLETED. | BIK001_RESULT_TIMEOUT; resultados cb0ca0c4 e 91b3ccbb adicionados pela ação real. | Não simular ação inexistente; erro documentado em Note/Source. |
| F22 | CONFUSION / AUTOMATION | Seletores genéricos podem atingir DOM retido; ações rápidas após Ajustar Canvas e seleção abriram Focus anterior. | Screenshot 39 e trace bruto mantido; selecionar, aguardar e conferir antes de Focar permitiu continuar. | Não equiparar todo DOM antigo a superfície visível; F03 ainda aberto. |
| BIK-001 | BUG (projeto gerado) | CSS @import data:text/css tornou build inválido e página branca. | Files log, screenshot 34, Note v4/v5, Handoff 9b39b1c7, Run corretivo TIMEOUT, continuação 91b3ccbb COMPLETED, build padrão PASS e Browser 37/40. | Corrigido através do Nodus/Codex; não é bug do core Nodus. |

## Encerramento após modelo moderado

- F01: houve nova interrupção por quota no Run 86beb3e6. O Run af424fb9 concluiu pelo fluxo real; nenhuma quota foi resetada, comprada ou contornada.
- F22: trazer a janela à frente entre focus e Enter restaurava o foco anterior no transporte. Papel textbox incorreto num campo searchbox causou timeout e reset do observador. Preservados no trace; recuperar o transporte e usar Enter sem trocar foco funcionou após reinício. Não contar todos esses incidentes como falhas funcionais do produto.
- F23 — CONFUSION / DISCOVERABILITY: Run mostra Modelo: Padrão do provedor e não mostra esforço. Metadados oficiais provaram gpt-6.1-sol/high nas cinco execuções antigas. Após pedido humano, projeto foi configurado gpt-5.6-terra/medium; novo Run af424fb9 efetivamente usou essa configuração e concluiu. Expor modelo/effort efetivos é candidato.
- F24 — EXPECTED_LIMITATION: janela Browser chegou a 572 CSS px, layout/cart sem overflow e teclados utilizáveis. Limite nativo impede qualificar visual real em 320/390 px; implementação/testes não são prova visual desses tamanhos.
- F12: clique Recarregar não produziu remount independentemente demonstrado no primeiro snapshot; Navegar à URL raiz produziu detalhe fechado e carrinho persistido. Não classificar como perda de dados nem reload aprovado só por comando.
- Files após reinício expôs árvore e logs reais; Inspector ainda retém conteúdos anteriores. History recuperou captura EXPLICIT_USER_PASTE; Conversation recuperou três Results. Note v7 declara encerramento e próximo passo humano.
