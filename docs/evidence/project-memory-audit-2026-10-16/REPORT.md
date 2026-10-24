# Nodus — memória e pendências consolidadas

Revisão em 16/10/2026. Inspeção de código atual e reconciliação dos relatórios existentes. Não houve alteração do produto, acesso ao conteúdo dos projetos do usuário, login ou nova execução de testes. O escopo exclui MCP.

Checkout: C:/Users/dluxa/Documents/Codex/Nodus. HEAD observado: 9fe7eb2ac0098003b41f6dc81149933ab7489df9. Existem mudanças locais posteriores não commitadas. Não confundir a implementação local com o checkpoint publicado ou com toda janela já aberta.

## Memória que já existe

- Persistência local em nodus.sqlite no perfil do Electron, com WAL, synchronous FULL e chaves estrangeiras. Artefatos e logs ficam em diretórios separados. Os arquivos originais do workspace continuam fora dessa base.
- Projetos e nós têm identidades próprias. Notas, Canvas, conversas nativas, rascunhos, Sources, Handoffs, execuções e resultados têm armazenamento e verificações de escopo. Isso não constitui isolamento entre contas online, que ainda não existem.
- WorkSession salva navegação e rascunhos e reconcilia referências ao restaurar; restaurar a interface não reinicia automaticamente um processo antigo.
- Sources e Handoffs guardam contexto escolhido, proveniência e hashes. Compilação geral tem limite de 10 MB; estimativa padrão é heurística por caracteres, não tokenização exata por modelo.
- Conversa nativa inclui histórico somente quando solicitado: até 20 mensagens recentes, completadas, reduzidas até o JSON caber em 65.536 bytes. A mensagem atual com contexto/anexos tem outro limite de 98.304 bytes. Esses são limites do transporte atual, não a janela total de todos os modelos.
- Histórico é captura/importação local explícita. A política OFF/ASK/ALWAYS aplica-se a eventos elegíveis; não representa sincronização ou captura automática universal dos provedores. A busca do arquivo é literal, sem embeddings ou ranking semântico.
- Credenciais de integrações configuradas usam armazenamento protegido do sistema em arquivos separados. Não foi encontrada criptografia de toda a base SQLite pelo aplicativo.
- A CLI interativa tem conversa própria. A associação entre agente e PTY existe só durante o processo do app; depois de reiniciar, o texto antigo pode ser consultado, mas isso não retoma automaticamente a mesma conversa do fornecedor.
- A transferência de projeto existente exporta estrutura, notas, diagramas, sessões visuais e referências. Não é backup integral de conversas nativas, histórico de execuções, credenciais e bytes de todos os artefatos; a política do bundle é artifactPolicy NONE.

## Memória de projeto a construir — proposta, não funcionalidade pronta

1. Ficha durável de objetivos, restrições, decisões, preferências específicas e pendências de cada projeto.
2. Inclusão explícita e rastreável de fatos: origem, data, versão, revisão humana e ação esquecer/corrigir. Preservar os registros históricos imutáveis; corrigir a memória corrente por novas versões.
3. Resumos para continuidade de conversas longas, com acesso às fontes originais e revisão do conteúdo enviado ao modelo. Uma compactação por IA seria uma chamada adicional a explicitar.
4. Recuperação de material relevante por projeto/tarefa, sem enviar toda a base e sem misturar projetos. Busca semântica é uma possível evolução; um mecanismo de relevância pode começar com busca local e metadados.
5. Orçamento de contexto por modelo, visibilidade do que entrou/ficou de fora e tratamento de fatos/fontes desatualizados.
6. Separar preferências globais, conhecimento do projeto e contexto temporário da execução. Compartilhamento entre projetos deve ser uma decisão explícita.
7. Tela para inspecionar memória, uso de disco, retenção, exportação e exclusão. Esquecer para futuros envios não equivale a apagar registros históricos ou dados já enviados a um provedor.

## Inventário de trabalho restante

