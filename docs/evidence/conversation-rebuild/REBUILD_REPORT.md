# Conversation — entrega para revisão humana

**Visual: AWAITING_HUMAN_REVIEW. Autenticação ChatGPT/Claude/Gemini: NOT_QUALIFIED.**

Aplicada a direção estrutural da referência enviada: cabeçalho único, histórico lateral, conversa central e composer nativo no rodapé. Contexto, Sources, Handoff e configuração de sessão são secundários. WEB apresenta página oficial aberta ou um estado conciso com escolhas explícitas, sem composer local simulando o site.

A auditoria de causas está em [BASELINE_AUDIT.md](BASELINE_AUDIT.md); a distinção entre restrição local e erro desconhecido está em [WEB_DIAGNOSIS.md](WEB_DIAGNOSIS.md). As imagens reais estão em [REVIEW_GALLERY.md](REVIEW_GALLERY.md), sem mockups.

Validação: build/typecheck isolados passaram; 732 testes de regressão em 155 arquivos, zero falhas; três testes JSX existentes passaram; lint dos quatro TSX modificados sem erros/avisos e diff sem problemas de whitespace. A janela empacotada foi exercitada em inglês e português, dois tamanhos e três temas; seis pares nativo/WEB mantiveram um cabeçalho, controles e composer dentro da superfície. Simulação Chromium em 100%, 125% e 150% preservou o composer e entrada habilitada; não certifica todas as escalas físicas do Windows.

Canvas foi redimensionado pelo controle visível: 720×560 completo, 710×560 compacto, alvo 720×550 alcançado 720×551 compacto; retorno completo. Dimensão estrutural é independente do zoom. A quantização do cursor foi compensada no harness, sem alterar o limite do produto.

Histórico sintético de 1/20/50/100/200 mensagens carregou em 1/1/1/2/4 páginas; entrada e composer permaneceram utilizáveis. Ctrl+Enter salvou em conversa LOCAL sem chamada de modelo. Restart restaurou modo WEB Gemini e a conversa nativa selecionada, rascunho e anexo. Navegar não fez novas chamadas nativas: apenas dois envios explícitos anteriores usaram fixture de API interceptada, sem crédito real.

Source de ASSISTANT continuou EXTERNAL_INTEGRATION/UNTRUSTED_DATA, com hash canônico coincidente. O Handoff preservou instrução humana e contexto imutável; a revisão de execução foi cancelada. Perfil sintético: uma Source, um Handoff, dois itens de contexto, zero Runs e zero AgentSessions. Não houve atribuição de resposta real aos dados de fixture.

Observação de recursos com 200 mensagens carregadas: quatro processos Electron próprios, soma de working sets 723 MiB. Páginas compartilhadas podem ser contadas mais de uma vez; não é RAM única, prova de vazamento ou benchmark EV14. Há crescimento de DOM ao carregar explicitamente todo o histórico; a abertura continua limitada às últimas 50 mensagens.

Os 498 hashes EV14 permaneceram iguais; EV16 NOT_STARTED. Build portátil isolado; não substituiu distribuição instalada. Baseline ainda c880c5d, upstream 0/0; cinco alterações locais de produto e estes relatórios ainda não foram commitados ou publicados. A autorização antiga de push não foi reutilizada para esse trabalho.

## Notas provisórias

Avaliação do revisor sobre apresentação e navegação observadas; não constitui aceite humano. A nota de usabilidade nativa não representa usabilidade WEB autenticada.

| Dimensão | Nota |
|---|---|
| Identidade visual | 8.2 |
| Hierarquia | 8.4 |
| Conforto de leitura | 8.2 |
| Histórico | 8.3 |
| Experiência ChatGPT WEB autenticada | NOT_QUALIFIED |
| Experiência Claude WEB autenticada | NOT_QUALIFIED |
| Experiência Gemini WEB autenticada | NOT_QUALIFIED |
| Clareza WEB/API | 8.5 |
| Focus | 8.3 |
| Canvas | 7.6 |
| Clareza de autenticação | 8 |
| Usabilidade geral da apresentação nativa | 8.1 |
| Coerência estrutural com Flowly | 8.2 |

As notas visuais dependem da revisão do proprietário; nenhuma é aprovação ou pesquisa com usuários. Canvas recebe nota menor por continuar sujeito ao espaço/zoom e às barras gerais do ambiente. Login funcional, conversa real, logout e persistência autenticada dos provedores permanecem sem evidência.

Quatro skills instaladas em versão fixa e conferidas: frontend-design (Anthropic), react-best-practices, composition-patterns e web-design-guidelines (Vercel). Ver [FRONTEND_SKILLS.json](FRONTEND_SKILLS.json) para origem e hashes. São descobertas automaticamente no próximo turno.

**Parada:** entrega visual para avaliação humana; não avançar para MCP, Builder ou EV16.
