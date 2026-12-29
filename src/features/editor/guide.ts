// 白紙で迷わないためのガイド（構想メモ「白紙で迷う人への簡単なガイド」①・2026-12-07）
// 空のノードに、型と場所に合わせた薄い問いかけを出す。書き始めたら消える（入力欄のplaceholder）。
// 問いかけは答えを出さず、本人が考えるきっかけだけを渡す。
// 編集欄の幅（150px＝全角10文字）に収まるよう、10文字以内にする
import type { EditorNode, MapType } from './model'

/** 真ん中のノードの問いかけ */
const ROOT_HINT: Record<MapType, string> = {
  radial: '今、頭にあること',
  logic_tree: '分けて考えたいこと',
  why_tree: '気になっていること',
  three_split: '今、頭にあること',
}

/** 3分けの3つの見出し（DBの create_map が最初に作る文字）の下に出す問いかけ */
const THREE_SPLIT_HINT: Record<string, string> = {
  事実: '何があった？',
  気持ち: 'どう感じた？',
  やること: '次に何をする？',
}

/** 真ん中以外のノードの問いかけ（型ごと） */
const CHILD_HINT: Record<MapType, string> = {
  radial: 'ほかに浮かぶことは？',
  logic_tree: '分けると何がある？',
  why_tree: 'なぜそうなった？',
  three_split: '思いつくこと',
}

/**
 * 空のノードに出す問いかけ。
 * 3分けでは、そのノードがどの見出し（事実・気持ち・やること）の下にあるかで変える。
 * 見出しの文字を書き換えていたら、ふつうの問いかけにする
 */
export const hintFor = (type: MapType, node: EditorNode, byId: ReadonlyMap<string, EditorNode>): string => {
  if (node.isRoot) return ROOT_HINT[type]
  if (type === 'three_split') {
    const heading = headingOf(node, byId)
    const hint = heading ? THREE_SPLIT_HINT[heading.content.trim()] : undefined
    if (hint) return hint
  }
  return CHILD_HINT[type]
}

/**
 * 3分けの見出しが、最初に入っている文字（事実・気持ち・やること）のままか。
 * そのままの間は、薄い字の案内として見せる（2026-12-19 諒さん：案B。白い字で最初から入っていて分かりにくかった）。
 * 書き換えたら、ふつうのことばとして見せる
 */
export const isGuideHeading = (type: MapType, node: EditorNode, byId: ReadonlyMap<string, EditorNode>): boolean => {
  if (type !== 'three_split' || node.parentId === null) return false
  if (byId.get(node.parentId)?.isRoot !== true) return false
  return Object.hasOwn(THREE_SPLIT_HINT, node.content.trim())
}

/** 真ん中のすぐ下にある祖先（3分けの見出し）を探す。自分が見出しなら null（見出しの下ではない） */
const headingOf = (node: EditorNode, byId: ReadonlyMap<string, EditorNode>): EditorNode | null => {
  let current = node
  const seen = new Set<string>() // 壊れたデータで回り続けないための守り
  while (current.parentId !== null && !seen.has(current.id)) {
    seen.add(current.id)
    const parent = byId.get(current.parentId)
    if (!parent) return null
    if (parent.isRoot) return current === node ? null : current
    current = parent
  }
  return null
}

/**
 * まだ何も書いていない、作ったままのマップか。真ん中が空で、ほかには最初から入っている見出し（3分け）しかない。
 * このときは、開いてすぐ真ん中に文字を打てるようにする（2026-12-30。作った直後はボタンが全部灰色で、何をすればいいか分からなかった）
 */
export const untouchedRoot = (type: MapType, nodes: readonly EditorNode[]): EditorNode | null => {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const root = nodes.find((n) => n.isRoot)
  if (!root || root.content.trim() !== '') return null
  return nodes.every((n) => n === root || isGuideHeading(type, n, byId)) ? root : null
}
