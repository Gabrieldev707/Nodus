# Acabamento da conexão Nodus

O login real funcionou e foi confirmado pelo proprietário em 14/10/2026. Suas capturas privadas não foram copiadas para o repositório. A presente revisão preserva o fluxo oficial e refina sua apresentação.

- Conclusão no navegador: logo e favicon existentes do Nodus, superfície central, fonte de sistema, cores próprias para claro/escuro e largura de 360px verificada. Página estática sem dados de conta, códigos ou URLs interpolados; sem dependências de rede.
- Conexão no Nodus: Nodus e ChatGPT identificados com suas marcas. Botão mantém “Continuar com ChatGPT”.
- Conta/modelo: campos identificados, controles suaves, seta discreta, seleção nativa por teclado e foco visível de 2px. Identificadores internos removidos das opções quando o rótulo já é distinto.
- Campos gerais: bordas/cantos e placeholders compartilhados. Inventário AST: 53 editáveis com placeholder; transcrição imutável excluída. Composer conserva sua superfície integrada.

Verificação: build/typechecks isolados; lint sem erros/avisos; 12 testes de autenticação/IPC sem falhas; aplicativo Electron empacotado com OAuth e resposta sintéticos, cancelamento, envio explícito, Source, persistência após restart, Pure Light/Graphite/True Black, Focus com 720px reais de largura e callback com 360px. O limite mínimo da janela do produto foi reduzido somente dentro do harness para testar o layout compacto; não foi alterado no produto. 498 hashes EV14 intactos. Suíte completa anterior: 829 testes; não repetida neste acabamento.

A captura visual abaixo usa perfil sintético. Ela não comprova inferência real. O login real é confirmado pelo relato e pelas capturas do proprietário; uma resposta real permanece NOT_QUALIFIED.

![Conclusão clara](screenshots/polish-login-light.png)

![Conclusão escura](screenshots/polish-login-dark.png)

![Conexão com as duas marcas](screenshots/polish-connection.png)

![Conta e modelo](screenshots/polish-controls.png)

![Focus compacto](screenshots/polish-compact.png)

A página hospedada pela OpenAI usa o registro dinâmico documentado em [Registration and sign-in](https://developers.openai.com/siwc/token-sharing-open-source/sign-in). A lista de parâmetros documentados não inclui um parâmetro de logo. Nenhum parâmetro não documentado ou alteração da página oficial foi introduzido; a logo foi aplicada nas superfícies do Nodus.

Alterações locais, sem novo commit ou push. EV16 NOT_STARTED.
