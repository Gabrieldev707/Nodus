# Nodus — checkpoint de 14/10/2026

Este commit fecha o checkpoint na branch **codex/nodus-brand-integration**. Foram organizados todos os **247 arquivos que estavam pendentes** em commits de código, interface e documentação. As 50 capturas históricas de EV14, já redigidas, estão em commits próprios; seus resultados não foram reclassificados.

Baseline: c880c5db2f35113346f51e92da2279ee21c25472. São **26 commits novos**, incluindo este registro. Nenhum instalador, banco, perfil de conta, cache, credencial ou screenshot privado de login foi incluído. Não foi feita alteração no protocolo dos experimentos nem nos arquivos congelados.

## Sequência dos commits

| # | Commit | Assunto | Arquivos |
| --- | --- | --- | ---: |
| 1 | [519be9dc](https://github.com/Gabrieldev707/Nodus/commit/519be9dcc8690433a211d9ac6ee0bf3d1c8712e8) | chore(auth): vendor licensed JWT and JWKS verification subset | 17 |
| 2 | [cd63dea5](https://github.com/Gabrieldev707/Nodus/commit/cd63dea5cff495cc0a82496aaa6ce4102903f612) | feat(design): centralize provider identity icons and official brand assets | 8 |
| 3 | [bcb73381](https://github.com/Gabrieldev707/Nodus/commit/bcb7338116db0ca78183cc4e44e84fc895816fde) | fix(i18n): standardize Portuguese and English field hints | 4 |
| 4 | [60474730](https://github.com/Gabrieldev707/Nodus/commit/60474730742925f124ca140a39bcd6f2119d40cd) | feat(domain): define Canvas agent binding and ChatGPT account contracts | 3 |
| 5 | [9605dfb4](https://github.com/Gabrieldev707/Nodus/commit/9605dfb42f49fe2ebcb2667366e3ea1beed98483) | feat(core): bind Canvas primitives to managed agent sessions | 3 |
| 6 | [c212b5b2](https://github.com/Gabrieldev707/Nodus/commit/c212b5b2885bb55869dfdc3f863b03930b0e2efe) | feat(flows): add agent steps and shared composition geometry | 5 |
| 7 | [cdb0d07b](https://github.com/Gabrieldev707/Nodus/commit/cdb0d07bb6186a8b84f44a820655a45a8c5744bf) | feat(auth): return official ChatGPT sign-in to native conversation | 8 |
| 8 | [4a4bbc2b](https://github.com/Gabrieldev707/Nodus/commit/4a4bbc2b3abf894f3d72a60e05151d0a0ac3f6ec) | feat(ipc): expose scoped account and Canvas agent operations | 4 |
| 9 | [b0ad181b](https://github.com/Gabrieldev707/Nodus/commit/b0ad181b865dbf02ff8c2597c04ba0398e4febe9) | fix(web): improve embedded provider recovery and explicit session controls | 5 |
| 10 | [9e077017](https://github.com/Gabrieldev707/Nodus/commit/9e0770170af8fa8d7436faba7b1b2d2c9808d60a) | feat(conversation): integrate account chat and refine saved conversation UX | 3 |
| 11 | [238cac43](https://github.com/Gabrieldev707/Nodus/commit/238cac43325ad1cb228c5897c245701fc7d0b969) | feat(canvas): add agent blocks editable notebook notes and responsive Builder | 17 |
| 12 | [83a8dc20](https://github.com/Gabrieldev707/Nodus/commit/83a8dc2008e08265095f6c286e13e158bc4e1044) | feat(account): add Nodus sign-in and account creation presentation | 2 |
| 13 | [daf518d2](https://github.com/Gabrieldev707/Nodus/commit/daf518d28f2a0ae9678be27afe73f5e4b7b0b216) | fix(navigation): preserve drafts and wire account and agent entry points | 5 |
| 14 | [f77bba10](https://github.com/Gabrieldev707/Nodus/commit/f77bba10e1548a5d7d6ac1f77796428010d003a4) | fix(context): complete field hints and executor identity labels | 10 |
| 15 | [1bd3b5cb](https://github.com/Gabrieldev707/Nodus/commit/1bd3b5cb524728a1c35a6737e8293b07509465b0) | fix(workspace): route connections internally and label usage and history | 6 |
| 16 | [ed7b499a](https://github.com/Gabrieldev707/Nodus/commit/ed7b499ad23e09935c53a0a209166333bab6ecd2) | docs(web): preserve provider qualification and public diagnostics | 10 |
| 17 | [cc0c5a9f](https://github.com/Gabrieldev707/Nodus/commit/cc0c5a9fc5751f710d842fc2f874cb41349e26cb) | docs(conversation): record rebuild validation and synthetic UI gallery | 38 |
| 18 | [d7c2234c](https://github.com/Gabrieldev707/Nodus/commit/d7c2234cef185e1a11e0a5640c53e93badb8ad86) | docs(auth): record ChatGPT browser recovery and callback polish | 12 |
| 19 | [47672ab1](https://github.com/Gabrieldev707/Nodus/commit/47672ab1dd466dab576340728dad46a8fd3037a3) | docs(canvas): record agent note and responsive dock qualification | 10 |
| 20 | [94bc7a94](https://github.com/Gabrieldev707/Nodus/commit/94bc7a9403aaf5cf26f97b0504cfe61974960c5c) | docs(flows): record terminal palettes and agent flow qualification | 9 |
| 21 | [0f270aee](https://github.com/Gabrieldev707/Nodus/commit/0f270aee92da1037d1d00921a39c7f736df85b96) | docs(account): record local login UI and identity service prerequisites | 8 |
| 22 | [edba9401](https://github.com/Gabrieldev707/Nodus/commit/edba940131a6ffec0bebeecd75b84464fd61f0c3) | docs(audit): record screen review placeholders and prioritized gaps | 10 |
| 23 | [bfa7ead1](https://github.com/Gabrieldev707/Nodus/commit/bfa7ead196eca9461daa855180dda0910804a20a) | docs(ev14): archive existing redacted host and provenance evidence | 13 |
| 24 | [d9067b72](https://github.com/Gabrieldev707/Nodus/commit/d9067b72743a7a059cf05b3644edcac9f4259170) | docs(ev14): archive existing host performance run captures | 37 |
| 25 | [7deaf0d4](https://github.com/Gabrieldev707/Nodus/commit/7deaf0d4d1ae2a73a6749a6b420685838ccefb90) | fix(evidence): preserve byte-exact archived EV14 JSON captures | 18 |
| 26 | este commit | Registro, inventário e validação do checkpoint | 4 |

## Validação

- Regressão completa: **838 testes passaram**, zero falhas e 3 casos pendentes, em 179 arquivos.
- Typecheck e build de todos os pacotes, Electron e renderer passaram em saída isolada. O aviso já conhecido de tamanho do bundle permanece.
- Lint de 86 arquivos de código: zero erros e zero avisos. Os arquivos vendorizados mantêm o corpo JavaScript upstream; só a ordem das diretivas geradas foi corrigida. Imports de tipos no bridge foram padronizados.
- **498 arquivos EV14 congelados: zero diferenças de hash.**
- Os blobs Git dos 247 arquivos originais correspondem aos bytes locais. A normalização automática de CRLF detectada em 17 capturas foi impedida com atributos limitados aos caminhos dessas capturas; nenhum conteúdo da evidência foi reescrito.
- Verificação de padrões de credenciais nos arquivos candidatos: zero achados. Isso não substitui uma auditoria de segurança. As imagens revisadas são fixtures sintéticas ou páginas públicas sem login.
- A primeira execução da suíte em sandbox falhou por symlink, loopback e diretório de trabalho. A regressão final foi executada no checkout correto, com temporários isolados; passou sem alteração de testes ou timeouts. O helper Windows ConPTY emitiu avisos AttachConsole, sem testes falhos.

O manifest FILES.json traz SHA-256 dos bytes locais e comprometidos no Git. VALIDATION.json registra o alcance dos checks. Os relatórios das entregas anteriores são históricos; seus campos anteriores a este checkpoint não representam o estado atual de publicação.

## Continuação

As pendências funcionais permanecem explícitas na [auditoria de telas](../screen-audit/REPORT.md): anexação de Source ao rascunho, agregação de uso, serviço de contas Nodus, clareza de consumo do plano, qualificações WEB/Claude e acabamento dos seletores. O checkpoint salva o trabalho existente; não declara essas pendências concluídas.
