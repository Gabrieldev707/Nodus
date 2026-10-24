# Nodus — correções da auditoria de telas

14/10/2026. Primeira passagem de correções validada; a auditoria original continua disponível em [screen-audit/REPORT.md](../screen-audit/REPORT.md). Esta entrega não fecha todos os trabalhos de integração nem certifica segurança de produção.

## Correções aplicadas

| Item | Comportamento entregue | Verificação |
| --- | --- | --- |
| Gemini | SVG colorido original do Google, sem recolorir o path; compartilhado por menus e identidades nos três temas. | Proveniência com SHA-256 em public/brand/GEMINI_COLOR_PROVENANCE.json; capturas claras/graphite/true-black, imagens carregadas. |
| A01 — Source → conversa | “Usar na conversa” anexa a Source escolhida ao rascunho nativo selecionado. Preserva texto, anexos e versão CAS; evita duplicação e limite acima de 50; sem envio automático. Se não houver conversa, cria uma local. | Testes de preservação, duplicação, seleção inválida e conflito CAS; pacote confirma fonte anexada e texto anterior intacto. |
| A02 — Uso | Uma linha por solicitação nativa; soma apenas tokens informados, separa entrada/saída e distingue zero de desconhecido. Conta mensagens salvas, separa Local/Conta/API/CLI e mantém custos desconhecidos quando não reportados. Os registros de blocos do Canvas não entram na soma de tokens. | Teste com resposta sintética 13 + 9 = 22 tokens, duas mensagens e uma solicitação; isolamento de projeto; nenhum token duplicado. Pacote confirma a mensagem local salva. |
| A04 — ChatGPT · Conta | Explicação visível antes da autorização e na barra conectada: uso compartilhado com Work/Codex; créditos extras dependem de autorização separada no ChatGPT. | Texto conferido com documentação oficial; tipos/build e apresentação no código. Login real não repetido. |
| A10 — Inspector | Consulta executor e perfil/versionamento da sessão gerenciada; botão leva aos controles existentes sem executar tarefa. Exibe estado de erro se a consulta falhar. | Bridge existente com escopo do projeto; typecheck/lint e suíte do desktop. A configuração continua nos controles próprios da sessão. |
| A11 — Seletores | Controle compartilhado com SVGs nas opções, seleção por teclado, typeahead, foco visível e Escape. Aplicado à conversa, conta/modelo ChatGPT, API/CLI do agente, perfis, Histórico, trechos antigos, Uso e assistência do Builder. Filtros sem identidade de provedor podem continuar nativos. | Pacote testa menu normal e dentro de dialog nativo; Escape fecha menu antes do dialog; seleção não muda ao cancelar; menus em 1320/980/720/400 px. |
| A12 — Blocos antigos | Inspector oferece prévia de tamanho confortável e aplicação explícita no modo Editar. Amplia apenas a dimensão insuficiente, sem reduzir bloco maior nem migrar silenciosamente os blocos salvos. Usa o histórico normal do editor. | Nota antiga 280×180 → 400×300 somente após aplicar; posição preservada. Nenhuma alteração de geometria no perfil do proprietário pelo teste. |
| A14 — Ambiente | Entrada de agentes ocupa uma linha própria e altura normal; cartões de fatos adaptam a grade. | Pacote verifica altura menor que 75 px; captura de Ambiente. |
| A13 — Performance, parcial | Painéis de Histórico, Uso, GitHub, Ambiente, conta e configurações carregam sob demanda. | Arquivo principal caiu de aproximadamente 1.327 para 960,43 kB minificado (282,45 kB gzip); o aviso de chunk acima de 500 kB permanece. |

O total de tokens é uma medição observada pelo aplicativo, não saldo do plano nem conversão para preço. Tokens de CLI permanecem explicitamente indisponíveis nesta tela. Contagens de solicitações não afirmam que o provedor efetivamente recebeu ou cobrou uma tentativa cancelada antes da autorização.

