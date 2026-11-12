import { describe, expect, it } from 'vitest'
import { builtInBlueprints, suggestBlueprint, supersededBlueprints } from './library.js'

// Realistic Builder intents in pt-BR and English and the flow a person would expect.
const cases: ReadonlyArray<readonly [string, string]> = [
  ['Quero criar uma loja online de cafés com carrinho e Pix', 'flow_web_app'],
  ['Preciso de um site para minha barbearia com agendamento', 'flow_web_app'],
  ['build a landing page for my SaaS', 'flow_web_app'],
  ['O checkout dá erro 500 quando o cupom tem acento', 'flow_bug_fix'],
  ['the app crashes on login after the last release', 'flow_bug_fix'],
  ['o botão de salvar não funciona no Safari', 'flow_bug_fix'],
  ['adicionar exportação em PDF no relatório de vendas', 'flow_feature_delivery'],
  ['add dark mode to the settings screen', 'flow_feature_delivery'],
  ['nova funcionalidade de notificações por e-mail', 'flow_feature_delivery'],
  ['revisar as camadas do backend, a API importa o banco direto', 'arch_layer_review'],
  ['o acoplamento entre os módulos está alto', 'arch_layer_review'],
  ['decidir entre Postgres e MongoDB para o novo serviço', 'arch_decision'],
  ['write an ADR for moving to event sourcing', 'arch_decision'],
  ['desenhar a arquitetura de um sistema novo de delivery do zero', 'arch_new_system'],
  ['migrar o monólito em PHP para microsserviços', 'arch_migration'],
  ['strangler migration of the legacy billing system', 'arch_migration'],
  ['pesquisar o mercado de cafeterias em Recife', 'market'],
  ['analisar os concorrentes do meu app de finanças', 'flow_competitor_analysis'],
  ['competitor comparison for note-taking apps', 'flow_competitor_analysis'],
  ['revisão de segurança do login e dos tokens', 'security'],
  ['refatorar o módulo de pagamentos sem mudar comportamento', 'refactor'],
  ['criar uma API REST para pedidos', 'api'],
  ['entender um código existente que herdei', 'existing_system'],
  ['preparar o lançamento da versão 2.0', 'release'],
  ['criar uma imagem para o banner do site', 'media_create_image'],
  ['editar a foto do produto para tirar o fundo', 'media_edit_photo'],
  ['fazer um vídeo curto para o Instagram', 'media_create_video'],
  ['campanha de marketing para a Black Friday', 'media_campaign'],
  ['melhorar a usabilidade do onboarding', 'ux'],
  ['ajustar espaçamento e alinhamento da tela de pedidos', 'flow_ui_polish'],
  ['não sei por onde começar, abri o projeto agora', 'flow_project_intake'],
  ['pesquisa profunda sobre LLMs locais', 'flow_deep_research'],
]

describe('Builder suggestion on real phrases', () => {
  const catalog = builtInBlueprints.filter(blueprint => !supersededBlueprints[blueprint.id])
  it.each(cases)('%s → %s', (text, expected) => { expect(suggestBlueprint(text, catalog).id).toBe(expected) })
})
