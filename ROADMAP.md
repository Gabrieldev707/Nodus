# Nodus — roadmap até a versão final

Levantamento de 27/10/2026, consolidado a partir de `docs/evidence/ev15/g/RELEASE_BOUNDARY.md`, `docs/evidence/project-memory-audit-2026-10-16/REPORT.md`, `docs/evidence/nodus-mcp/PENDING.md`, `docs/evidence/human-product-review/FOLLOWUP_SPECS.md` e `docs/evidence/brand-integration-reference/REPORT.md`. Marque os itens conforme forem concluídos e qualificados — código existente sem validação real não conta como pronto.

> Observação: a auditoria de 16/10 foi feita em outro checkout com mudanças não commitadas. Antes de começar, confirme se algum item já foi resolvido fora deste `main`.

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

- [ ] Backup completo e versionado (conversas nativas, execuções, Results, artefatos — não só a estrutura do projeto; hoje `artifactPolicy NONE`)
- [ ] Restauração testada a partir do backup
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
- [ ] Corrigir timeout de Sources na suíte geral de testes
- [ ] Reconfirmar achados históricos: erro ao duplicar Source do Histórico, redesenho em logs Windows, rótulos técnicos em inglês
- [ ] Regressão final completa

## P8 — Visual, idioma e acessibilidade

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
