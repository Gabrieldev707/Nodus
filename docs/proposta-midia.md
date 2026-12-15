# Proposta: fazer imagem e vídeo funcionarem no Nodus

> **Situação hoje:** os fluxos "Criar imagem", "Editar imagem", "Editar foto", "Criar vídeo" e "Criar campanha" só **preparam o pedido** (briefing, referências, roteiro) e revisam o que você trouxer. Não existe gerador. A tela agora diz "Em breve" e não promete mais do que isso.
>
> **Este documento só propõe. Nada disto foi implementado.** Valores de custo são ordens de grandeza para decidir; confira as tabelas de preço dos provedores antes de construir.

## Opção A — Prompt pronto + navegador do Nodus (usa a assinatura que a pessoa já tem)

**Como funciona:** o fluxo monta o briefing e transforma em um prompt bom; um botão **"Copiar pedido e abrir ChatGPT/Gemini"** abre o site no bloco de navegador isolado do Nodus. A pessoa faz o login dela (nós nunca entramos pela pessoa), gera a imagem/vídeo lá e **traz o arquivo de volta** (arrastar para o bloco ou "Escolher arquivo"). O Nodus guarda como resultado, compara com a original e segue a revisão que já existe.

- **Custo:** R$ 0 para o Nodus; a pessoa usa o plano que já paga.
- **Esforço:** pequeno, ~2–4 dias (botão copiar+abrir, importar arquivo como resultado, texto de ajuda).
- **Prós:** funciona já, sem chave de API, sem cobrança surpresa, sem risco de política.
- **Contras:** passo manual (colar e trazer o arquivo); qualidade depende do plano da pessoa.
- **Não fazer:** automatizar cliques/digitação no site do ChatGPT/Gemini para "gerar sozinho". É frágil, pode violar os termos de uso e esbarra em verificação anti-robô.

## Opção B — API de imagem com a chave da própria pessoa

**Como funciona:** igual ao que o Builder já faz com o OpenRouter: chave guardada em armazenamento protegido, **prévia de custo e consentimento antes de cada geração**, teto de gasto por pedido e por dia, saída salva como arquivo do projeto. Provedores candidatos: OpenAI (imagens), Google (Imagen/Gemini), Stability, ou um intermediário como OpenRouter para trocar de modelo sem refazer a integração. Edição de imagem/foto (tirar fundo, retocar) via endpoints de edição/inpainting dos mesmos provedores.

- **Custo:** em geral de centavos a poucas dezenas de centavos por imagem (varia com modelo e tamanho). Quem paga é a pessoa, na conta dela.
- **Esforço:** médio, ~1–2 semanas (adaptador de provedor, consentimento e teto de custo, salvar arquivo, comparação antes/depois, testes com provedor falso).
- **Prós:** experiência de "um clique", resultado entra direto no fluxo de revisão.
- **Contras:** exige chave de API (difícil para leigos), custo variável, cada provedor muda preço e regras.

## Opção C — API de vídeo

**Como funciona:** igual à B, mas com um serviço de vídeo (Veo, Runway, Kling, Sora ou equivalentes), trabalho assíncrono (envia, espera minutos, busca o resultado).

- **Custo:** alto: de alguns dólares por clipe curto a bem mais; risco real de gasto inesperado.
- **Esforço:** alto, ~3–4 semanas (fila/espera, retomada após fechar o app, cancelamento, teto de custo rígido, arquivos grandes).
- **Prós:** entrega o que o nome do fluxo promete.
- **Contras:** custo, complexidade e dependência de serviços que mudam rápido.

## (Descartada por ora) Geração local com ComfyUI / Stable Diffusion

Custo zero por imagem, mas exige GPU e instalação técnica; não serve para o público leigo do Nodus. Só faz sentido como modo avançado no futuro.

## Recomendação

1. **Agora: Opção A.** É barata, honesta e já entrega valor: o fluxo vira "prepare o pedido, gere onde preferir, traga de volta e revise". Também é o que deixa a tela de "Em breve" coerente com o que o produto faz de verdade.
2. **Depois, se houver demanda: Opção B só para imagem**, com consentimento e teto de gasto por padrão (reaproveitando o desenho do Builder remoto).
3. **Vídeo: ficar na Opção A** até haver demanda e orçamento claros; a C só com teto de custo rígido e aprovação por geração.

### O que precisa ser decidido
- A pessoa aceita o passo manual da Opção A como "versão 1"?
- Para a B: qual provedor padrão e qual teto de gasto inicial (por pedido e por dia)?
- Os arquivos gerados ficam dentro da pasta do projeto ou numa pasta própria do Nodus?
