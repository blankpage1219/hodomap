import { describe, expect, it } from 'vitest'
import { openMaxZoom, viewToShow } from './follow'

const phone = { width: 400, height: 700 }

describe('viewToShow', () => {
  it('画面に入っているときは動かさない', () => {
    expect(viewToShow({ x: 0, y: 0 }, { x: 200, y: 300, zoom: 1 }, phone)).toBeNull()
  })
  it('画面の外なら、横は真ん中・縦は上から3分の1に来るように動かす。拡大の具合は変えない', () => {
    const v = viewToShow({ x: 1600, y: -900 }, { x: 200, y: 300, zoom: 0.5 }, phone)!
    expect(v.zoom).toBe(0.5)
    expect(1600 * v.zoom + v.x).toBe(200)
    expect(-900 * v.zoom + v.y).toBeCloseTo(700 / 3)
    expect(viewToShow({ x: 1600, y: -900 }, v, phone)).toBeNull()
  })
  it('端で一部だけ切れているときは、切れている分だけずらす', () => {
    // 右端：真ん中が370、幅180なので右に60はみ出す。余白8を足して68だけ左へ。縦は動かさない
    expect(viewToShow({ x: 170, y: 0 }, { x: 200, y: 300, zoom: 1 }, phone)).toEqual({ x: 132, y: 300, zoom: 1 })
    // 左端
    expect(viewToShow({ x: -120, y: 0 }, { x: 200, y: 300, zoom: 1 }, phone)).toEqual({ x: 218, y: 300, zoom: 1 })
  })
})

describe('openMaxZoom', () => {
  it('ツリーは、スマホで真ん中と次のことばが両方入る大きさにする', () => {
    for (const width of [360, 412]) {
      const zoom = openMaxZoom('tree', width)
      // 真ん中を画面の中央に置いて開き、次のことば（右に240）を足したあとの画面
      const view = viewToShow({ x: 240, y: 0 }, { x: width / 2, y: 300, zoom }, { width, height: 700 })!
      expect(view.x - 90 * zoom).toBeGreaterThanOrEqual(0) // 真ん中の左端が切れない
    }
  })
  it('PCと放射型は、今までどおり1.2倍まで', () => {
    expect(openMaxZoom('tree', 1280)).toBe(1.2)
    expect(openMaxZoom('radial', 360)).toBe(1.2)
  })
})
