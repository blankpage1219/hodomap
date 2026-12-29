// 文字を入れることばが画面の外にあるとき、見える位置まで画面を動かす（2026-12-30）
// ことばが多いマップでは、足したことばが空いている場所を探して遠くに出ることがあり、どこに出たか分からなかった
import { TREE_GAP_X, type Point } from './layout'
import type { LayoutKind } from './model'

export type View = { x: number; y: number; zoom: number }
export type Size = { width: number; height: number }

const NODE: Size = { width: 180, height: 44 } // ことばの大きさの見積もり（幅は最大のとき）
const MARGIN = 8

/** 端からはみ出した分だけのずらす量。入っていれば0 */
const nudge = (center: number, half: number, length: number): number => {
  if (center - half < 0) return half - center
  if (center + half > length) return length - half - center
  return 0
}

/**
 * ことば（真ん中がat）が画面に全部入っていれば null。はみ出していれば、動かしたあとの画面の位置。
 * - 一部でも見えている：はみ出した分だけずらす（大きく動かすと、まわりのことばが見えなくなるため）
 * - まったく見えない：横は真ん中、縦は上から3分の1に置く（スマホでは下半分がキーボードに隠れるため）
 * 拡大の具合は変えない
 */
export const viewToShow = (at: Point, view: View, screen: Size): View | null => {
  const x = at.x * view.zoom + view.x
  const y = at.y * view.zoom + view.y
  const w = (NODE.width * view.zoom) / 2
  const h = (NODE.height * view.zoom) / 2
  const dx = nudge(x, w + MARGIN, screen.width)
  const dy = nudge(y, h + MARGIN, screen.height)
  if (dx === 0 && dy === 0) return null
  const outside = x + w <= 0 || x - w >= screen.width || y + h <= 0 || y - h >= screen.height
  if (!outside) return { x: view.x + dx, y: view.y + dy, zoom: view.zoom }
  return {
    x: screen.width / 2 - at.x * view.zoom,
    y: screen.height / 3 - at.y * view.zoom,
    zoom: view.zoom,
  }
}

const MAX_OPEN_ZOOM = 1.2

/**
 * マップを開いたときの、いちばん大きい拡大の具合。
 * 横に広がる形（ツリー）は、真ん中とその先のことばが横に2つ並ぶ大きさまでにする。
 * スマホで1.2倍のままだと、最初に「＋増やす」を押したとき真ん中が切れていた（2026-12-30）
 */
export const openMaxZoom = (kind: LayoutKind, screenWidth: number): number =>
  kind === 'radial' ? MAX_OPEN_ZOOM : Math.min(MAX_OPEN_ZOOM, (screenWidth - MARGIN * 2) / (TREE_GAP_X + NODE.width))
