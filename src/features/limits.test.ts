import { describe, expect, it } from 'vitest'
import { nodeLimitMessage } from './limits'

describe('nodeLimitMessage', () => {
  it('1人あたりの上限', () => {
    expect(nodeLimitMessage('LIMIT_USER_NODES')).toContain('10,000個まで')
    expect(nodeLimitMessage('LIMIT_USER_NODES')).toContain('完全に削除')
  })
  it('1枚あたりの上限', () => {
    expect(nodeLimitMessage('LIMIT_NODES')).toContain('5,000個まで')
  })
  it('上限でないエラーは null', () => {
    expect(nodeLimitMessage('network error')).toBeNull()
    expect(nodeLimitMessage(undefined)).toBeNull()
  })
})
