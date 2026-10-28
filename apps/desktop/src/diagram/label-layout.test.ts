import {describe, expect, it} from 'vitest'
import {diagramLabelBox} from './label-layout.js'

describe('shape label containment', () => {
  it.each(['DIAMOND','DECISION'] as const)('keeps every label-box corner within a %s at supported sizes', kind => {
    for(const [width,height] of [[40,40],[150,110],[500,280]]) {
      const box=diagramLabelBox(kind,width!,height!)
      for(const x of [box.x,box.x+box.width]) for(const y of [box.y,box.y+box.height]) {
        expect(Math.abs(x-width!/2)/(width!/2)+Math.abs(y-height!/2)/(height!/2)).toBeLessThanOrEqual(1.000001)
      }
      expect(box.lines*13*1.35).toBeLessThanOrEqual(Math.max(13*1.35,box.height))
    }
  })
  it('keeps ellipse label-box corners inside the ellipse', () => {
    const width=200,height=100,box=diagramLabelBox('ELLIPSE',width,height)
    for(const x of [box.x,box.x+box.width]) for(const y of [box.y,box.y+box.height]) {
      expect(((x-width/2)/(width/2))**2+((y-height/2)/(height/2))**2).toBeLessThanOrEqual(1)
    }
  })
})