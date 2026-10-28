# Diagnóstico WEB sanitizado

Status dos três provedores autenticados: NOT_QUALIFIED. Nenhum login, MFA, CAPTCHA, cookie, credencial ou conteúdo remoto privado foi automatizado ou inspecionado.

| Provedor | Evidência atual | Limite |
|---|---|---|
| ChatGPT | Página pública real carregou; Reconectar, continuar em superfície isolada, opções e desconectar/recriar foram exercitados | O proprietário relatou falha no Google e em e-mail/código. Não há erro público exato; causa de entrega/progresso continua UNDETERMINED. A allowlist atual exclui Google e popups são negados pelo produto. Isso não prova bloqueio do provedor ao Electron. |
| Claude | Página pública real carregou e exibe login; subframe hCaptcha permitido pela política já existente foi observado | Sem login/conversa reais; rota Google fora da allowlist incorporada. |
| Gemini | Página pública real carregou e exibe Sign in | Política atual admite gemini.google.com e exclui origens de autenticação Google; sem conversa autenticada. |

O probe registra somente origem, categoria e códigos quando disponíveis. Nesta navegação pública: {"NAV_START":17,"LOAD_FINISHED":10,"VIEW_DESTROYED":10,"REDIRECT":1}. Origens: https://chatgpt.com, https://claude.ai, https://newassets.hcaptcha.com, https://gemini.google.com. Nenhuma falha de carga ou certificado foi observada nesses percursos públicos; isso não diagnostica a tentativa privada anterior de e-mail/código. Foram observadas destruição e recriação da view ao trocar ou desconectar.

A tela bloqueada da galeria usa o controle existente de relato humano UNSUPPORTED, fundamentado nas falhas relatadas pelo proprietário. Não é uma nova resposta de política remota. AUTH_IN_PROGRESS significa página pública aberta para o usuário continuar; não significa credencial submetida ou autenticação concluída. O botão de confirmação de login permanece apenas relato humano, identificado como tal.

Sem alterações de user-agent, headers, allowlists, webSecurity, sandbox ou contextIsolation. A página incorporada é ocultada enquanto um diálogo local está aberto. Navegador externo é uma sessão distinta: abrir a página ou entrar lá não autentica a view Nodus. História WEB pertence ao provedor; captura local continua explícita. A rota embutida com Google não foi repetida nem contornada.