| Área | Estado confirmado | Trabalho restante |
|---|---|---|
| Memória do projeto | Persistência/contexto explícito existentes | Implementar ficha, resumo, recuperação e gestão acima. |
| Proteção e continuidade dos dados | Credenciais protegidas; recuperação local existente | Definir proteção em repouso da base/artefatos, isolamento entre identidades futuras, backup completo versionado, restauração testada e retenção. Exportar estrutura não substitui backup. |
| Contas Nodus | Tela e perfil local existentes | Escolher/configurar backend; Google, envio/verificação de código por e-mail, persistência de identidade, encerramento/revogação de sessão. Sincronização é trabalho separado. |
| Terminal | Digitação, comandos e escolhas pela própria CLI funcionando; o usuário confirmou Codex real | Controle de modelo/esforço pela interface, com confirmação do estado real; medir abertura/permissão/primeiro prompt/resposta separadamente; retomada interativa depois de reiniciar; clareza de Tarefas salvas/Execuções. |
| Claude Code | Continuação oficial implementada e testada localmente com processos falsos | Qualificar instalação/login/primeira tarefa/continuação reais. Não tratar como adaptador ainda ausente. |
| Conversas dos provedores | ChatGPT teve sucesso relatado pelo usuário; APIs de texto existem | Qualificar Claude/Gemini WEB com sessões humanas e persistência; experiência de chat comum equivalente aos sites não está concluída/garantida para todos. |
| Conversa nativa | Texto e anexos textuais suportados | Streaming, anexos visuais/áudio e tratamento multimodal; eventos de notificação para respostas de conversa; definir integração de voz se desejada. |
| Agente via API | Conversa API, sem ferramentas | Runtime de ferramentas, permissões, limites, cancelamento, resultados e recuperação antes de equivaler a uma CLI agente. |
| Biblioteca e execução de fluxos | 30 composições; Apply, contexto e agentes configuráveis | Fluxos com intenção de execução precisam de etapas realmente executáveis e indicação de executor/dependências. Conexões atuais não são um agendador automático; execução coordenada seria evolução específica. Estruturas organizacionais podem continuar manuais. |
| Imagem/foto/vídeo/campanha | Cinco fluxos de preparação validados | Adaptadores de geração/edição, modelos/configuração/custo, recebimento de arquivos reais, revisão, comparação e exportação. Os checklists atuais não verificam os bytes automaticamente. |
| Recursos/Assets | Files e imagens gerenciadas de Diagram existem | Biblioteca geral de recursos por projeto: originais, variantes, metadados, proveniência, prévia e reuso nos blocos; ciclo de vida/armazenamento/exclusão e arquivos gerados. |
| Pesquisa e integrações | Sources manuais disponíveis; GitHub já tem conector de leitura qualificado anteriormente | Pesquisa web integrada ainda ausente. Drive, Calendário, Gmail e Notion permanecem adiados/congelados por pedido do usuário. Não exigem ação agora. |
| Uso e custos | Agregação de mensagens/solicitações e tokens nativos informados já foi corrigida | Telemetria confiável de CLI/modelo efetivo e custos onde houver suporte; limites do plano/saldo não podem ser inferidos da contagem local. Orçamento/avisos precisam de comportamento definido. |
| Diff e autoria | Result e Git locais existem | Diff por tarefa/agente com baseline de início; reconfirmar e corrigir atribuição de alterações anteriores/paralelas. Diff dedicado por agente foi solicitado como evolução. |
| Performance e recursos | Parte dos painéis já carrega sob demanda; PTY padrão limita 5 sessões e 10.000 linhas em memória | Medir atraso real, grandes projetos/históricos, memória de renderer/processos, polling em segundo plano e escalabilidade. Logs em disco são acrescidos por append; definir rotação/limpeza com preservação de dados. O alerta de bundle grande permanece. |
| UX/acessibilidade | Ícones, seletores, muitos placeholders, notas, terminal e Conexões já melhoraram | Regressão dos modais/estados restantes, termos de execução mais claros, mensagens técnicas localizadas quando controladas pelo app; DPI/trackpad/dispositivos reais e tecnologia assistiva ainda têm qualificação limitada. |
| Qualidade e distribuição | Builds e testes focados passam; pacote de diretório executável existe | Resolver timeout de Sources observado na suíte geral, reexecutar regressão final, qualificar cenários externos/longos; instalador, assinatura, atualização e rollback ainda não entregues. Organizar mudanças pendentes em commits e publicar checkpoint autorizado. |

## Itens antigos que não devem voltar como trabalho não iniciado

- Source → rascunho nativo, agregação de uso nativo, Gemini colorido, seletor com marcas, Inspector de sessão, ampliação explícita de blocos antigos e CTA do Ambiente têm correções documentadas.
- O terminal interativo já foi entregue e o usuário relatou sucesso real. A continuação estruturada do Claude já existe no código, embora falte qualificação real.
- GitHub não deve ser descrito como conector inexistente: há relatório próprio de conexão humana/read-only, leitura real, Source e reconexão. Uma auditoria posterior sem login não desfaz essa evidência anterior.
- Losango com texto longo, narrativa do agente e problemas de Inspector têm correções posteriores; não reutilizar os diagnósticos antigos como se o código continuasse naquele estado.

## Achados históricos a reconfirmar, sem afirmar nova reprodução

O relatório master mantém registros de erro genérico ao duplicar Source do Histórico, espaços de redesenho em logs Windows, alguns rótulos técnicos em inglês e sugestão de ecommerce sem profundidade especializada. A atribuição de arquivos alterados também precisa ser revisada. Esses registros não foram reproduzidos novamente nesta consulta. Os riscos de desempenho não são prova de vazamento de memória.

## Ordem sugerida

1. Backup/restauração completa e proteção de dados.
2. Memória visível e editável de projeto com continuidade e seleção de contexto.
3. Controles de modelo/esforço, medição de atraso e retomada do terminal.
4. Um caminho real de imagem até arquivo/exportação; depois vídeo e campanha.
5. Contas, demais qualificações e fechamento de release conforme o escopo desejado.

A ordem é uma proposta de produto, não início de implementação. Nenhum provedor ou serviço pago foi escolhido nesta revisão.

## Fontes verificadas

Código: packages/persistence/src/database.ts; packages/orchestration/src/{context-service,work-session-service,project-bundle-service}.ts; packages/persistence/src/archive-repository.ts; packages/core/src/{archive-service,native-conversation-service,interactive-agent-terminals}.ts; packages/domain/src/native-conversation.ts; packages/terminal-runtime/src/process-manager.ts; apps/desktop/electron/main/{conversation-api-transport,index}.ts.

Relatórios: docs/evidence/audit-fixes-2026-10-14/REPORT.md; product-pass-2026-10-15/REPORT.md; terminal-recovery-2026-10-15/REPORT.md; media-flows-2026-10-15/REPORT.md; account-login/REPORT.md; master-capability-audit/ISSUES.md; github-connection-pass/REPORT.md; ev15/e/REPORT.md; ev15/g/RELEASE_BOUNDARY.md. Relatórios mais recentes e código atual prevalecem sobre achados históricos já corrigidos.
