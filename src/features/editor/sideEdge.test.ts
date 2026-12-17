import { describe, expect, it } from 'vitest'
import { sideEdgeEnds } from './sideEdge'

// つなぐ先：左端0・幅100（右のつなぎ目はx=100）。ことば：幅80
const base = { sourceX: 100, sourceY: 50, sourceWidth: 100, targetWidth: 80 }

describe('sideEdgeEnds（線をどちら側から出し入れするか）', () => {
  it('ことばが右にあれば、今までどおり右から出て左に入る', () => {
    expect(sideEdgeEnds({ ...base, targetX: 200, targetY: 10 })).toEqual({ sx: 100, sy: 50, tx: 200, ty: 10, toRight: true })
  })
  it('ことばを左へ動かしたら、つなぐ先の左から出て、ことばの右に入る', () => {
    expect(sideEdgeEnds({ ...base, targetX: -200, targetY: 10 })).toEqual({ sx: 0, sy: 50, tx: -120, ty: 10, toRight: false })
  })
  it('真ん中どうしが同じ位置なら右向き（真上・真下に動かしたとき）', () => {
    // つなぐ先の真ん中は50。ことばの真ん中も50（左端10）
    expect(sideEdgeEnds({ ...base, targetX: 10, targetY: 200 }).toRight).toBe(true)
  })
})
