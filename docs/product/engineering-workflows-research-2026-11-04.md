# Nodus como ambiente de engenharia de software

Pesquisa e proposta de produto — 04/11/2026.

**Estado: ideias para discussão. Este documento não implementa funcionalidades, não muda a fila aprovada e não escolhe provedores ou infraestrutura.**

## 1. Direção recomendada

O Nodus pode ajudar uma pessoa a transformar uma ideia em um projeto compreensível, construir partes pequenas, verificar o que foi entregue e decidir como evoluir. Seu conhecimento sobre o projeto deve crescer durante esse trabalho.

O valor central seria a continuidade entre intenção, arquitetura, execução e evidência. O usuário conseguiria responder: o que estamos construindo, por que escolhemos esta estrutura, o que mudou, como foi verificado e qual é o próximo passo útil.

Isso permite uma experiência de engenharia sofisticada com entrada simples. Na primeira tela, a pessoa descreve o aplicativo e recebe um percurso adaptado. Conforme o projeto amadurece, o Nodus oferece revisões de arquitetura, segurança, experiência visual e desempenho com motivos concretos.

**Minha prioridade: memória de projeto revisável + recomendação contextual de fluxos + critérios verificáveis de entrega.** A especialização dos agentes deve se apoiar nesses três elementos.

## 2. O que o projeto já oferece

Esta leitura usa o código atual e os relatórios locais. Relatórios de outubro descrevem estados históricos; não devem substituir as correções posteriores.

| Área | Base existente | Evolução que proponho |
| --- | --- | --- |
| Arquitetura | Quatro fluxos: revisão de camadas, decisão/ADR, sistema novo/C4 e migração. Já há modelos de cenários de qualidade, alternativas, consequências e verificação. | Transformar os documentos produzidos em decisões, restrições e evidências reutilizáveis pelo projeto. |
| Biblioteca | Recipes com entradas/saídas lógicas, Blueprints versionados e Paths com objetivo. | Dar às saídas referências e critérios específicos, além do texto da etapa. |
| Sugestões do Builder | `suggestBlueprint` seleciona um fluxo a partir de padrões no texto da ideia. | Recomendar os próximos fluxos também a partir das decisões, mudanças e lacunas observadas no projeto. |
| Execução do fluxo | Ordem topológica; leitura automática de contexto salvo; execução exige aprovação; etapas interrompidas voltam a aguardar revisão. | Vincular cada tentativa a Run, revisão do código, entradas e resultados duráveis, com retomada controlada. |
| Contexto | Handoffs e snapshots; delimitação de dados não confiáveis; remoção de segredos; contratos em caminhos de execução. | Selecionar conhecimento por tarefa e mostrar por que cada item entrou. |
| Atualização | O motor já calcula uma impressão digital das entradas anteriores para avisar que uma etapa ficou desatualizada. | Estender o aviso a decisões, critérios e evidências de outros fluxos que dependem da mudança. |
| Diagramas | Editor, exportação Mermaid e mapa de imports locais JS/TS. | Relacionar estrutura pretendida, estrutura observada e regras verificadas. O mapa de imports atual não descreve sozinho dados, infraestrutura ou limites de confiança. |
| Visual | Fluxo UI Polish com evidência visual, alinhamento, espaçamento, hierarquia, controles e revisão. | Conectar o plano de melhorias a implementação opcional e comparação verificável da superfície escolhida. |
| Memória | Persistência de histórico, notas, Sources e contexto explícito. P2 do ROADMAP ainda descreve memória de projeto a construir. | Um conjunto revisável de fatos e decisões duráveis, com origem, validade, conflitos e seleção de contexto. |

Código consultado: [Library e sugestão](C:/dev/Nodus/packages/domain/src/library.ts), [fluxos de arquitetura](C:/dev/Nodus/packages/domain/src/architecture-flows.ts), [fluxos direcionados](C:/dev/Nodus/packages/domain/src/targeted-flows.ts), [estado e composição da tarefa](C:/dev/Nodus/packages/domain/src/flow-run.ts), [motor](C:/dev/Nodus/packages/core/src/flow-run-service.ts), [execução estruturada](C:/dev/Nodus/packages/orchestration/src/structured-run-service.ts) e [mapa de imports](C:/dev/Nodus/packages/orchestration/src/dependency-diagram.ts).

