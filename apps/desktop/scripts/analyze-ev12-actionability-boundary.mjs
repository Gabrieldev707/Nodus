/* global process */
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const dir = resolve(process.argv[2] ?? '')
if (!dir.includes('actionability-boundary')) throw new Error('Expected actionability diagnostic directory')
const raw = JSON.parse(await readFile(join(dir, 'result.json'), 'utf8'))
if (raw.diagnosticOnly !== true || raw.classificatory !== false) throw new Error('Expected nonclassificatory observation')
const number = value => Number.isFinite(value) ? Math.round(value * 100) / 100 : null
const sameRect = (left, right) => left && right && ['x', 'y', 'width', 'height'].every(key => left[key] === right[key])
const summary = { diagnosticOnly: true, source: dir, observations: [] }
for (const item of raw.observations) {
  const probe = item.probe
  const first = type => probe.events.find(event => event.type === type && event.phase === 'target-capture')?.at
  const click = first('click')
  const pointer = first('pointerdown')
  const handler = probe.marks.find(mark => mark.kind === 'product-react-onClick-entry')?.at
  const offset = item.calibration.rendererMinusNodeMs
  const nodeClock = rendererEpoch => rendererEpoch === undefined ? null : rendererEpoch - offset
  const end = pointer ?? click ?? probe.final.at
  const preFrames = probe.frames.filter(frame => frame.at < end)
  const allPreStates = [probe.initial, ...preFrames]
  const rectChanges = allPreStates.slice(1).filter((frame, index) => !sameRect(frame.rect, allPreStates[index].rect)).length
  const ancestorChanges = allPreStates.slice(1).filter((frame, index) => !sameRect(frame.ancestorRect, allPreStates[index].ancestorRect)).length
  const gaps = probe.frames.slice(1).map((frame, index) => frame.at - probe.frames[index].at)
  const preGaps = preFrames.slice(1).map((frame, index) => frame.at - preFrames[index].at)
  const state = {
    framesBeforeClick: preFrames.length, rectChanges, ancestorChanges,
    buttonMoved: rectChanges > 0, boundingBoxChanged: rectChanges > 0, ancestorMoved: ancestorChanges > 0,
    cssTransitionActive: allPreStates.some(frame => frame.runningAnimations > 0),
    cssAnimationActive: allPreStates.some(frame => frame.animationName !== 'none' && frame.runningAnimations > 0),
    overlayBlocking: allPreStates.some(frame => !frame.hitIsTargetOrChild),
    layoutChanged: rectChanges > 0 || ancestorChanges > 0,
    visibleEnabledAttachedThroughout: allPreStates.every(frame => frame.visible && !frame.disabled && frame.connected),
    firstFrameAfterProbeMs: number(preFrames[0]?.at - probe.initial.at),
    firstTwoStableFramesAfterProbeMs: preFrames.length >= 2 && sameRect(preFrames[0].rect, preFrames[1].rect)
      ? number(preFrames[1].at - probe.initial.at) : null,
    maxPreClickFrameGapMs: preGaps.length ? number(Math.max(...preGaps)) : null,
    maxAllFrameGapMs: gaps.length ? number(Math.max(...gaps)) : null,
    rect: probe.initial.rect, ancestorRect: probe.initial.ancestorRect,
    initialStyles: { transform: probe.initial.transform, ancestorTransform: probe.initial.ancestorTransform, opacity: probe.initial.opacity,
      pointerEvents: probe.initial.pointerEvents, transitionDuration: probe.initial.transitionDuration, animationName: probe.initial.animationName },
  }
  const timeline = {
    outerDurationMs: number(item.timeline.visibleReadyEpochMs - item.timeline.clockStartEpochMs),
    clockStartEpochMs: item.timeline.clockStartEpochMs,
    pointerdownEpochMs: pointer ?? null,
    clickEpochMs: click ?? null,
    handlerEpochMs: handler ?? null,
    visibleReadyEpochMs: item.timeline.visibleReadyEpochMs ?? null,
    prePointerWaitMs: pointer === undefined ? null : number(nodeClock(pointer) - item.timeline.clockStartEpochMs),
    pointerToClickMs: pointer === undefined || click === undefined ? null : number(click - pointer),
    clickToHandlerMs: handler === undefined || click === undefined ? null : number(handler - click),
    handlerToVisibleMs: handler === undefined ? null : number(item.timeline.visibleReadyEpochMs - nodeClock(handler)),
    clickToVisibleMs: click === undefined ? null : number(item.timeline.visibleReadyEpochMs - nodeClock(click)),
    noticeWaitMs: item.timeline.noticeWaitReturnedEpochMs ? number(item.timeline.noticeWaitReturnedEpochMs - item.timeline.clockStartEpochMs) : null,
  }
  const lowLevel = item.lowLevelInput ? {
    control: item.lowLevelInput.control,
    dispatchCallMs: number(item.lowLevelInput.dispatchReturnedEpochMs - item.lowLevelInput.dispatchRequestedEpochMs),
    dispatchRequestToPointerMs: pointer === undefined ? null : number(nodeClock(pointer) - item.lowLevelInput.dispatchRequestedEpochMs),
  } : null
  summary.observations.push({ metric: item.metric, index: item.index, mode: item.mode, status: item.status, calibration: item.calibration,
    handlerWrapped: probe.handlerWrapped, handlerEntryObserved: handler !== undefined, state, timeline, lowLevel,
    pending: item.pending ? { totalMs: number(item.pending.visibleReadyEpochMs - item.pending.startEpochMs),
      dispatchMs: number(item.pending.exportDispatchReturnedEpochMs - item.pending.startEpochMs),
      identityMs: number(item.pending.identityObservedEpochMs - item.pending.exportDispatchReturnedEpochMs),
      controlsMs: number(item.pending.visibleReadyEpochMs - item.pending.identityObservedEpochMs), polls: item.pending.polls } : null })
}
await writeFile(join(dir, 'analysis.json'), `${JSON.stringify(summary, null, 2)}\n`)
process.stdout.write(`${JSON.stringify(summary.observations.map(item => ({ metric: item.metric, index: item.index, mode: item.mode, state: item.state, timeline: item.timeline, lowLevel: item.lowLevel })))}\n`)