## Pendências preservadas

- **A03 — Identidade Nodus online:** ainda não há projeto/serviço de contas configurado. Google e código por e-mail permanecem indisponíveis. A configuração foi adiada pelo proprietário; nenhum cadastro ou envio de código simulado foi habilitado.
- **A05 — Proteção de dados para contas online:** SQLite não foi convertido para uma base criptografada. Isolamento entre identidades, proteção em repouso, backup e ciclo de sessão precisam de implementação e verificação antes de habilitar contas online. Credenciais existentes seguem no armazenamento protegido do sistema; esta passagem não altera o banco do proprietário.
- **A06 — Claude/Gemini WEB:** autenticação humana, duração da sessão e resposta real ainda precisam de qualificação. A melhoria dos ícones/menus não torna o login embutido compatível por si só.
- **A07 — Continuação Claude Code:** continua não suportada pelo contrato atual. A CLI oficial documenta resume, mas adaptador, identidade oficial, contrato de revisão e recuperação do Nodus precisam evoluir juntos; nenhum botão foi habilitado sem esse contrato. Claude Code estava indisponível no ambiente de teste.
- **A08 — Agente API com ferramentas:** o bloco API continua sendo conversa nativa e informa essa limitação. Um runtime autônomo com ferramentas, permissões e recuperação não foi criado nesta passagem.
- **A09 — Conectores:** Drive, Calendar, Gmail e pesquisa web continuam não implementados; precisam de integração própria e consentimentos específicos. O login de conta não habilita esses acessos.
- **A13 — Performance:** redução comprovada, mas o carregamento inicial ainda tem oportunidades. O alerta de tamanho não foi ocultado.

## Validação

- Regressão completa: **843 passaram, 0 falharam, 3 pendentes** já existentes. Após as últimas mudanças de UI, repetida a suíte desktop: **463 passaram, zero falhas**. Não somar as duas execuções como testes distintos.
- Typecheck de pacotes/Electron/renderer e build de produção isolados: passaram. Lint dos 25 arquivos TypeScript alterados: zero erros e avisos. Diff check passou.
- **17 capturas** em perfil sintético, quatro larguras, três temas e fechamento/reabertura. Zero exceções JavaScript, fetch de modelo e abertura de navegador externo no teste. Nenhuma execução de tarefa CLI.
- Os testes completos emitiram mensagens conhecidas de AttachConsole do ConPTY; nenhum caso falhou. A primeira tentativa de Ambiente usou limite de espera insuficiente; repetição com 45 s passou sem alterar o produto para mascarar a demora.
- 498 arquivos congelados EV14: zero divergências. Sem dependência, manifest, lockfile ou migração de dados adicionados. Nenhuma fase formal EV16 iniciada.
- O pacote de revisão foi gerado fora do checkout. Dados, credenciais e imagens privadas do proprietário não entram neste relatório.

## Evidência visual

![Menu da conversa com marcas coloridas](provider-menu.png)

![Seletor dentro de diálogo nativo](agent-menu.png)

![Uso em 400 px](usage-400.png)

![Prévia de tamanho de bloco antigo](size-preview.png)

## Estado de entrega

Checkpoint publicado preservado: **9fe7eb2ac0098003b41f6dc81149933ab7489df9**, branch codex/nodus-brand-integration, HEAD/upstream 0/0 na verificação. As correções desta passagem são alterações locais ainda não commitadas; não houve novo push. Consulte STATUS.json para o mapa de itens concluídos, parciais e abertos.

Referências primárias: [SVG colorido do Google](https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg), [uso do plano ChatGPT em outros aplicativos](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites), [CLI oficial do Claude Code](https://code.claude.com/docs/en/cli-reference). Os textos sobre limites foram consultados em 14/10/2026; elegibilidade e saldo dependem da conta e não foram inferidos pelo teste.
