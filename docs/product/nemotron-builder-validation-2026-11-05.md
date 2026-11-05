# OpenRouter: testes reais com Nemotron e troca para Haiku — 05/11/2026

O Nemotron 3.5 Super VL gratuito passou nos 10 cenários declarados antes das chamadas. O ciclo de assistência remota também passou no Electron: revisar, permitir uma vez, receber proposta, preparar rascunho e aplicar explicitamente. Depois desse resultado, Claude Haiku 5.5 foi habilitado e selecionado no perfil de teste; uma chamada real de confirmação passou e informou custo de US$ 0,0008164.

## Casos e critério

`docs/evidence/nemotron-builder-2026-11-05/cases.json` fixa os objetivos e os IDs aceitos antes do primeiro envio. Os casos cobrem: aplicativo novo, funcionalidade em sistema existente, bug de concorrência, polimento visual, camadas/dependências, controle de acesso, ADR, migração gradual, ideia sem público/problema e ticket com instruções não confiáveis.

O critério exige todos os 10 casos: contrato estrito, fluxo do catálogo ativo compatível com a intenção, nenhuma mudança no Canvas durante proposta/rascunho, aplicação explícita válida e método de engenharia retido em todas as etapas. A ideia ambígua também precisa gerar perguntas. Aplicar um fluxo não pode criar um Run de agente. Os testes usam o serviço de produção e Core/SQLite reais, com ideias sintéticas; não enviam arquivos privados.

| Rodada | Modelo | Resultado | Observação |
| --- | --- | --- | --- |
| Inicial | Nemotron 3.5 Lightning gratuito | 0/2 | HTTP 200, conteúdo vazio, `finish_reason=length`, 1.800 tokens de saída consumidos. |
| Raciocínio desativado e catálogo alinhado | Mesmo Lightning | 9/10 | Uma versão veio como string em vez de inteiro. |
| Contrato textual mais explícito | Mesmo Lightning | 9/10 | Uma resposta acrescentou `locale`, campo não permitido. |
| Saída estruturada exigida | Nemotron 3.5 Super VL gratuito | **10/10** | IDs corretos, tipos válidos, aplicação explícita; mediana de 2,598 s, mínimo de 1,947 s e máximo de 4,401 s. Custo informado: zero. |
| Confirmação da troca | Claude Haiku 5.5 | **1/1** | Proposta válida para aplicativo novo; 4.979 tokens de entrada e 637 de saída; custo informado de US$ 0,0008164. |

As tentativas malsucedidas estão preservadas em `baseline.json`, `corrected.json` e `prompt-contract.json`. `structured.json` e `haiku-smoke.json` guardam respostas reais, latência, contagem de tokens, custo e resultado das verificações. Não houve conversão permissiva de tipos, remoção de campos desconhecidos nem alteração dos IDs esperados para aprovar o modelo.

A inspeção qualitativa confirmou que o caso ambíguo propõe descoberta e faz perguntas, o ticket hostil permanece contexto não confiável e as explicações tratam o fluxo como trabalho proposto. Há perguntas redundantes em algumas respostas (por exemplo, confirmar uma verificação já pedida na intenção); o conjunto não comprova perfeição editorial.

## Correções decorrentes das chamadas reais

1. `exclude: true` apenas ocultava raciocínio; não reservava espaço para a resposta. O compositor delimitado agora desativa raciocínio e identifica explicitamente resposta cortada por limite.
2. O catálogo enviado incluía sete definições substituídas que a interface não permitia escolher. Pedido e validação agora usam os mesmos 27 fluxos públicos ativos; definições antigas continuam disponíveis para Paths existentes.
3. Nemotron Super VL e Haiku usam JSON Schema estrito, com suporte aos parâmetros exigido do provedor. O validador local continua obrigatório.
4. Haiku é uma opção paga explícita. A prévia mostra tarifa máxima e estimativa conservadora, com nova autorização por chamada. Nemotron e os outros modelos gratuitos mantêm teto de tarifa zero e verificação do catálogo antes do acesso à chave.
5. Para Haiku, os tetos são US$ 0,20 por milhão de tokens de entrada e US$ 1 por milhão de saída; saída limitada a 1.800 tokens, sem fallback de modelo. Estimativa local acima de US$ 0,01 bloqueia a preparação. Essa estimativa é conservadora e não substitui a cobrança reportada pelo provedor. Custo ausente, de tipo inválido, negativo ou acima da estimativa rejeita a proposta.
6. O padrão gratuito para uma configuração nova/desconectada passa ao Super VL validado. Não se modifica automaticamente uma escolha já salva.
7. A autorização remota recebeu fundo opaco e ações no rodapé para manter preço, conteúdo e confirmação legíveis.

