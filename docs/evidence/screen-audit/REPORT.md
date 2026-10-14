# Nodus — auditoria de telas, placeholders e identidades

14/10/2026. **Auditoria concluída com pendências funcionais abertas.** 25 áreas examinadas, 78 capturas em perfil sintético e inventário de 77 arquivos TSX. O resultado não é uma certificação de produção nem de segurança.

## Ajustes aplicados

- Logos de OpenAI/ChatGPT para Codex, Claude para Claude Code/Anthropic, Gemini em SVG oficial e símbolo SVG para API. Identidades aparecem em criação, listas de sessões, cabeçalhos, conversa, configuração, revisão, perfis, ambiente, Histórico e Uso. Rótulos textuais acessíveis foram mantidos.
- Gemini usa o path oficial, sem redesenho, com variantes para os três temas e proveniência em public/brand/GEMINI_SVG_PROVENANCE.json.
- Revisados **56 slots de placeholder**, incluindo condições e as duas traduções. Nenhum campo editável de texto sem hint foi encontrado; campos numéricos, somente leitura e seletores têm regras próprias. Corrigidos os hints de linha inicial/final, nome de sessão e trecho de conversa; o nome na conta foi simplificado. A presença de hint não substitui label.
- Campos de linha são numéricos e possuem rótulos explícitos; e-mail/chave de API não passam por spellcheck. Logos possuem dimensões definidas e continuam decorativos.
- Status de agente identifica Claude Code quando ele é o executor; o texto de continuação não pressupõe Codex. Shell e Agentes têm identidades distintas.
- Contas de IA agora ficam **no início de Conexões**. As três ações abrem a conversa **dentro do Nodus**, onde se escolhe o provedor. Não abrem um chat externo nem instruem copiar resposta. Sem projeto aberto, a ação permanece indisponível com orientação. Não afirmam autenticação com base no antigo launcher de navegador.
- Fonte do Histórico que precisar criar uma conversa usa dimensão 720×560. Blocos salvos e dados anteriores foram preservados.
- Navegação superior possui ícones e nomes acessíveis; rótulos se adaptam em janelas estreitas. Removida uma orientação residual para abrir outra conversa com o provedor após copiar contexto.

## Tela por tela

| Área | Evidência nativa | Resultado e limite |
| --- | --- | --- |
| Inicialização / onboarding | 01-onboarding, 02-start | Estados locais e integrações ausentes visíveis; nenhum login realizado. |
| Canvas e dock | 03-canvas-empty, 39-responsive-* | Criação e navegação dos seis tipos; ícones do cabeçalho e dock; geometria existente preservada. |
| Notas | 04-note-inline, 05-note-focus, 41-cold-restart | Texto visível, pauta de caderno, edição e recuperação após fechamento. |
| Conversa local e histórico nativo | 06-conversation-local, 09-conversation-history | Mensagem local salva sem modelo; identidades na lista de conversas. |
| Conversa ChatGPT · Conta | 07-chatgpt-unconnected | Tela de entrada, logo e estados sem conta. Login real e resposta do provedor não repetidos nesta auditoria. |
| Conversa por API | 08-api-openai, 08-api-anthropic, 08-api-gemini | Logos no provedor selecionado e configuração; chave mascarada e sem spellcheck; nenhum envio. |
| Claude / Gemini WEB | 09-web-claude, 09-web-gemini | Controles e estado inicial; página externa e autenticação não qualificados. |
| Trechos e resultados | 50-legacy-excerpt-claude, 51-legacy-excerpt-gemini | Placeholder de trecho e associação com logos; não representa conversa remota. |
| Agente no Canvas | 10-agent-picker, 11-agent-focus | Codex preparado; Claude indisponível indicado corretamente; API descrita como conversa. |
| Sources e intervalos de arquivo | 11b-source-file-lines, 11c-source-file-added | Campos numéricos 1/30, arquivo sintético real capturado, nenhum despacho. |
| Terminal Shell | 12-terminal-focus, 14-terminal-workspace | Estados sem execução e identidade de Shell; nenhum comando digitado. |
| Área de agentes / perfis | 15-agents-workspace, 15b-agent-launcher, 15c-profile-editor | Logos, disponibilidade e editor de perfil; rascunho preservado. |
| Revisão de tarefa | 46-agent-task-review | Diretório, contexto e permissões exibidos; botão Executar não pressionado; zero runs. |
| Diagrama, Arquivos e Navegador | 12-diagram-focus, 12-files-focus, 12-browser-focus | Superfícies locais abertas; rede externa bloqueada no teste; edição avançada coberta por inspeção do código. |
| Biblioteca e receitas | 16-library, 17-blueprint-preview, 18-recipes | Catálogo, busca, ícones e prévia; nenhum fluxo remoto ou execução automática. |
| Builder | 19-builder-configure, 20-builder-preview, 40-builder-responsive-* | Configuração e prévia; acessível em 1320/980/720 px após fechar o Inspector modal em janela estreita. |
| Histórico e Handoff | 20b-history-import, 20c-history-transcript, 42-history-handoff, 43-history-* | Importação explícita, conteúdo imutável, Handoff local e logos; captura automática/oficial de CLI permanece não suportada. |
| Proveniência e retorno à conversa | 44-source-provenance, 48-source-conversation-context | Falha de anexação ao rascunho confirmada e registrada como A01. |
| Uso | 22-usage | Filtros, identidades e estados desconhecidos; soma de tokens continua ausente. |
| Conexões e assistência opcional | 23-connections, 23b-connections-route, 45-connections-priority, 52-builder-api-identity | Contas de IA no topo; ações levam ao Nodus; API opcional sem chave ou chamada externa. |
| GitHub | 24-github | Estado sem conexão e repositório local; autenticação e leitura remota não efetuadas. |
| Ambiente / permissões | 25-environment*, 26-permissions | Visão geral, processos, atividade e políticas visíveis; nenhuma permissão alterada. |
| Notificações | 27-notifications, 28-notification-settings | Centro e preferências; nenhum alerta enviado ao sistema pelo teste. |
| Conta, perfil e aparência | 29-appearance, 30-profile, 35-account, 36-account-signup, 37-theme-* | Três temas; perfil local; Google e envio de código honestamente indisponíveis. |
| Navegação, sessão, captura e transferência | 31-sidebar-settings, 32-history-capture, 33-work-session, 34-transfer, 47-agent-command-identities, 49-final-command-icons | Diálogos e hints; cópia/importação de projeto e ações destrutivas não executadas. |

