import { assessBlueprint, type Blueprint, type MediaRequirement } from '@nodus/domain'
import { Bot, ClipboardList, Image, ImagePlus, Film, CircleAlert } from 'lucide-react'
import { getLocale, useLocale } from '../i18n/i18n.js'

export function FlowReadiness({ blueprint, detailed = false }: { blueprint: Blueprint; detailed?: boolean }) {
  const pt = useLocale() === 'pt-BR'
  const assessment = assessBlueprint(blueprint)
  const names: Record<MediaRequirement, string> = { IMAGE_GENERATION: pt ? 'Geração de imagem' : 'Image generation', IMAGE_EDITING: pt ? 'Edição de imagem e foto' : 'Image and photo editing', VIDEO_GENERATION: pt ? 'Geração de vídeo' : 'Video generation' }
  const Glyph = assessment.missingMedia.includes('VIDEO_GENERATION') ? Film : assessment.missingMedia.includes('IMAGE_EDITING') ? Image : assessment.missingMedia.length ? ImagePlus : assessment.agentSteps ? Bot : ClipboardList
  return <section className="flow-readiness" aria-label={pt ? 'O que este fluxo faz' : 'What this flow does'} data-flow-mode={assessment.mode}>
    <strong><Glyph size={16} aria-hidden="true"/>{assessment.mode === 'MEDIA_PREPARATION' ? (pt ? 'Preparação de mídia' : 'Media preparation') : assessment.mode === 'AGENT_ASSISTED' ? (pt ? 'Com agente' : 'Agent assisted') : (pt ? 'Organização e revisão' : 'Organization and review')}</strong>
    <small>{assessment.agentSteps ? (pt ? `${assessment.agentSteps} ${assessment.agentSteps === 1 ? "etapa de agente para configurar" : "etapas de agente para configurar"} no Canvas.` : `${assessment.agentSteps} agent ${assessment.agentSteps === 1 ? "step" : "steps"} to configure on Canvas.`) : (pt ? 'Etapas manuais; não executa um agente.' : 'Manual steps; no agent execution.')}</small>
    {assessment.missingMedia.length ? <p className="flow-readiness__missing"><CircleAlert size={15} aria-hidden="true"/>{pt ? 'Gerador ainda não integrado. Este fluxo prepara o trabalho; não gera nem edita mídia.' : 'Generator not integrated yet. This flow prepares work; it does not generate or edit media.'}</p> : null}
    {detailed ? <><p>{pt ? 'Aplicar cria blocos e conexões locais. Configure o agente, selecione o contexto e revise a tarefa para executar. As conexões não enviam tarefas automaticamente.' : 'Apply creates local blocks and connections. Configure the agent, select context and review the task to run it. Connections do not dispatch tasks automatically.'}</p>{assessment.missingMedia.length ? <ul>{assessment.missingMedia.map(item => <li key={item}>{names[item]}: {pt ? 'integração pendente' : 'integration pending'}</li>)}</ul> : null}</> : null}
  </section>
}

export function MediaPreparationNotice() {
  const pt = useLocale() === 'pt-BR'
  return <p className="media-preparation-notice"><CircleAlert size={15} aria-hidden="true"/>{pt ? 'Este agente prepara o trabalho. Geração e edição de mídia ainda não estão integradas.' : 'This agent prepares the work. Media generation and editing are not integrated yet.'}</p>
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
