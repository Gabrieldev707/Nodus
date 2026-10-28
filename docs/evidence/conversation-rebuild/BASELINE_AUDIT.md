# Auditoria da Conversation

Baseline publicado: c880c5db2f35113346f51e92da2279ee21c25472. As duas correções locais anteriores foram examinadas, copiadas para backup e incorporadas. Não houve restauração sobre trabalho não examinado.

A fragmentação vinha da soma do cabeçalho de Focus, abas da superfície, identidade interna e controles do provedor. A lista inline de conversas ocupava o corpo; ações administrativas competiam com a leitura; o composer local aparecia na apresentação WEB. Regras antigas de CSS reservavam uma coluna de 220 px em Focus. A maior especificidade do estado desabilitado também expunha o seletor nativo de arquivos. A validação empacotada identificou e corrigiu essas duas colisões.

Cinco arquivos de produto mudaram: HybridConversation.tsx, hybrid-conversation.css, ProviderFocusControls.tsx, NodeVisualSurface.tsx e FocusMode.tsx. O primeiro par reconstrói hierarquia, histórico, mensagens e composer; ProviderFocusControls reorganiza a apresentação dos estados existentes; as superfícies removem a identidade duplicada e mantêm Sources/Handoffs acessíveis por opções e cabeçalho secundário. A navegação entre superfícies do Canvas continua disponível no histórico lateral.

Transportes API, serviços e migrations SQLite, SourceService, Handoff, AgentSession, Result, ExecutionContract, Terminal, Start Builder e runtime WEB permanecem existentes. O modo de apresentação WEB é persistido pelo SessionVisual já existente, preservando seleção, instrução e destino. Rascunhos nativos, anexos e identificação de conversa continuam separados. Não foram copiadas identidade ou imagens do Flowly; Geist, ícones e três temas Nodus permanecem.

Integridade: 498 hashes congelados conferidos, zero alterações. Os 50 artefatos brutos antigos não foram manipulados. EV16 NOT_STARTED. Nenhum benchmark EV14 ou execução de agente foi iniciado pela revisão de UI.