As capturas do pacote usam inglês para seletores estáveis; o catálogo inteiro de hints foi revisado em português e inglês. A janela normal do proprietário usa português. Os painéis antigos de execução sem registros e branches não expostos nesta sessão tiveram inspeção do código; não são apresentados como execução real qualificada.

## O que falta, por prioridade

- **A01 · P1 — Usar na conversa não anexa a Source ao rascunho nativo**
  apps/desktop/src/App.tsx:115 — startConversation seleciona a Source no projeto e abre o bloco, mas não atualiza NativeConversation.draftSourceIds. O compositor envia somente outgoing.sourceIds (HybridConversation.tsx:177). Confirmado no pacote: fonte disponível/marcada e zero fontes no rascunho. Corrigir a ligação explícita preservando texto, anexos e versão do rascunho; não enviar mensagem automaticamente.

- **A02 · P1 — Uso ainda não agrega tokens e mensagens nativas**
  apps/desktop/src/usage/OperationalUsage.tsx:6 — Tokens são exibidos como desconhecidos fixamente. A coleta de conversas conta nós do Canvas (packages/core/src/application.ts:179), enquanto respostas nativas podem armazenar usage (native-conversation-service.ts:112). Agregar quando informado, distinguir desconhecido de zero e evitar duplicar contagens.

- **A03 · P1 — Conta Nodus online ainda depende de serviço de identidade**
  apps/desktop/src/account/AccountAccessDialog.tsx:18 — Sem serviço configurado, Google e envio por e-mail/código não funcionam; os botões continuam indisponíveis. O proprietário adiou essa configuração. Preparar o serviço antes de habilitar ações; Firebase foi a direção discutida, não uma integração já implementada.

- **A04 · P1 — Explicitar os limites compartilhados do ChatGPT · Conta**
  apps/desktop/src/conversation/ChatGPTAccountControls.tsx:48 — O login oficial não entrega o chat comum do site com um saldo independente. O uso de plano em aplicativos conta no uso ChatGPT Work/Codex, conforme documentação oficial consultada em 2026-10-14. A interface deve explicar isso antes do envio e a tela Uso precisa distinguir conta, API e CLI. Nenhuma economia de crédito foi prometida ou implementada nesta auditoria.

- **A05 · P1 antes de habilitar contas online — Completar o modelo de proteção de dados locais e contas**
  packages/persistence/src/database.ts:5 — SQLite possui WAL, synchronous FULL e chaves estrangeiras; não foi encontrada criptografia da base pelo aplicativo. Credenciais ChatGPT usam safeStorage em arquivo separado. Isso não caracteriza falha de integridade do SQLite. Definir proteção em repouso, isolamento entre identidades, backups e ciclo de sessão antes de habilitar contas online. Esta auditoria de UX não certifica a segurança do produto.

- **A06 · P2 — Qualificar Claude e Gemini WEB com sessões humanas reais**
  apps/desktop/src/canvas/ProviderFocusControls.tsx:50 — Os controles existem; compatibilidade de autenticação, sessão durável e resposta real não foram verificadas aqui. A API depende de configuração separada. Browser externo continua reservado à autenticação oficial do fluxo que a suporta, sem conversa externa e cópia obrigatória.

- **A07 · P2 — Continuação Claude Code não é suportada pelo adaptador atual**
  apps/desktop/src/execution/TerminalWorkspace.tsx:149 — A interface bloqueia o follow-up e solicita nova sessão. Além disso, Claude Code foi apresentado como indisponível no ambiente sintético. Instalação/autenticação e continuação real precisam de qualificação própria; logo não indica disponibilidade.