## 3. O que a pesquisa externa acrescenta

As referências abaixo fundamentam padrões de projeto. A aplicação ao Nodus nas próximas seções é minha proposta, não uma capacidade já entregue nem uma conclusão experimental sobre o produto.

| Referência primária | Ponto relevante | Aplicação sugerida |
| --- | --- | --- |
| [C4 — diagramas](https://c4model.com/diagrams) | As vistas têm níveis diferentes de abstração; contexto e containers costumam ser suficientes para muitas equipes. | Aproveitar o fluxo C4 existente, com profundidade proporcional ao projeto. |
| [arc42 — visão geral](https://arc42.org/overview/) | Documentação organiza objetivos, restrições, estrutura, comportamento, decisões, qualidade e riscos. | Criar uma ficha navegável do projeto e gerar documentos a partir do que foi realmente decidido. |
| [SEI — ATAM](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/) | Avaliação arquitetural relaciona objetivos de negócio, cenários de qualidade, riscos e trade-offs. | Pedir cenários concretos e comparar alternativas; evitar escolher uma arquitetura só pelo nome. |
| [AWS — processo de ADR](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html) | Decisões registram contexto e consequências; uma nova decisão aceita pode substituir a anterior preservando o histórico. | Fazer o ADR existente participar da memória corrente e da revisão de mudanças. |
| [GitHub — Spec Kit](https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/) | Especificar, planejar, dividir tarefas e implementar são atividades distintas com revisão. | Melhorar o percurso de criação e a passagem de uma etapa para a outra; não exige instalar o Spec Kit. |
| [Anthropic — padrões de agentes](https://www.anthropic.com/research/building-effective-agents) | Workflows previsíveis e agentes dinâmicos têm usos distintos; paralelização e avaliação precisam de propósito. | Manter o percurso principal compreensível e usar especialistas em tarefas delimitadas. |
| [Anthropic — engenharia de contexto](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) | Contexto finito precisa de curadoria; notas duráveis, recuperação e separação de contextos ajudam tarefas longas. | Cada agente recebe os conhecimentos necessários à tarefa e devolve conclusões rastreáveis. |
| [LangGraph — persistência](https://docs.langchain.com/oss/javascript/langgraph/persistence) | Estado de uma execução e conhecimento durável entre execuções têm papéis diferentes. | Separar checkpoint, memória do projeto e histórico. É uma referência de arquitetura, sem indicação de migrar o motor. |
| [LangGraph — tolerância a falhas](https://docs.langchain.com/oss/javascript/langgraph/fault-tolerance) | Retomar um nó pode repetir trabalho; efeitos externos exigem tratamento de idempotência e de resultado desconhecido. | Associar tentativas e efeitos a identidades duráveis; verificar o ocorrido antes de repetir uma ação. |
| [n8n — revisão humana de ferramentas](https://docs.n8n.io/advanced-ai/human-in-the-loop-tools/) | A revisão pode mostrar a ferramenta e seus parâmetros antes da execução. | Manter a aprovação ligada à operação concreta; aprovar um plano não deve aprovar qualquer ação futura. |
| [LangSmith Studio](https://docs.langchain.com/langsmith/studio) | O ambiente permite inspecionar grafo, estados intermediários e execuções. | Um inspetor de etapa que explica entradas, saídas e causa da falha, reaproveitando a experiência visual do Nodus. |
| [OWASP — modelagem de ameaças](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html) | Segurança acompanha o projeto desde o desenho e é revista conforme o sistema muda. | Um fluxo de segurança conectado a componentes, dados e operações específicas. |
| [OWASP ASVS](https://asvs.owasp.org/) | Requisitos verificáveis ajudam o desenho e o teste de aplicações web e serviços. | Selecionar verificações pertinentes ao escopo; um checklist preenchido não certifica toda a aplicação. |
| [W3C — WCAG 2.2](https://www.w3.org/TR/WCAG22/) e [Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) | Acesso por teclado e reorganização do conteúdo fazem parte da qualidade; diagramas podem exigir navegação bidimensional. | Validar formulários e painéis em pouco espaço, com tratamento específico para o Canvas. |
| [Google — Web Vitals](https://web.dev/articles/vitals) | Desempenho percebido na web envolve carregamento, interação e estabilidade visual. | Usar medidas adequadas ao aplicativo sendo criado; métricas web não substituem medir PTYs, memória e Canvas do Electron. |
| [Fitness functions — relato dos autores no site de Martin Fowler](https://martinfowler.com/articles/fitness-functions-data-products.html) | Características arquiteturais podem virar verificações contínuas; o artigo aplica a ideia a produtos de dados. | Adaptar o princípio a regras de dependência, contratos e limites do projeto. Essa adaptação ao Nodus é uma inferência de projeto. |

## 4. Ideias de produto, em ordem de valor

### 4.1. Uma ficha viva do projeto

Ao começar, o usuário informa o que deseja construir, para quem e qual restrição mais importa. O Nodus prepara uma ficha inicial com objetivo, jornada principal, escopo, dúvidas e próximos passos. Campos ainda desconhecidos ficam marcados como hipótese ou pendência.

Essa ficha evolui com arquitetura, modelo de dados, decisões, convenções, critérios de aceite e riscos. Uma decisão tomada num fluxo de arquitetura pode aparecer na ficha e ser reutilizada no próximo pedido.

Exemplo: “A primeira versão deve funcionar offline” deixa de ser uma frase perdida numa conversa. Uma proposta posterior de autenticação ou sincronização precisa explicitar sua compatibilidade com esse requisito.

**Entrega que demonstraria valor:** reabrir o projeto, pedir uma nova funcionalidade e receber um plano que usa as restrições revisadas, com links para sua origem e sem repetir toda a conversa inicial.

### 4.2. Memória compartilhada, com revisão e contexto por tarefa

Eu separaria três coisas na experiência:

- **Histórico:** o que aconteceu e foi dito, preservando proveniência.
- **Conhecimento vigente:** fatos, decisões e regras que o projeto aceita atualmente.
- **Contexto da tarefa:** o subconjunto selecionado para uma execução específica.

Um agente pode propor um novo fato. O Nodus mostra a fonte, a revisão do código, o alcance e o que ele substituiria. Conclusões contraditórias ficam visíveis para resolução; repetição por vários agentes não transforma uma hipótese em fato.

Cada item poderia registrar origem, versão, estado, escopo e relações. Exemplo: “Reservas pertencem ao cliente autenticado” se relaciona com requisito de privacidade, decisão de autorização, arquivos envolvidos e testes de isolamento.

A transferência entre agentes deveria mostrar: o que o próximo precisa saber, o que foi deixado de fora e onde consultar o material completo. O usuário pode corrigir ou retirar algo de envios futuros. Isso deve ser distinguido de apagar histórico ou dados já enviados a fornecedores.

**Começo pragmático:** entidades e relações explícitas sobre a persistência local existente, com busca por texto e metadados. Banco de grafos, embeddings e compartilhamento entre projetos podem ser avaliados depois de existir uma necessidade demonstrada.

### 4.3. Próximos fluxos sugeridos pelo estado do projeto

A recomendação deveria explicar seu motivo, as evidências usadas, o resultado esperado e se há execução ou somente análise. O usuário poderia ver o plano, executar depois ou dispensar a sugestão com justificativa.

| Sinal do projeto, confirmado ou apresentado como hipótese | Próximo fluxo sugerido | Resultado útil |
| --- | --- | --- |
| Ideia nova com jornadas ainda indefinidas | Descoberta e escopo | Primeira jornada, limites e critérios de aceite. |
| Projeto existente com estrutura desconhecida | Levantamento do projeto | Mapa observado, pontos de entrada e dúvidas. |
| Decisão arquitetural relevante em aberto | Decisão/ADR | Alternativas, razões e consequências. |
| Login ou papéis de acesso introduzidos | Segurança e autorização | Matriz de permissões e testes de acesso entre usuários. |
| Upload ou serviço externo adicionado | Dados e limites de confiança | Entradas, validação, falhas e controles a verificar. |
| Regra de camadas aparentemente violada | Revisão de arquitetura delimitada | Evidência, exceção conhecida ou correção pequena. |
| Tela ou jornada principal alterada | Visual, usabilidade e acessibilidade | Comparação de estados e tamanhos, com próxima ação clara. |
| Lentidão reproduzida | Diagnóstico de desempenho | Carga, medida inicial, hipótese e experimento. |
| Estrutura de dados alterada | Migração e recuperação | Compatibilidade, cópia de segurança e plano de retorno. |
| Preparação para distribuir | Revisão de entrega | Evidências presentes, ausências e riscos aceitos. |

O primeiro mecanismo pode usar regras transparentes sobre o estado do projeto. Um modelo pode ajudar a interpretar uma intenção ambígua e explicar uma recomendação, enquanto o motor confere se o fluxo existe e suas dependências estão disponíveis.

Eu mostraria uma recomendação principal e poucas alternativas. Uma nova mudança relevante pode reabrir uma sugestão antes dispensada, explicando o que mudou. A recomendação deve receber os estados “ainda não verificado” e “dados insuficientes” quando faltam evidências.

### 4.4. Etapas com entregas e critérios claros

Os tipos lógicos atuais são uma boa base. Acrescentaria, conceitualmente, uma descrição mais precisa da entrega:

| Etapa | Precisa receber | Deve entregar | Critério de verificação |
| --- | --- | --- | --- |
| Planejar arquitetura | Objetivo, restrições e jornadas | Estrutura proposta, alternativas e pendências | Responsabilidades e consequências revisadas. |
| Implementar uma fatia | Requisitos aprovados, decisões vigentes e escopo | Alterações identificadas e resumo | Critérios de aceite exercitados na revisão correspondente. |
| Revisar segurança | Componentes, dados, limites e mudança | Achados com origem e controles propostos | Verificações do escopo executadas, ou ausência declarada. |
| Melhorar interface | Superfície, referências e estados | Plano visual ou variante implementada | Comparação funcional/visual com critérios acordados. |

“Etapa encerrada”, “agente terminou”, “critério verificado” e “usuário aceitou o risco” precisam continuar distinguíveis. Pular uma etapa pode ser uma escolha válida, mas não deve gerar a evidência que ela produziria.

É possível preservar os Paths existentes: novos contratos podem ser opcionais e versionados; um resultado textual antigo aparece com sua qualificação original, sem ganhar automaticamente o estado de verificado.

### 4.5. Arquitetura ligada à realidade do código

Os fluxos de C4, ADR e camadas já existem. Eu conectaria suas entregas para formar um percurso de engenharia reutilizável:

1. Registrar a estrutura pretendida e seus motivos.
2. Inspecionar a estrutura observada no código.
3. Relacionar desvios a regras, evidências e exceções.
4. Propor uma mudança pequena ou justificar manter a situação.
5. Criar ou reaproveitar verificações pertinentes.
6. Atualizar o conhecimento vigente e apontar o que ficou desatualizado.

Exemplos de regras propostas para um projeto: o domínio não importa a interface, um módulo não acessa diretamente o armazenamento de outro, contratos publicados mantêm compatibilidade e um limite acordado de desempenho continua atendido.

Uma regra de dependência pode ser verificada por análise estática; uma regra de comportamento exige outro tipo de teste. Nenhuma das duas comprova, isoladamente, a qualidade de toda a arquitetura.

Também manteria visões distintas para **o fluxo de trabalho**, **a arquitetura do aplicativo** e **as relações de conhecimento**. Uma seta entre agentes, um import e uma relação “esta decisão depende desta evidência” têm significados diferentes, mesmo quando aparecem no mesmo ambiente.

### 4.6. Especialistas por responsabilidade e entrega

Papéis úteis seriam produto, arquitetura, interface, implementação e revisão. Eles podem usar o mesmo modelo ou fornecedores diferentes; a definição do papel e do contexto importa mais que o nome da persona.

Uma tarefa para cada papel precisa delimitar objetivo, entradas, responsabilidades, ferramentas permitidas, entrega esperada e condição de término. O revisor devolve achados com evidências e divergências, em vez de uma aprovação genérica por concordância com o implementador.

Eu começaria com um planejador, um executor e um revisor. Leitura e análise independentes são candidatas à paralelização. Escrita concorrente precisa de escopo e isolamento de checkout, identificação de conflitos e integração posterior; na ausência disso, a fila de escrita deve ser serial.

Uma coordenação maior faria sentido quando um teste demonstrar ganho de qualidade ou tempo que compense custo, espera e esforço de integração. O primeiro passo não precisa ser lançar vários agentes em toda tarefa.

### 4.7. Um fluxo de melhoria visual que produz comparação

Evoluiria o UI Polish existente para atender pedidos como “deixa este aplicativo mais bonito e fácil de usar” de maneira específica:

1. Escolher a jornada e as superfícies envolvidas.
2. Reunir estados atuais e referências autorizadas.
3. Registrar problemas de hierarquia, espaçamento, tipografia, contraste e conteúdo.
4. Apresentar alternativas visuais com os motivos das escolhas.
5. Permitir um plano sem código ou uma implementação delimitada aprovada pelo usuário.
6. Comparar antes/depois com o mesmo estado, tamanho e tema.
7. Verificar teclado, conteúdo realista, espera, erro, vazio e sucesso.

O ganho visual deveria preservar o comportamento aprovado. Uma captura bonita com dados ideais não substitui exercitar os estados difíceis da jornada.

No próprio Nodus, seguiria a matriz já descrita no DESIGN: 1320, 980, 720 e 400 px. Em largura reduzida, inspetor e tarefa poderiam ocupar uma vista própria. O Canvas mantém pan/zoom; textos, formulários e ações ao redor continuam utilizáveis. Essa matriz de produto é diferente da qualificação completa de acessibilidade, DPI e dispositivos reais, ainda pendente.

### 4.8. Segurança como parte do desenho e da evolução

Segurança deve aparecer no desenho inicial conforme os dados e operações do aplicativo, e ser revisitada quando uma mudança altera a exposição. A revisão posterior à implementação pode aprofundar verificações que ainda não eram possíveis no planejamento.

Uma entrega útil do fluxo incluiria dados relevantes, atores, limites de confiança, casos de abuso, controles escolhidos e evidências de teste. Exemplo: “cliente A não acessa a reserva do cliente B” é uma verificação concreta; “revisão de segurança concluída” é uma descrição insuficiente do que foi examinado.

O próprio Nodus precisa preservar a fronteira entre conteúdo pesquisado e instruções autorizadas. Memórias ou saídas de agentes não devem conceder permissões. Execução local deve informar o isolamento realmente oferecido pelo executor. A lacuna atual de `workspace-write` do Claude no Windows permanece uma dependência de engenharia para expandir autonomia.

### 4.9. Continuidade e observação da execução

Para trabalhos longos, o usuário deveria conseguir abrir uma etapa e ver a entrada usada, revisão do projeto, agente/modelo observado, permissões, tentativa, alterações, resultado e verificações associadas. Informação não informada pelo fornecedor deve aparecer como desconhecida.

Cada tentativa precisaria ser distinguida de sua tarefa. Retomar deve consultar o estado persistido e verificar efeitos já produzidos. Uma operação cujo resultado ficou incerto exige reconciliação, não uma repetição silenciosa.

Também proporia limites visíveis de chamadas, duração e iterações. O número máximo deve depender da tarefa e da configuração do usuário. Interromper um trabalho preserva o que já foi produzido e explica o que falta revisar.

### 4.10. Melhorar a experiência de começar do zero

O projeto novo pode abrir com ambientação útil: objetivo resumido, jornada inicial, perguntas ainda abertas, um espaço de arquitetura e um primeiro fluxo sugerido. Em um repositório existente, o Nodus começa por observação e distingue o que encontrou do que propõe mudar.

A pessoa pode alternar entre visão guiada da tarefa, Canvas e visão do projeto. A primeira experiência destaca o próximo passo e deixa documentos e conexões disponíveis para aprofundar. Antes de criar arquivos ou aplicar um fluxo, mostra o que será acrescentado.

Um resumo do projeto poderia mostrar observações separadas: decisões pendentes, riscos relevantes, verificações desatualizadas e tarefa em andamento. Evitaria uma nota única de “qualidade do software”: várias dimensões continuam desconhecidas e a importância delas muda conforme o projeto.

## 5. Exemplo de percurso: aplicativo de agendamentos

Exemplo hipotético para ilustrar a proposta, sem escolher stack ou implementar um aplicativo.

```mermaid
flowchart TD
  I[Ideia de aplicativo] --> E[Objetivo, jornada e restricoes]
  E --> A[Arquitetura, dados e riscos iniciais]
  A --> P[Plano de uma fatia utilizavel]
  P --> H[Revisao do plano e da execucao]
  H --> C[Implementacao delimitada]
  C --> V[Testes e evidencias]
  V --> R[Revisao e proximos passos]
  R --> S[Seguranca e autorizacao]
  R --> U[Visual e acessibilidade]
  R --> D[Desempenho quando houver sinal]
  S --> M[Conhecimento revisado do projeto]
  U --> M
  D --> M
  M -. proxima tarefa .-> A
```

**Entrada:** “Quero um aplicativo para profissionais oferecerem horários e clientes reservarem.”

**Primeiro esclarecimento:** quem usa, qual é a jornada essencial e quais restrições importam. Como hipótese inicial, listar horários e efetuar uma reserva pode ser uma fatia; cobrança, campanhas e relatórios avançados podem ficar fora dela. A pessoa revisa essa hipótese.

**Arquitetura:** explicitar responsabilidades de disponibilidade, reserva e identidade, além de dados, canais e dependências. Comparar estruturas proporcionais à escala e ao time. Uma separação em módulos pode bastar; qualquer distribuição em serviços precisa de uma razão ligada às restrições.

**Critérios concretos:** impedir dupla reserva do mesmo horário, separar os dados de cada cliente, informar conflito de disponibilidade e permitir concluir a jornada escolhida. Essas decisões alimentam as tarefas e a revisão.

**Construção:** dividir o trabalho em partes que possam ser executadas e verificadas. Cada agente recebe o objetivo, as decisões vigentes e as evidências pertinentes. A execução usa os controles aprovados do Nodus.

**Próximos passos exemplificados:**

| Sugestão exibida | Motivo apresentado | Entrega esperada |
| --- | --- | --- |
| Revisar autorização | O aplicativo passou a ter clientes e profissionais com dados próprios. | Matriz de acesso e testes de isolamento. |
| Melhorar a jornada de reserva | A tela principal precisa lidar com horários ocupados, espera e erro. | Antes/depois, estados e exercício em tamanhos escolhidos. |
| Medir consulta de disponibilidade | Foi reproduzida uma espera sob uma carga definida. | Medição inicial, hipótese e experimento comparável. |

O próximo trabalho reutiliza as decisões aceitas e consegue apontar quando uma delas deixou de valer. O usuário mantém a escolha sobre prioridade, execução e riscos aceitos.

## 6. Como isso caberia na arquitetura atual do Nodus

Proposta conceitual, sem exigir troca de framework ou implementação imediata:

| Fronteira existente | Responsabilidade a acrescentar ou evoluir |
| --- | --- |
| Domain | Conceitos de decisão, evidência, critério, contexto selecionado e recomendação com motivo. |
| Persistence | Versões, relações e origem desses registros, mantendo migrações e histórico. |
| Core/orquestração | Seleção de contexto, regras de recomendação, verificação de dependências e coordenação de tentativas. |
| Adaptadores | Contratos de ferramentas e executores, com capacidades efetivas e observação do resultado. |
| IPC | Validação de escopo e de entrada; as operações novas seguem a matriz de confiança já estabelecida. |
| Interface | Ficha do projeto, próximo passo, revisão de memória e inspeção de entregas. |

A relação central seria rastreável: **requisito → decisão → tarefa → execução → evidência**. Uma mudança marca os registros dependentes para revisão, sem apagar o que foi verificado na versão anterior.

O ponto de partida pode continuar local, com os serviços e o SQLite existentes. Busca semântica, serviços remotos e coordenação distribuída precisam demonstrar uma vantagem para o uso real antes de aumentar a infraestrutura.

## 7. Sequência que eu escolheria

As prioridades abaixo são estimativas qualitativas de projeto. Não são prazos, contratação ou autorização para implementar.

| Etapa proposta | Entrega | Valor esperado | Dependência principal |
| --- | --- | --- | --- |
| Base de confiança | Fechar correções e qualificar os caminhos usados no dia a dia. | Sustenta o uso real. | Sessão nativa observável, executores e medições pertinentes. |
| 1. Continuidade do projeto | Ficha, decisões revisáveis, origem e seleção de contexto. | Reduzir repetição e contradições entre tarefas. | Persistência e experiência simples de revisão. |
| 2. Próximo passo explicado | Poucas recomendações por estado, reutilizando os fluxos existentes. | Ajudar a conduzir o trabalho. | Sinais do projeto e histórico de sugestões. |
| 3. Entrega verificável | Relacionar critérios, Run, revisão e evidências. | Tornar claro o que está comprovado. | Contratos e observação durável. |
| 4. Percursos de arquitetura e visual | Aplicar a base aos fluxos existentes e ao cenário de criação de aplicativo. | Demonstrar o benefício completo. | As três etapas anteriores. |
| 5. Mais especialização e paralelismo | Coordenação de agentes onde houver ganho demonstrado. | Ampliar capacidade mantendo compreensão e controle. | Isolamento, integração e orçamento. |

Eu avaliaria primeiro os cenários “começar um aplicativo pequeno” e “melhorar uma tela de um projeto existente”. Ambos precisam atravessar planejamento, execução, revisão e reutilização de conhecimento.

## 8. Como saber se a proposta está funcionando

Antes de escolher metas numéricas, recolher uma linha de base com tarefas representativas. Medidas candidatas:

- O usuário consegue retomar um projeto e descobrir objetivo, decisões e pendências?
- Quantas informações precisam ser repetidas na próxima tarefa?
- A recomendação apresenta um motivo verificável e é considerada útil pelo usuário?
- Uma mudança de requisito identifica corretamente decisões e evidências afetadas?
- Cada entrega pode ser ligada à revisão do projeto em que foi observada?
- O agente respeita o escopo e os critérios aprovados?
- O fluxo evita misturar projetos e trata contradições e referências antigas?
- A melhoria visual preserva a jornada e funciona nos estados e tamanhos escolhidos?
- A coordenação entre agentes melhora o resultado quando comparada a uma execução mais simples, considerando custo e integração?

Usaria casos negativos junto dos casos de sucesso: fonte contraditória, memória antiga, etapa pulada, reabertura após interrupção, contexto incompleto, revisão do código alterada depois da prévia e dois agentes propondo mudanças incompatíveis.

## 9. Correções existentes e limites desta pesquisa

As correções continuam com sua autorização e critérios próprios. A pesquisa reforça priorizar: responsividade e DPI reais; percurso com provedores reais; comportamento de retomada; medições de desempenho; revisão dos controles nativos; e isolamento efetivo de execução no Windows. Este documento não fecha essas pendências.

Nenhum código funcional foi modificado para elaborar a proposta. Não foram instalados frameworks, criados agentes paralelos, acionados provedores, feitos logins ou alteradas integrações congeladas. A memória corrente do projeto também não foi automaticamente criada ou preenchida por estas sugestões.

A pesquisa é qualitativa: combina documentação primária com inspeção do Nodus. Não é uma prova comparativa de mercado, validação de usabilidade com participantes nem demonstração de que múltiplos agentes melhoram qualquer tarefa.

**Escolha que eu defenderia para a próxima discussão:** um projeto pequeno percorrendo memória revisável, sugestão contextual e verificação de entrega. Esse percurso permite julgar a proposta pelo uso, preservando a arquitetura e os fluxos que o Nodus já tem.
