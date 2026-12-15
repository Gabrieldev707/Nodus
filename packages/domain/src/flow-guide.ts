// Guia dos fluxos da Biblioteca em linguagem de leigo. Serve a duas coisas:
//  1) contexto para a IA do Builder (o payload remoto manda este guia junto com o catálogo);
//  2) sugestão local sem chave (pontuação por palavras-chave, sem rede).
// `keywords`: prefixo de palavra, sem acento, minúsculas; "palavra!" = palavra inteira; "a b" = sequência. [texto, peso 1–4].
export interface FlowGuide {
  readonly name: string
  readonly summary: string
  readonly useWhen: string
  readonly avoidWhen: string
  readonly examples: readonly string[]
  readonly keywords: ReadonlyArray<readonly [string, number]>
}

export const flowGuide: Readonly<Record<string, FlowGuide>> = {
  flow_web_app: {
    name: 'Criar um aplicativo ou site', summary: 'Planeja um app ou site do zero: o que ele faz, telas, tecnologia e como conferir antes de publicar.',
    useWhen: 'A pessoa quer construir algo novo que as pessoas vão usar pelo navegador ou celular: app, site, loja virtual, sistema, plataforma.',
    avoidWhen: 'O projeto já existe e o pedido é consertar, melhorar uma tela ou adicionar uma parte (use os fluxos de erro, tela ou novidade).',
    examples: ['quero criar um app de receitas', 'preciso de um site para o meu consultório', 'quero montar uma loja virtual de camisetas'],
    keywords: [['aplicativo', 2], ['app!', 2], ['site', 2], ['website', 3], ['loja virtual', 3], ['loja online', 3], ['sistema para', 2], ['sistema de', 1], ['plataforma', 2], ['landing', 3], ['saas', 3], ['ecommerce', 3], ['e-commerce', 3], ['delivery', 2], ['web!', 1], ['do zero', 1]],
  },
  flow_ui_polish: {
    name: 'Melhorar o visual de uma tela', summary: 'Refina uma tela que já existe: alinhamento, espaços, cores, hierarquia e comparação antes/depois.',
    useWhen: 'A pessoa quer a tela ou interface mais bonita, organizada ou limpa, sem mudar o que ela faz.',
    avoidWhen: 'O problema é de uso (as pessoas se perdem, não entendem) — use a pesquisa de usabilidade — ou é algo quebrado — use o de erro.',
    examples: ['deixar o painel mais bonito', 'a tela está poluída e desalinhada', 'melhorar o design da página inicial'],
    keywords: [['interface', 2], ['tela', 1], ['bonit', 2], ['feio', 2], ['visual', 2], ['design', 1], ['design da', 2], ['design do', 2], ['layout', 2], ['cores', 2], ['alinhament', 3], ['espacament', 3], ['polimento', 3], ['polish', 3], ['aparencia', 2], ['poluid', 2], ['organizada', 1]],
  },
  flow_bug_fix: {
    name: 'Consertar um erro', summary: 'Reproduz o problema, junta evidências, testa uma explicação, aprova um conserto pequeno e confere se nada mais quebrou.',
    useWhen: 'Algo que já existia deixou de funcionar, dá erro, trava, fica lento ou se comporta de forma estranha.',
    avoidWhen: 'A pessoa quer uma função nova ou só mudar a aparência.',
    examples: ['o botão de salvar não faz nada', 'o app fecha sozinho ao abrir', 'o relatório sai com valores errados'],
    keywords: [['bug', 4], ['erro', 3], ['defeito', 3], ['crash', 4], ['nao funciona', 4], ['parou de funcionar', 4], ['nao responde', 3], ['nao abre', 3], ['quebrad', 3], ['travand', 2], ['trava', 2], ['lent', 2], ['falha', 2], ['broken', 3], ['not working', 3], ['errado', 1]],
  },
  flow_feature_delivery: {
    name: 'Adicionar uma novidade ao projeto', summary: 'Entende o projeto, planeja a novidade, revisa o que será pedido à IA, executa só após aprovação e confere o resultado.',
    useWhen: 'O projeto já existe e a pessoa quer acrescentar uma função ou tela nova.',
    avoidWhen: 'O projeto ainda não existe (use criar app/site) ou é consertar algo que quebrou.',
    examples: ['adicionar um botão de exportar em PDF', 'incluir pagamento por Pix', 'quero uma área de favoritos no app'],
    keywords: [['adicionar', 3], ['incluir', 2], ['funcionalidade', 3], ['nova funcao', 3], ['feature', 3], ['add!', 3], ['implementar', 2], ['acrescentar', 3]],
  },
  flow_product_discovery: {
    name: 'Validar uma ideia de negócio', summary: 'Transforma uma ideia solta em público, problema, escopo mínimo e decisão, com base em evidências que você junta.',
    useWhen: 'A pessoa tem uma ideia, mas ainda não sabe se vale a pena, para quem é ou por onde começar.',
    avoidWhen: 'A ideia já está clara e o pedido é construir (use criar app/site).',
    examples: ['tenho uma ideia mas não sei se alguém compraria', 'quero testar se meu negócio faz sentido', 'ajuda a definir o mínimo do meu produto'],
    keywords: [['ideia', 2], ['vale a pena', 3], ['validar', 2], ['mvp', 3], ['negocio', 1], ['startup', 2], ['produto', 1], ['faz sentido', 2], ['alguem compraria', 3]],
  },
  flow_competitor_analysis: {
    name: 'Comparar com concorrentes', summary: 'Compara concorrentes por recursos, posicionamento e oportunidades, com evidências que você coleta.',
    useWhen: 'A pessoa quer saber o que os outros fazem e onde dá para se diferenciar.',
    avoidWhen: 'O foco é o tamanho ou a demanda do mercado (use pesquisa de mercado).',
    examples: ['como meus concorrentes cobram', 'comparar meu app com os parecidos'],
    keywords: [['concorr', 4], ['competitor', 4], ['rival', 3], ['comparar com', 2], ['parecidos', 2]],
  },
  market: {
    name: 'Pesquisar o mercado', summary: 'Explora região, públicos, preços, demanda e lacunas usando fontes que você escolhe.',
    useWhen: 'A pessoa quer entender como está um mercado, quanto cobram, quem compra e onde há espaço.',
    avoidWhen: 'O foco são empresas específicas (use concorrentes) ou um tema técnico/acadêmico (use pesquisa profunda).',
    examples: ['como está o mercado de pet shops na minha cidade', 'quanto as pessoas pagam por esse serviço'],
    keywords: [['mercado', 3], ['market', 3], ['demanda', 2], ['quanto cobram', 3], ['nicho', 2], ['clientes em potencial', 2]],
  },
  flow_deep_research: {
    name: 'Pesquisa profunda de um tema', summary: 'Organiza uma pesquisa: pergunta, coleta, evidências, contradições e conclusão. Você traz as fontes; nada é buscado sozinho.',
    useWhen: 'A pessoa quer estudar um assunto a fundo e chegar a uma conclusão fundamentada.',
    avoidWhen: 'É sobre mercado ou concorrentes (use os fluxos próprios).',
    examples: ['quero entender a fundo como funciona energia solar', 'pesquisar tudo sobre um tema de saúde'],
    keywords: [['a fundo', 2], ['aprofundad', 2], ['pesquisa profunda', 3], ['pesquisar', 1], ['pesquisa', 1], ['estudar', 1], ['revisao de literatura', 3], ['research', 1]],
  },
  ux: {
    name: 'Entender dificuldades de uso', summary: 'Descobre onde as pessoas travam ao usar o produto e prioriza melhorias que dá para testar.',
    useWhen: 'As pessoas se perdem, abandonam uma etapa ou reclamam que é difícil de usar.',
    avoidWhen: 'O problema é só estético (use melhorar o visual) ou é algo quebrado (use consertar erro).',
    examples: ['os clientes desistem na hora de pagar', 'ninguém acha o botão de pedir'],
    keywords: [['usabilidade', 3], ['experiencia do usuario', 3], ['ux!', 3], ['se perdendo', 3], ['se perdem', 3], ['abandon', 2], ['desist', 2], ['dificil de usar', 3], ['nao entendem', 2], ['usuarios', 1], ['cadastro', 1]],
  },
  security: {
    name: 'Revisar a segurança', summary: 'Procura riscos e pontos fracos, guarda evidências, prioriza o que corrigir e confere a correção.',
    useWhen: 'A pessoa quer proteger o sistema, dados ou contas contra invasão, vazamento ou mau uso.',
    avoidWhen: 'É um erro comum de funcionamento (use consertar erro).',
    examples: ['quero proteger os dados dos clientes', 'tenho medo de invadirem meu sistema'],
    keywords: [['segur', 3], ['security', 3], ['invasao', 3], ['invadir', 3], ['vazament', 3], ['hacker', 3], ['senha', 1], ['vulnerab', 3], ['proteger', 2], ['ataque', 2]],
  },
  onboarding: {
    name: 'Entender um projeto novo para mim', summary: 'Percorre as partes do projeto e monta um mapa com base no que está nos arquivos.',
    useWhen: 'A pessoa acabou de chegar em um projeto e precisa entender como ele é organizado.',
    avoidWhen: 'Ela não sabe nem por onde começar (use o levantamento do projeto) ou quer mexer no código.',
    examples: ['entrei na empresa e preciso aprender esse sistema', 'quero um mapa de como o projeto funciona'],
    keywords: [['entrar na equipe', 3], ['entrei na equipe', 3], ['entrei na empresa', 3], ['entender o codigo', 3], ['onboarding', 3], ['aprender o projeto', 3], ['aprender esse sistema', 3], ['mapa do projeto', 3], ['como o projeto funciona', 3], ['equipe', 1]],
  },
  refactor: {
    name: 'Organizar o código sem mudar o que ele faz', summary: 'Define o que não pode mudar, limita o escopo, faz a arrumação e confere que nada piorou.',
    useWhen: 'O código funciona, mas está bagunçado, repetido ou difícil de mexer.',
    avoidWhen: 'Algo está quebrado (use consertar erro) ou a pessoa quer função nova.',
    examples: ['o código está uma bagunça', 'quero limpar essa parte sem quebrar nada', 'dividir um arquivo gigante'],
    keywords: [['refator', 4], ['refactor', 4], ['bagunc', 3], ['organizar o codigo', 3], ['organizar sem', 3], ['limpar o codigo', 3], ['codigo sujo', 3], ['dificil de mexer', 3], ['sem quebrar', 2], ['dividir um arquivo', 2]],
  },
  api: {
    name: 'Criar uma integração (API)', summary: 'Define o que será oferecido a outros sistemas, quem pode usar, constrói e testa com quem vai consumir.',
    useWhen: 'Outros sistemas ou apps precisam conversar com o seu, receber ou enviar dados.',
    avoidWhen: 'É só uma tela ou um app para pessoas usarem.',
    examples: ['quero que o site da loja receba os pedidos do meu sistema', 'liberar meus dados para parceiros'],
    keywords: [['api!', 4], ['integracao', 2], ['integrar', 2], ['endpoint', 3], ['webhook', 3], ['consumirem', 3], ['consumir', 2], ['rest!', 2], ['outros sistemas', 3], ['parceiros', 1]],
  },
  release: {
    name: 'Preparar o lançamento', summary: 'Revisa o que mudou, confere os critérios, registra riscos e prepara a decisão de publicar.',
    useWhen: 'Uma versão está quase pronta e a pessoa quer ter certeza antes de publicar.',
    avoidWhen: 'O produto ainda está sendo construído.',
    examples: ['vou lançar a versão nova na sexta', 'checar se está tudo certo antes de publicar'],
    keywords: [['publicar', 2], ['lancar', 2], ['lancamento', 2], ['release', 3], ['nova versao', 3], ['versao final', 2], ['colocar no ar', 3], ['subir para producao', 3], ['entregar', 1]],
  },
  existing_system: {
    name: 'Investigar um sistema que já existe', summary: 'Investiga um projeto existente por arquivos e conversa, e prepara uma passagem de tarefa ao terminal.',
    useWhen: 'A pessoa herdou ou precisa investigar um código já pronto para descobrir algo específico.',
    avoidWhen: 'Quer só uma visão geral para aprender (use projeto novo para mim).',
    examples: ['descobrir por que esse sistema antigo faz isso', 'investigar o código que herdei'],
    keywords: [['existente', 2], ['herdei', 3], ['codebase', 3], ['investig', 3], ['sistema antigo', 2], ['existing', 2]],
  },
  flow_project_intake: {
    name: 'Começar um projeto (ponto de partida)', summary: 'Olha a pasta aberta, anota tecnologia e riscos, escolhe um roteiro e começa a conversar.',
    useWhen: 'A pessoa abriu um projeto e não sabe por onde começar, ou o pedido é vago.',
    avoidWhen: 'O objetivo já está claro e combina com outro fluxo.',
    examples: ['acabei de abrir a pasta, e agora', 'não sei o que fazer primeiro'],
    keywords: [['por onde comecar', 4], ['abri o projeto', 3], ['abri um projeto', 3], ['abri a pasta', 3], ['nao sei o que fazer', 3], ['nao sei por onde', 4], ['e agora', 1], ['comecar', 1]],
  },
  flow_conversation_execution: {
    name: 'Conversar e mandar executar', summary: 'Segue o ciclo: conversa com contexto, revisa a passagem de tarefa, dá permissão, executa e volta com o resultado.',
    useWhen: 'A pessoa já conversou com uma IA e agora quer mandar o combinado para ser feito, de forma controlada.',
    avoidWhen: 'Ainda não há nada combinado.',
    examples: ['pegar o que decidimos e mandar o agente fazer', 'passar o plano para execução'],
    keywords: [['continuar a conversa', 3], ['mandar executar', 3], ['mandar o que combinamos', 4], ['combinamos', 2], ['handoff', 3], ['passar para o agente', 3], ['mandar o agente', 3], ['executar o plano', 3]],
  },
  flow_builder_guided_plan: {
    name: 'Plano guiado passo a passo', summary: 'Explica o processo do Builder: objetivo, perguntas, contexto, escolha, prévia e aplicar.',
    useWhen: 'A pessoa quer um passo a passo explicando como montar um plano no Nodus.',
    avoidWhen: 'Ela já sabe o que quer fazer.',
    examples: ['quero um plano guiado', 'me leve passo a passo'],
    keywords: [['plano guiado', 4], ['passo a passo', 2], ['me guie', 3]],
  },
  arch_layer_review: {
    name: 'Revisar as camadas do código', summary: 'Compara o código com a divisão pretendida em camadas, lista violações com evidência e propõe checagens automáticas.',
    useWhen: 'O projeto existe e as partes estão misturadas: tela falando direto com banco, módulos muito dependentes.',
    avoidWhen: 'O sistema ainda será desenhado (use sistema novo) ou é uma decisão pontual (use decisão).',
    examples: ['a tela mexe direto no banco de dados', 'os módulos dependem demais uns dos outros'],
    keywords: [['camada', 3], ['layer', 3], ['acoplament', 3], ['coupling', 3], ['dependencia', 2], ['misturad', 2], ['direto no banco', 3], ['chama o banco', 3]],
  },
  arch_decision: {
    name: 'Decidir uma questão técnica importante', summary: 'Registra uma decisão com opções, prós e contras, escolha final e um teste de contra-argumentos.',
    useWhen: 'Há uma escolha técnica grande entre alternativas e a pessoa quer decidir com clareza.',
    avoidWhen: 'Não há dúvida entre opções.',
    examples: ['usar banco SQL ou NoSQL', 'devo escolher React ou Vue'],
    keywords: [['decidir entre', 3], ['escolher entre', 3], ['devo usar', 3], ['ou um', 1], ['microsservic', 2], ['monolit', 2], ['adr!', 4], ['vs!', 3], ['versus', 3], ['qual tecnologia', 3], ['qual banco', 3], ['trade-off', 3], ['decisao tecnica', 3]],
  },
  arch_new_system: {
    name: 'Desenhar a arquitetura de um sistema novo', summary: 'Define objetivos, partes do sistema, decisões, riscos e a primeira entrega pequena.',
    useWhen: 'Um sistema ainda será criado e a pessoa quer planejar a estrutura técnica antes de construir.',
    avoidWhen: 'O sistema já existe (use revisão de camadas ou migração).',
    examples: ['quero projetar a estrutura de um sistema grande', 'planejar como as partes vão se conectar'],
    keywords: [['arquitetura', 2], ['sistema novo', 3], ['novo sistema', 3], ['planejar a arquitetura', 4], ['projetar', 2], ['greenfield', 3], ['c4!', 3], ['do zero', 1]],
  },
  arch_migration: {
    name: 'Trocar um sistema antigo aos poucos', summary: 'Move um sistema para a nova estrutura uma fatia por vez, com plano de volta atrás.',
    useWhen: 'Existe um sistema velho em uso e a pessoa quer substituí-lo sem parar a operação.',
    avoidWhen: 'O sistema ainda não existe.',
    examples: ['trocar o sistema antigo sem parar a empresa', 'migrar do PHP para uma tecnologia moderna'],
    keywords: [['migra', 3], ['strangler', 4], ['legado', 3], ['legacy', 3], ['sistema velho', 3], ['sistema antigo', 2], ['aos poucos', 2], ['sem parar', 2], ['substituir o sistema', 3], ['trocar o sistema', 3]],
  },
  media_create_image: {
    name: 'Criar uma imagem (em breve)', summary: 'Prepara o briefing e as referências da imagem. A geração automática ainda não existe no Nodus.',
    useWhen: 'A pessoa quer um logo, banner, ilustração ou arte nova.',
    avoidWhen: 'Quer mexer numa imagem que já existe (use editar).',
    examples: ['preciso de um logo', 'uma arte para o convite do evento'],
    keywords: [['logo', 3], ['logotipo', 3], ['banner', 3], ['ilustracao', 3], ['imagem', 2], ['arte para', 2], ['capa', 1], ['icone', 2], ['poster', 3]],
  },
  media_edit_image: {
    name: 'Editar uma imagem (em breve)', summary: 'Planeja uma edição limitada, preserva o original e compara o resultado.',
    useWhen: 'A pessoa já tem uma imagem ou arte e quer mudar algo nela.',
    avoidWhen: 'Quer criar do zero ou é uma foto de pessoa/produto (use editar foto).',
    examples: ['trocar as cores desse banner', 'ajustar o tamanho da arte'],
    keywords: [['editar a imagem', 4], ['editar imagem', 4], ['mudar a imagem', 3], ['trocar as cores', 2], ['redimensionar', 2]],
  },
  media_edit_photo: {
    name: 'Retocar uma foto (em breve)', summary: 'Prepara o retoque com regras do que preservar, compara antes e depois.',
    useWhen: 'A pessoa quer tirar fundo, corrigir luz ou limpar uma foto.',
    avoidWhen: 'Quer criar uma imagem nova.',
    examples: ['deixar as fotos do produto com fundo branco', 'corrigir a luz do retrato'],
    keywords: [['tirar o fundo', 4], ['remover o fundo', 4], ['fundo branco', 3], ['retoc', 4], ['retouch', 4], ['fotos', 1], ['foto', 1], ['corrigir a luz', 3]],
  },
  media_create_video: {
    name: 'Criar um vídeo (em breve)', summary: 'Planeja roteiro, cenas e tomadas. A geração automática de vídeo ainda não existe no Nodus.',
    useWhen: 'A pessoa quer um vídeo curto, apresentação em vídeo ou anúncio.',
    avoidWhen: 'Quer uma campanha completa com texto e imagens.',
    examples: ['um vídeo curto para o Instagram', 'vídeo mostrando meu produto'],
    keywords: [['video', 4], ['reels', 3], ['animacao', 2], ['clipe', 2], ['roteiro', 1]],
  },
  media_campaign: {
    name: 'Montar uma campanha (em breve)', summary: 'Planeja campanha, conceitos de imagem, roteiro de vídeo e textos.',
    useWhen: 'A pessoa quer divulgar algo com um conjunto de peças.',
    avoidWhen: 'Quer só uma imagem ou só um vídeo.',
    examples: ['campanha de Natal para minha loja', 'divulgar o lançamento nas redes'],
    keywords: [['campanha', 4], ['campaign', 4], ['divulgacao', 3], ['divulgar', 3], ['redes sociais', 2], ['marketing', 2], ['anuncio', 2]],
  },
}

