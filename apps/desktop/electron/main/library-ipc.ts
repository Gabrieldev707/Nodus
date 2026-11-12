import { z } from 'zod'
import { blueprintSchema, builderAnswersSchema, builderProposalSchema, entityIdSchema, pathColorSchema, researchReportSchema } from '@nodus/domain'
import type { CoreApplication } from '@nodus/core'
import type { ContextIpcMain } from './context-ipc.js'

const project = z.object({ projectId: entityIdSchema }).strict()
const version = z.object({ id: z.string().max(80), version: z.number().int().positive() }).strict()
const propose = project.extend({ blueprintId: z.string().max(80), blueprintVersion: z.number().int().positive(), answers: builderAnswersSchema, draftId: entityIdSchema.optional(), proposal: builderProposalSchema.optional() }).strict()
const path = project.extend({ pathId: entityIdSchema }).strict()
const step = path.extend({ nodeId: entityIdSchema }).strict()
const locale = z.enum(['en', 'pt-BR'])
export function registerLibraryIpc(ipc: ContextIpcMain, service: CoreApplication['library'], trusted: (event: unknown) => boolean, flows?: CoreApplication['flows']): () => void {
  const operations: Record<string, (value: unknown) => unknown> = {
    catalog: value => { z.undefined().parse(value); return service.catalog() },
    favorite: value => { const v = z.object({ id: z.string().max(80), enabled: z.boolean() }).strict().parse(value); return service.favorite(v.id, v.enabled) },
    saveDefinition: value => service.saveDefinition(blueprintSchema.parse(value)),
    duplicateDefinition: value => { const v = version.parse(value); return service.duplicateDefinition(v.id, v.version) },
    deleteDefinition: value => service.deleteDefinition(z.object({ id: z.string().max(80) }).strict().parse(value).id),
    paths: value => service.paths(project.parse(value).projectId),
    drafts: value => service.drafts(project.parse(value).projectId),
    discardDraft: value => { const v = project.extend({ draftId: entityIdSchema }).strict().parse(value); return service.discardDraft(v.projectId, v.draftId) },
    recordResearch: value => { const v = project.extend({ nodeId: entityIdSchema, report: researchReportSchema, expectedVersion: z.number().int().positive().nullable() }).strict().parse(value); return service.recordResearch(v.projectId, v.nodeId, v.report, v.expectedVersion) },
    propose: value => { const v = propose.parse(value); return service.propose({ projectId: v.projectId, blueprintId: v.blueprintId, blueprintVersion: v.blueprintVersion, answers: v.answers, ...(v.draftId ? { draftId: v.draftId } : {}), ...(v.proposal ? { proposal: v.proposal } : {}) }) },
    apply: value => { const v = project.extend({ draftId: entityIdSchema }).strict().parse(value); return service.apply(v.projectId, v.draftId) },
    editPath: value => { const v = path.extend({ name: z.string().min(1).max(200), color: pathColorSchema, status: z.enum(['ACTIVE', 'COMPLETE', 'PAUSED']) }).strict().parse(value); return service.editPath(v.projectId, v.pathId, { name: v.name, color: v.color, status: v.status }) },
    savePath: value => { const v = path.extend({ name: z.string().min(1).max(200) }).strict().parse(value); return service.savePathAsBlueprint(v.projectId, v.pathId, v.name) },
    ...(flows ? {
      flowState: (value: unknown) => { const v = path.parse(value); return flows.state(v.projectId, v.pathId) },
      flowRun: (value: unknown) => { const v = path.parse(value); return flows.run(v.projectId, v.pathId) },
      flowApprove: (value: unknown) => { const v = step.extend({ locale }).strict().parse(value); return flows.approve(v.projectId, v.pathId, v.nodeId, v.locale) },
      flowPreview: (value: unknown) => { const v = step.extend({ profileId: entityIdSchema.nullable(), locale, purpose: z.enum(['ANALYZE', 'IMPLEMENT']) }).strict().parse(value); return flows.previewExecution(v.projectId, v.pathId, v.nodeId, v.profileId, v.locale, v.purpose) },
      flowStart: (value: unknown) => { const v = step.extend({ previewId: entityIdSchema }).strict().parse(value); return flows.startExecution(v.projectId, v.pathId, v.nodeId, v.previewId) },
      flowApplyAnalysis: (value: unknown) => { const v = step.parse(value); return flows.applyAnalysis(v.projectId, v.pathId, v.nodeId) },
      flowComplete: (value: unknown) => { const v = step.extend({ output: z.string().max(200_000) }).strict().parse(value); return flows.complete(v.projectId, v.pathId, v.nodeId, v.output) },
      flowSkip: (value: unknown) => { const v = step.parse(value); return flows.skip(v.projectId, v.pathId, v.nodeId) },
      flowReopen: (value: unknown) => { const v = step.parse(value); return flows.reopen(v.projectId, v.pathId, v.nodeId) },
      flowReset: (value: unknown) => { const v = path.parse(value); return flows.reset(v.projectId, v.pathId) },
    } : {}),
  }
  for (const [name, operation] of Object.entries(operations)) ipc.handle(`nodus:library:${name}`, (event, input) => { if (!trusted(event)) throw new Error('Untrusted Library sender'); return operation(input) })
  return () => { for (const name of Object.keys(operations)) ipc.removeHandler(`nodus:library:${name}`) }
}