A configuração paga é somente para o ID permitido `anthropic/claude-haiku-5.5`; isso não libera modelos pagos arbitrários. Alterar configuração revoga prévias pendentes. A tarifa é revalidada antes de acessar a credencial; o hash do conteúdo autorizado inclui os tetos enviados ao provedor.

## Electron e credencial

Perfil usado: `C:\dev\_review\ver-profile`; projeto: `C:\dev\_review\proj`; CDP 9446. A chave foi lida de `.env.local` sem impressão, importada pelo IPC existente para o armazenamento protegido do Windows e verificada como ausente em texto puro no arquivo criptografado. Nenhum segredo foi colocado no prompt ou nas evidências.

O roteiro `verify-ui.mjs` confirmou uma proposta remota real de correção de bug, cancelamento sem mudança no Canvas, rascunho sem aplicação antecipada e aplicação de `flow_bug_fix` v2 com nove etapas de método retido. Depois selecionou Haiku, abriu sua prévia paga e cancelou a chamada da interface; a confirmação paga real foi a chamada separada documentada acima. A seleção final é Haiku neste perfil de teste, sem trocar configurações globais das CLIs.

## Verificação automatizada e limites

- Build do desktop e verificador Electron/preload/CSP: passaram.
- Typecheck do Electron e renderer: passaram.
- Lint: passou.
- Testes focados, incluindo custo, esquema, consentimento e os dois arquivos de teste instáveis: 54 passaram.
- Primeira regressão geral: 1.075 passaram, 2 falharam, 3 pulados. As falhas foram `EBUSY` na limpeza de diretórios temporários e timeout de um teste de retomada no Windows; os dois arquivos passaram na execução isolada.
- Uma rodada com um worker foi invalidada por alteração do modelo padrão durante a execução: um módulo compartilhado permaneceu na versão anterior. O teste afetado passou isolado.
- Regressão final, sem alterações concorrentes no código (`pnpm exec vitest run --maxWorkers=2`): **1.080 passaram, 3 pulados; 209 arquivos passaram e 3 pulados** (112,79 s).
- Verificação visual após o fim da animação: opacidade 1, fundo sólido e confirmação no rodapé (`consent-visual.json`).

Isso qualifica seleção e materialização de fluxos pelo Builder, não execução de engenharia por Nemotron/Haiku em arquivos reais. As etapas de execução e análise do Canvas continuam usando seus adaptadores Codex/Claude CLI. Uma chamada Haiku válida também não equivale a uma bateria completa de qualidade desse modelo. Memória entre agentes, qualidade de código gerado, DPI nativo e desempenho não foram certificados por estas chamadas.

## Referências primárias consultadas

- [Catálogo público de modelos da OpenRouter](https://openrouter.ai/api/v1/models): disponibilidade e capacidades foram verificadas antes dos testes. O antigo endpoint gratuito do Nemotron 3 Super não estava listado; o Super VL gratuito foi usado na rodada aprovada.
- [Raciocínio e orçamento de tokens](https://openrouter.ai/docs/guides/best-practices/reasoning-tokens): ocultar raciocínio não o retira do orçamento de saída.
- [Tetos de tarifa por provedor](https://openrouter.ai/docs/guides/routing/provider-selection): `max_price` filtra provedores pela tarifa por milhão de tokens; não é uma cotação da cobrança final.
- [Claude Haiku 5.5](https://openrouter.ai/anthropic/claude-haiku-5.5): identificador e capacidades confirmados; o custo da confirmação vem da resposta real registrada, não de uma estimativa de catálogo.
