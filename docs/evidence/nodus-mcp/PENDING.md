# Pendências — Conexões, MCP e contas de IA

Atualizado em 15/10/2026, após revisão do usuário. **A experiência solicitada permanece incompleta.** O usuário pediu que a infraestrutura ausente fosse anotada como faltante. Nenhum servidor, projeto OAuth, credencial ou conta foi criado nesta anotação.

## Infraestrutura faltante confirmada pelo usuário

| ID | Item | Estado | Consequência |
| --- | --- | --- | --- |
| INFRA-01 | Servidor/endereço HTTPS público para o MCP do Nodus | FALTANTE — usuário confirmou que ainda não tem | Não há URL pública operacional para adicionar em um cliente que precise alcançar o Nodus pela internet, como ChatGPT. O broker local não atende esse requisito. Um domínio próprio é opcional se a hospedagem fornecer um endereço HTTPS válido. |
| INFRA-02 | Projeto Google Cloud e cliente OAuth do Nodus | FALTANTE — usuário confirmou que ainda não tem | Autorização própria de Drive, Calendário e Gmail não está configurada. É necessário criar/configurar o projeto, as APIs, o consentimento e o cliente apropriado antes da validação com conta real. |

Registrar esses itens não equivale a contratar hospedagem, criar contas, ativar cobrança, conceder acesso ou concluir as integrações. Configurações e segredos devem ser inseridos no fluxo protegido do aplicativo, nunca neste documento ou no chat.

## Correções e funcionalidades solicitadas

| ID | Item | Estado |
| --- | --- | --- |
| MCP-01 | Conectar o Nodus a clientes de IA compatíveis em geral; Claude Code era apenas um exemplo | PENDENTE — remover o direcionamento exclusivo ao Claude Code. |
| MCP-02 | Oferecer link MCP copiável para clientes que aceitam URL | PENDENTE — implementar transporte, autorização e publicação; depende de INFRA-01 para uma URL pública operacional. Não apresentar localhost ou um endereço fictício como link pronto para ChatGPT. |
| MCP-03 | Mostrar prova de funcionamento no produto | PENDENTE — testar inicialização, descoberta de ferramentas e consulta ao projeto permitido; exibir resultado, data e estado observado. Serviço ligado, teste interno aprovado e cliente externo conectado são estados diferentes. |
| UX-01 | Refazer a experiência Conecte seu Nodus | PENDENTE — identidade Nodus/macOS, ícones, texto natural, configuração guiada e próximos passos claros; revisar o estado vazio criticado pelo usuário. |
| DATA-01 | Google Drive MCP | PENDENTE — autorização oficial, capacidades verificadas e consulta real; configuração Google ausente. |
| DATA-02 | Google Calendário MCP | PENDENTE — autorização oficial, capacidades verificadas e consulta real; configuração Google ausente. |
| DATA-03 | Gmail MCP | PENDENTE — autorização oficial, capacidades verificadas e consulta real; configuração Google ausente. Enviar e-mails exige uma solicitação específica; não está autorizado como parte da validação. |
| DATA-04 | Notion MCP | PENDENTE — fluxo OAuth e conexão ao servidor oficial; não depende do projeto Google. |
| AI-01 | Entrada e uso de Claude dentro do Nodus | PENDENTE — qualificar o fluxo oficial suportado, com retorno ao aplicativo e estados verdadeiros. Não reutilizar tokens do ChatGPT nem prometer equivalência entre login web, CLI e API. |
| AI-02 | Entrada e uso de Gemini dentro do Nodus | PENDENTE — qualificar o fluxo oficial suportado, com retorno ao aplicativo e estados verdadeiros. Não tratar login Google de Workspace como autorização automática para conversar com Gemini. |
| FUTURE-01 | Git diff por identidade de IA | FUTURO — a atribuição local existente é uma base; não há isolamento de worktree ou diff por ator entregue. |

## Critérios para dar como concluído

- Copiar uma URL real e adicionar o servidor a um cliente compatível, concluir sua autorização e observar uma consulta ao projeto permitido.
- Mostrar no Nodus a prova desse acesso, sem usar apenas o botão Ativar MCP ou um teste interno como confirmação de conexão externa.
- Recusar acesso a projeto não autorizado e bloquear novas operações após pausa/revogação.
- Conectar cada serviço com autorização oficial, testar uma consulta permitida e mostrar erros/precondições reais; presença de cartão, ícone ou URL não significa integração concluída.
- Validar Claude e Gemini pelo mecanismo que seus provedores suportem. Se não houver um fluxo equivalente ao solicitado, registrar a limitação antes de substituir a experiência por outra.

## O que a evidência anterior comprova

O relatório anterior qualifica a base local stdio em Windows, consultas, organização do Canvas, preparação/revisão de tarefas e os testes então executados. Esses resultados continuam sendo evidência desse escopo. **Não comprovam link público, cliente ChatGPT conectado, conta real nos quatro serviços, nem login nativo de Claude/Gemini.**

Referências verificadas na análise: [MCP no ChatGPT](https://developers.openai.com/api/docs/mcp), [OAuth para aplicativo Google](https://developers.google.com/identity/protocols/oauth2/native-app), [Google Workspace MCP](https://developers.google.com/workspace/guides/configure-mcp-servers), [Notion MCP](https://developers.notion.com/guides/mcp/overview).
