# Correções da revisão de engenharia — 05/11/2026

A revisão de 04/11 identificou sete falhas concretas (E01–E07). Esta entrega corrige esses pontos e prepara a análise de engenharia antes da configuração da API. A pesquisa e a auditoria originais ficam preservadas como registros do estado anterior.

## Comportamento entregue

| Achado | Correção | Evidência |
| --- | --- | --- |
| E01: evidência de arquivos dependia apenas dos nomes | Impressão por conteúdo, objetivo e configuração da etapa. Mesmo nome/tamanho com bytes diferentes invalida a entrega. Arquivos ilegíveis, excessivos e links ficam desconhecidos e bloqueiam o início. | Testes no Core com arquivo real, alteração de mesmo tamanho, travessia, junção, limite de tamanho. |
| E02: corte de tarefa quebrava a fronteira dos dados | Orçamento de 32.000 caracteres aplicado à representação serializada completa. JSON e delimitadores permanecem íntegros; aviso explícito de contexto resumido/omitido. | Teste com 100 entradas grandes, controles e delimitadores hostis; prévia no Electron. |
| E03: a tela controlava a conclusão | Core persiste tentativa, prévia, finalidade, perfil, base de entrada, Run/Handoff/sessão e resultado. Eventos reconciliam conclusão/falha/interrupção. Reinício não repete trabalho. | Banco SQLite real e processo de CLI sintético, sem tela montada; conclusão, falha antes do processo, duplicata, bloqueio de reinício/pulo durante execução e recuperação após restart. |
| E04: preenchimento parecia comprovação | Contagem distingue informação registrada, execução terminada e etapas puladas. Encerrar o fluxo não certifica os critérios de aceite. | Textos e contagens observados no Electron; qualificação EXECUTED somente pelo resultado do Run associado. |
| E05: etapas documentais não tinham método nem análise | Todos os 22 fluxos ativos de projeto passam à versão 2, com pergunta, entrega e critérios; notas genéricas de requisitos/validação recebem modelos específicos. Qualquer etapa pode preparar análise somente leitura, com perfil revisado e aprovação explícita. | Contratos dos 22 fluxos; aplicação/consulta de prévia no Electron; análise e aplicação de resultado testadas com CLI sintética. |
| E06: salvar composição perdia modelos | Cópia dos modelos editoriais e métodos da definição de origem/versionada. Nunca usa o conteúdo preenchido da nota. Versão 1 continua resolvível. | Salvar, reaplicar e conferir ausência de marcador privado em teste do Core. |
| E07: faltavam próximas revisões após uma execução | Sugestões opcionais de segurança (objetivo sensível), interface (arquivos de UI realmente listados no resultado) e preparação de entrega. Não repete fluxos existentes. Abre o Builder para revisão. | Testes determinísticos, sem classificador remoto e sem execução automática. |

A análise não altera arquivos do projeto. Selecionar um perfil com escrita cria/reutiliza um perfil local de revisão somente leitura e preserva o original. O resultado fica disponível para leitura; substituir a nota exige outra ação explícita e comparação de versão/entradas. Rascunhos são salvos antes de preparar/aplicar, e conflitos bloqueiam a substituição.

## Interface observada

Instância Electron de teste, CDP 9446, perfil `C:\dev\_review\ver-profile`, projeto `C:\dev\_review\proj`. O roteiro `verify-ui.mjs` aplica Revisão de arquitetura v2 pelo Builder, seleciona uma nota, prepara a análise, confere a tarefa completa e o perfil read-only, verifica que Enter no corpo não inicia trabalho e cancela a prévia. Nenhum Run é despachado.

A medição inicial encontrou overflow horizontal da barra em 700 px (320 px de conteúdo para 268 px disponíveis). A largura agora segue o espaço restante do Canvas e o cabeçalho permite quebra. A repetição passou em 1440, 960 e 700 px; barra com 448 px de conteúdo/área útil, sem corte, dentro da viewport. A revisão usa fundo opaco para manter a tarefa legível. Capturas e medidas em `observations.json` e `analysis-preview.png`/`flow-*.png`.

## Validação e limites

- Compilação de todos os pacotes e verificação dos artefatos Electron/CSP: passou.
- Typecheck de todos os pacotes, renderer e Electron: passou.
- Lint: passou.
- Testes Node: 253 passaram. A suíte Vitest emitiu avisos de subprocessos ConPTY (`AttachConsole failed`), sem falhas nos casos executados; isso não foi usado como evidência de qualificação nativa.
- Suíte Vitest: 1.069 passaram; 3 casos de provedor pulados (212 arquivos; 209 passaram e 3 pulados).
- Electron: roteiro de interface passou, sem erro JavaScript observado; execução de provedor não foi solicitada pelo roteiro.

Os testes de execução usam o motor de produção com SQLite e uma CLI sintética, identificada como fixture. Eles comprovam o ciclo de execução e proteção das entradas; não qualificam qualidade de resposta nem autenticação de um modelo remoto. Após configurar a API, permanece a validação de credenciais, modelo, resposta real e consumo. Não foi alterada a configuração global das CLIs, não houve login, push, mudança na evidência congelada nem inclusão das mudanças paralelas de Histórico/Uso.

A memória semântica global entre projetos, contratos de artefatos mais ricos, ranking inteligente de sugestões e avaliação comparativa de modelos continuam propostas da pesquisa; esta entrega não os declara implementados. As qualificações nativas/performance pendentes do roadmap anterior também não são promovidas por este teste de renderer.
