import { describe, expect, it } from 'vitest'
import { validateEv3RuntimeFixture } from './ev3-runtime-fixture.js'
describe('EV3 runtime fixture isolation', () => {
  it('allows only unpackaged synthetic temp workspace and an explicit local Node executable', () => {
    expect(() => validateEv3RuntimeFixture(false, 'C:\\Temp\\nodus-ev3-runtime-a', 'C:\\Temp', 'C:\\runtime\\node.exe')).not.toThrow()
    expect(() => validateEv3RuntimeFixture(true, 'C:\\Temp\\nodus-ev3-runtime-a', 'C:\\Temp', 'C:\\runtime\\node.exe')).toThrow()
    expect(() => validateEv3RuntimeFixture(false, 'C:\\Dev\\Nodus', 'C:\\Temp', 'C:\\runtime\\node.exe')).toThrow()
    expect(() => validateEv3RuntimeFixture(false, 'C:\\Temp\\userdata', 'C:\\Temp', 'C:\\runtime\\node.exe')).toThrow()
    expect(() => validateEv3RuntimeFixture(false, 'C:\\Temp\\nodus-ev3-runtime-a', 'C:\\Temp', '\\\\remote\\node.exe')).toThrow()
  })
})
