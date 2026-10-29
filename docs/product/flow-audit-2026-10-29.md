# Auditoria dos fluxos da Biblioteca no motor — 29/10/2026

Cada fluxo foi aplicado num projeto de teste (`C:dev_reviewlows`) com uma ideia realista, executado no motor, com arquivos selecionados onde a etapa pede arquivos e conversa/diagrama/navegador pulados. A tarefa do agente foi montada pela aprovação, sem enviar nada a nenhuma CLI.

Resumo: 34/34 aplicam sem erro; 20 chegam ao agente com a ideia do usuário na tarefa; 14 não têm etapa de agente (só documentos). Problemas transversais estão no fim.

| Fluxo | Etapas | O que pede do usuário | Agente | Nota |
|---|---|---|---|---|
| product_discovery | 4 | navegador, conversa | não | Termina em notas; sem execução. |
| web_app | 5 | conversa, diagrama | sim — tarefa 442 caracteres, 1 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. |
| feature | 5 | arquivos, conversa | sim — tarefa 517 caracteres, 2 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. Títulos de seção em inglês. |
| bug | 5 | arquivos, conversa | sim — tarefa 514 caracteres, 2 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. Títulos de seção em inglês. |
| research | 4 | navegador, conversa | não | Termina em notas; sem execução. |
| market | 4 | navegador, conversa | não | Termina em notas; sem execução. |
| competitors | 4 | navegador, conversa | não | Termina em notas; sem execução. |
| ux | 5 | navegador, conversa, diagrama | não | Termina em notas; sem execução. |
| architecture | 5 | arquivos, conversa, diagrama | não | Termina em notas; sem execução. |
| security | 5 | arquivos, diagrama, conversa | não | Termina em notas; sem execução. |
| onboarding | 4 | arquivos, conversa, diagrama | não | Termina em notas; sem execução. |
| refactor | 5 | arquivos, diagrama | sim — tarefa 522 caracteres, 2 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. Títulos de seção em inglês. |
| api | 5 | diagrama, arquivos | sim — tarefa 517 caracteres, 2 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. Títulos de seção em inglês. |
| release | 4 | arquivos, conversa | não | Termina em notas; sem execução. |
| existing_system | 6 | arquivos, conversa, diagrama | sim — tarefa 522 caracteres, 2 entradas | Tarefa curta: o objetivo é só o título genérico da etapa. Títulos de seção em inglês. |
| flow_product_discovery | 10 | navegador | não | Termina em notas; sem execução. |
| flow_web_app | 9 | navegador, conversa, diagrama | sim — tarefa 901 caracteres, 3 entradas | Ok. |
| flow_feature_delivery | 9 | arquivos, conversa | sim — tarefa 1089 caracteres, 5 entradas | Ok. Títulos de seção em inglês. |
| flow_bug_fix | 9 | arquivos, conversa | sim — tarefa 1158 caracteres, 5 entradas | Ok. Títulos de seção em inglês. |
| flow_ui_polish | 8 | arquivos, conversa | não | Termina em notas; sem execução. |
| flow_deep_research | 7 | navegador, conversa | não | Termina em notas; sem execução. |
| flow_competitor_analysis | 8 | navegador, conversa | não | Termina em notas; sem execução. |
| flow_conversation_execution | 8 | conversa, arquivos | sim — tarefa 778 caracteres, 3 entradas | Ok. Títulos de seção em inglês. |
| flow_builder_guided_plan | 8 | conversa, navegador | não | Termina em notas; sem execução. |
| flow_project_intake | 9 | arquivos, conversa | não | Termina em notas; sem execução. |
| arch_layer_review | 8 | arquivos, diagrama | sim — tarefa 2295 caracteres, 5 entradas | Ok. Títulos de seção em inglês. |
| arch_decision | 7 | arquivos, diagrama, conversa | não | Termina em notas; sem execução. |
| arch_new_system | 7 | diagrama | não | Termina em notas; sem execução. |
| arch_migration | 6 | arquivos, diagrama | sim — tarefa 881 caracteres, 3 entradas | Ok. Títulos de seção em inglês. |
| media_create_image | 6 | arquivos | sim — tarefa 1109 caracteres, 3 entradas | Ok. Títulos de seção em inglês. |
| media_edit_image | 6 | arquivos | sim — tarefa 1076 caracteres, 3 entradas | Ok. Títulos de seção em inglês. |
| media_edit_photo | 6 | arquivos | sim — tarefa 1070 caracteres, 3 entradas | Ok. Títulos de seção em inglês. |
| media_create_video | 6 | arquivos | sim — tarefa 691 caracteres, 2 entradas | Ok. Títulos de seção em inglês. |
| media_campaign | 8 | arquivos | sim — tarefa 728 caracteres, 2 entradas | Ok. Títulos de seção em inglês. |

## Problemas transversais

1. Notas criadas pelo fluxo contavam como concluídas sem o usuário escrever nada (corrigido: nota intocada pede revisão, com "Usar como está").
2. Etapas de agente dos blueprints simples (`web_app`, `feature`, `bug`, `refactor`, `api`, `existing_system`) mandam só "Implement explicitly" + entradas: falta dizer o objetivo concreto (a ideia do usuário entra só se uma nota anterior a contiver).
3. Títulos de etapa e seções da tarefa saem em inglês ("Etapa do fluxo: Implement explicitly", "Selected files:", "Elements:").
4. Etapas de Navegador são manuais: o fluxo para pedindo que o usuário cole o resultado.
5. Sobreposição: `feature`/`flow_feature_delivery`, `bug`/`flow_bug_fix`, `web_app`/`flow_web_app`, `research`/`flow_deep_research`, `competitors`/`flow_competitor_analysis`, `product_discovery`/`flow_product_discovery`.
6. Aplicar vários fluxos coloca todos numa única fileira longa no Canvas.