const fold = (value: string) => value.toLocaleLowerCase().normalize('NFD').replace(/[̀-ͯ]/gu, '')
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')

const compiled = Object.entries(flowGuide).map(([id, guide]) => [id, guide.keywords.map(([word, weight]) => {
  const whole = word.endsWith('!'), source = escape(whole ? word.slice(0, -1) : word)
  return [new RegExp(`(?:^|[^a-z0-9])${source}${whole ? '(?![a-z0-9])' : ''}`, 'u'), weight] as const
})] as const)

/** Pontuação local de cada fluxo para a frase (maior primeiro). Só entram fluxos com alguma pista. */
export function scoreFlows(idea: string, allowed?: readonly string[]): Array<{ id: string; score: number }> {
  const text = fold(idea)
  return compiled.filter(([id]) => !allowed || allowed.includes(id))
    .map(([id, rules]) => ({ id, score: rules.reduce((sum, [pattern, weight]) => sum + (pattern.test(text) ? weight : 0), 0) }))
    .filter(item => item.score > 0).sort((a, b) => b.score - a.score)
}

/** Catálogo compacto para a IA: descrição simples, quando usar, quando NÃO usar e frases de exemplo. */
export function flowGuideForModel(id: string) {
  const guide = flowGuide[id]
  return guide ? { plainName: guide.name, summary: guide.summary, useWhen: guide.useWhen, doNotUseWhen: guide.avoidWhen, examples: guide.examples } : undefined
}
