# Browser sign-in → native Conversation

Status: REAL_LOGIN_CONFIRMED_PRESENTATION_POLISH_VALIDATED. Visual AWAITING_HUMAN_REVIEW; conversa real NOT_QUALIFIED.

O proprietário descartou expressamente o fluxo de conversar no navegador e colar trechos. A autorização atual é usar Chrome/Edge como etapa de login e voltar a conversar no Nodus. Isso substitui o fallback dos relatórios anteriores.

Causa confirmada: openProvider apenas chamava o navegador na página inicial. Não havia callback, exchange de autorização nem conta nativa conectada. A rota WEB integrada do Google também estava fora da allowlist já existente. O texto de falha por e-mail/código não foi obtido, portanto nenhuma causa remota específica é presumida.

Implementado o [Sign in with ChatGPT oficial](https://developers.openai.com/siwc/token-sharing-open-source/sign-in): botão Continuar com ChatGPT, listener HTTP somente em 127.0.0.1 iniciado antes do navegador, state/nonce/PKCE por tentativa, client_id emitido pelo provedor, assinatura JWT/JWKS, issuer/audience/expiry/nonce e escopos de uso do plano validados. O identificador de instalação permanece estável; registros de conta são separados. Tokens ficam apenas no processo principal e em arquivo protegido pelo Windows; a bridge não os retorna. A janela Nodus recebe foco após o retorno. Login/MFA/consentimento ficam na página oficial, realizados pelo proprietário.

ChatGPT · Conta utiliza a Conversation nativa e o [endpoint público documentado](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference). A lista de modelos vem da conta autorizada. Inference ocorre somente no envio explícito e continua sujeita à permissão existente; store:false/stream:true, sem ferramentas ou execução de agente. A resposta é aceita após response.completed. API por chave continua separada. O login com conta usa plano ChatGPT quando elegível e autorizado; não promete inferência gratuita ou histórico do site. O provedor não concede acesso automático a conversas remotas por esse login.

Foram removidos os botões/textos de conversar externamente e colar no Nodus. O antigo estado de apresentação ChatGPT WEB abre a nova conexão de conta; os históricos e rascunhos nativos anteriores continuam disponíveis. Runtime WEB dos outros provedores mantém as proteções e allowlists existentes. Não houve imitação de user-agent, transferência de cookies ou redução de webSecurity.

Placeholders: inventário AST de 54 campos textuais, com instruções localizadas nos 53 editáveis. O único restante é a transcrição imutável de leitura. Cobre Conversation, notas, fontes, pesquisas, diagramas, biblioteca, formulários de perfil/layout/sessão, Terminal e instruções. Não altera conteúdos preenchidos ou lógica de execução. Contraste global usa text-secondary nos três temas existentes.

Validação: 829 testes em 178 arquivos, zero falhas; build/typechecks isolados e lint passaram. O harness real empacotado validou iniciar/cancelar login, callback assinado sintético, envio com permissão, resposta sintética dentro do Nodus, Source explícita e restart com conta protegida/histórico/rascunho. Nenhuma inferência real foi feita pelos testes. Os avisos AttachConsole dos helpers ConPTY apareceram, mas a suíte terminou com zero falhas.

498 hashes congelados permaneceram iguais. SQLite/migrations, Handoff/Agent/Result, Terminal e seis primitivas não foram reconstruídos. Nenhum benchmark EV14; EV16 NOT_STARTED. Para manter manifests/lockfile congelados, foi incorporado o grafo JWT/JWKS de jose 6.2.12, MIT, com integridade npm verificada e corpos publicados preservados; veja JOSE_PROVENANCE.md no diretório vendor. Nenhum script de instalação foi executado.

Imagens reais abaixo usam perfil sintético isolado; não comprovam autenticação com a conta do proprietário.

![Login de conta](screenshots/account-signed-out.png)

![Aguardando retorno do navegador](screenshots/account-browser-wait.png)

![Conversa nativa com resposta sintética](screenshots/account-native-fixture-chat.png)

![Restart no perfil sintético](screenshots/account-restart.png)

O pacote de revisão abre com o perfil normal preservado; o login real foi confirmado pelo proprietário em 2026-10-14 e pelas capturas de conclusão/conta conectada; uma resposta real ainda não foi qualificada. Alterações locais, sem commit ou push.


Acabamento posterior: tela de conclusão com logo/favIcon Nodus, tipografia de sistema, temas claro/escuro e layout responsivo; conexão interna com a marca Nodus; seletores de conta/modelo com rótulos e foco de 2px; superfície e placeholders dos campos revisados globalmente. Os 12 testes focados de autenticação/IPC passaram após a alteração; a suíte completa anterior de 829 testes não foi reexecutada para este acabamento. Confira [o relatório visual](POLISH.md).