- **A08 · P2 — Bloco API ainda é conversa nativa, não agente com ferramentas**
  apps/desktop/src/canvas/CanvasAgentPicker.tsx:33 — A própria interface declara a limitação. Não existe aqui um runtime autônomo com ferramentas de CLI para o bloco API. Decidir esse comportamento antes de apresentá-lo como equivalente a Codex/Claude Code.

- **A09 · P2 — Integrações externas ainda indisponíveis**
  apps/desktop/src/library/ConnectionsView.tsx:16 — Drive, Calendar, Gmail e pesquisa web exibem não implementado. Login de conta não ativa esses conectores. GitHub tem fluxo próprio e não foi autenticado nesta passagem.

- **A10 · P2 — Inspector não oferece atribuições de executor/perfil neste snapshot**
  apps/desktop/src/canvas/CanvasInspector.tsx:124 — O painel informa a restrição; configurar o agente e revisar a tarefa continuam em seus controles próprios. Consolidar o acesso de forma clara sem sugerir que abrir o Inspector executa algo.

- **A11 · P2 — Menu aberto dos selects ainda segue o controle nativo do sistema**
  apps/desktop/src/conversation/HybridConversation.tsx:241 — Há logos SVG junto aos campos e identidades selecionadas, com texto acessível. As opções de select nativo continuam em texto. Para ícones em cada opção e estética macOS também no popup, criar um seletor acessível compartilhado e validar teclado/foco/Escape; isso não foi refeito nesta auditoria.

- **A12 · P2 — Blocos antigos pequenos continuam na apresentação compacta**
  apps/desktop/src/conversation/HybridConversation.tsx:232 — Tamanhos novos e criação via Histórico estão corrigidos. Nós já salvos não foram redimensionados nem reposicionados. Oferecer prévia de tamanhos recomendados; não migrar o Canvas do proprietário silenciosamente.

- **A13 · P3 — Separar o bundle inicial do renderer**
  apps/desktop/src/App.tsx:1 — Vite reporta chunk principal de aproximadamente 1,33 MB minificado / 397 KB gzip; build passou com aviso de tamanho. Identificar rotas pesadas e carregar por demanda em uma passagem de performance.

- **A14 · P2 — CTA de agentes fica excessivamente grande em Ambiente**
  apps/desktop/src/execution/AgentSessionsPanel.tsx:8 — Na captura 25-environment, o botão de entrada ocupa uma célula inteira da grade, aproximadamente 314×244 px. Ajustar a disposição/alinhamento desse atalho e a grade de fatos; a navegação funciona, mas a hierarquia visual fica desequilibrada.

A ordem sugerida é **A01 (Source → rascunho), A02 (Uso real), A04 (clareza do plano), depois A03/A05 quando o proprietário retomar o serviço de contas**. A interface bonita não resolve esses contratos.

O modo ChatGPT · Conta não foi convertido em chat comum com franquia independente. O compartilhamento do plano consome o uso Work/Codex segundo a [documentação oficial da OpenAI](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites), consultada nesta auditoria.

## Verificação

- 48 testes relacionados passaram, zero falhas; 13 testes de localização foram repetidos após a última alteração de textos (não somados como testes únicos).
- Typecheck, build de produção do renderer, lint e Git diff check passaram. O aviso de tamanho de bundle foi preservado como A13.
- 498 arquivos EV14 congelados: zero divergências. Nenhuma dependência ou manifest foi alterado. Não iniciado EV16.
- Imagens visíveis sem falha de carregamento nas capturas; nenhuma exceção JavaScript capturada. Três temas, dock/Builder em 1320/980/720 px, notas e rascunho do agente após fechamento normal/reabertura.
- Zero chamadas de modelo, execuções CLI, lançamento de navegador externo ou fetch do processo principal nos testes. UI WEB foi examinada sem conectar a página remota.
- O teste principal teve um seletor ambíguo de Handoff; o subcaso foi concluído selecionando o painel correto. Tentativas iniciais com caminho temporário/lançamento bloqueado não são falhas atribuídas ao produto. A captura automática/oficial de CLI foi corretamente rejeitada pelo serviço; a evidência final usa importações explícitas suportadas.
- Critérios de interface: [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), complementados por revisão do código e observação nativa. Isso não equivale a uma auditoria completa de acessibilidade com tecnologia assistiva.

## Evidências selecionadas

![Conexões priorizando contas de IA](connections.png)

![Agente Codex em terminal claro](agent-light.png)

![Campos de linha com hints corretos](source-lines.png)

![Builder em janela estreita](builder-720.png)

![Fonte disponível sem anexação automática ao rascunho](source-draft-finding.png)

## Entrega

Código e relatório locais, pacote isolado de revisão preparado. HEAD permanece c880c5db2f35113346f51e92da2279ee21c25472, sincronizado com upstream; alterações anteriores preservadas. **Nenhum novo commit ou push.** Google, autenticação de provedores, permissões, chaves e dados do proprietário não foram alterados por esta auditoria.
