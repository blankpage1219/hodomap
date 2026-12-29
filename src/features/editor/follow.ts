// 文字を入れることばが画面の外にあるとき、見える位置まで画面を動かす（2026-12-30）
// ことばが多いマップでは、足したことばが空いている場所を探して遠くに出ることがあり、どこに出たか分からなかった
import type { Point } from './layout'

export type View = { x: number; y: number; zoom: number }
export type Size = { width: number; height: number }

const NODE: Size = { width: 180, height: 44 } // ことばの大きさの見積もり（幅は最大のとき）
const MARGIN = 8

/** ことば（真ん中がat）が画面に全部入っていれば null。はみ出していれば、動かしたあとの画面の位置 */
export const viewToShow = (at: Point, view: View, screen: Size): View | null => {
  const x = at.x * view.zoom + view.x
  const y = at.y * view.zoom + view.y
  const w = (NODE.width * view.zoom) / 2 + MARGIN
  const h = (NODE.height * view.zoom) / 2 + MARGIN
  if (x - w >= 0 && x + w <= screen.width && y - h >= 0 && y + h <= screen.height) return null
  // 大きさ（拡大の具合）は変えない。縦は上から3分の1に置く（スマホでは下半分がキーボードに隠れるため）
  return {
    x: screen.width / 2 - at.x * view.zoom,
    y: screen.height / 3 - at.y * view.zoom,
    zoom: view.zoom,
  }
}
