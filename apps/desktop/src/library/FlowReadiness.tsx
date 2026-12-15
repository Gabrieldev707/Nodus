import { assessBlueprint, type Blueprint, type MediaRequirement } from '@nodus/domain'
import { Bot, ClipboardList, Image, ImagePlus, Film, CircleAlert } from 'lucide-react'
import { getLocale, useLocale } from '../i18n/i18n.js'

export function FlowReadiness({ blueprint, detailed = false }: { blueprint: Blueprint; detailed?: boolean }) {
  const pt = useLocale() === 'pt-BR'
  const assessment = assessBlueprint(blueprint)
  const names: Record<MediaRequirement, string> = { IMAGE_GENERATION: pt ? 'Geração de imagem' : 'Image generation', IMAGE_EDITING: pt ? 'Edição de imagem e foto' : 'Image and photo editing', VIDEO_GENERATION: pt ? 'Geração de vídeo' : 'Video generation' }
  const Glyph = assessment.missingMedia.includes('VIDEO_GENERATION') ? Film : assessment.missingMedia.includes('IMAGE_EDITING') ? Image : assessment.missingMedia.length ? ImagePlus : assessment.agentSteps ? Bot : ClipboardList
  return <section className="flow-readiness" aria-label={pt ? 'O que este fluxo faz' : 'What this flow does'} data-flow-mode={assessment.mode}>
    <strong><Glyph size={16} aria-hidden="true"/>{assessment.mode === 'MEDIA_PREPARATION' ? (pt ? 'Em breve · preparação de pedido' : 'Coming soon · request preparation') : assessment.mode === 'AGENT_ASSISTED' ? (pt ? 'Com agente' : 'Agent assisted') : (pt ? 'Organização e revisão' : 'Organization and review')}</strong>
    <small>{assessment.agentSteps ? (pt ? `${assessment.agentSteps} ${assessment.agentSteps === 1 ? "etapa de agente para configurar" : "etapas de agente para configurar"} no Canvas.` : `${assessment.agentSteps} agent ${assessment.agentSteps === 1 ? "step" : "steps"} to configure on Canvas.`) : (pt ? 'Etapas manuais; não executa um agente.' : 'Manual steps; no agent execution.')}</small>
    {detailed && assessment.missingMedia.length ? <p className="flow-readiness__missing"><CircleAlert size={15} aria-hidden="true"/>{pt ? 'Em breve. O Nodus ainda não gera nem edita imagem ou vídeo: este fluxo só ajuda a preparar o pedido e a revisar o que você trouxer de outra ferramenta.' : 'Coming soon. Nodus does not generate or edit images or video yet: this flow only helps prepare the request and review what you bring from another tool.'}</p> : null}
    {detailed ? <><p>{pt ? 'Aplicar cria blocos e conexões locais. Configure o agente, selecione o contexto e revise a tarefa para executar. As conexões não enviam tarefas automaticamente.' : 'Apply creates local blocks and connections. Configure the agent, select context and review the task to run it. Connections do not dispatch tasks automatically.'}</p>{assessment.missingMedia.length ? <ul>{assessment.missingMedia.map(item => <li key={item}>{names[item]}: {pt ? 'integração pendente' : 'integration pending'}</li>)}</ul> : null}</> : null}
  </section>
}

export function MediaPreparationNotice() {
  const pt = useLocale() === 'pt-BR'
  return <p className="media-preparation-notice"><CircleAlert size={15} aria-hidden="true"/>{pt ? 'Em breve: este agente só prepara o pedido. O Nodus ainda não gera nem edita imagem ou vídeo.' : 'Coming soon: this agent only prepares the request. Nodus does not generate or edit images or video yet.'}</p>
}

const capabilityNames: Record<string, readonly [string, string]> = {
  WEB_RESEARCH: ['Web research', 'Pesquisa na web'], MANUAL_SOURCES: ['Manual sources', 'Fontes manuais'], GITHUB_READ: ['GitHub (read)', 'GitHub (leitura)'],
  CALENDAR_READ: ['Calendar (read)', 'Calendário (leitura)'], DRIVE_READ: ['Drive (read)', 'Drive (leitura)'], DRIVE_SEARCH: ['Drive search', 'Busca no Drive'],
  MAIL_READ: ['Mail (read)', 'E-mail (leitura)'], MAIL_SEARCH: ['Mail search', 'Busca no e-mail'],
}
/** Human name for an integration capability; the raw identifier is never shown to users. */
export function capabilityLabel(capability: string): string {
  const names = capabilityNames[capability]
  return names ? names[getLocale() === 'pt-BR' ? 1 : 0] : capability
}
