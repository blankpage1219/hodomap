// ツリーの形の線を、どちら側から出し入れするか（2026-12-17 諒さん）
// これまでは「つなぐ先の右から出て、ことばの左に入る」に決め打ちで、ことばをつなぐ先の左側へ動かすと、
// 線がことばの上を通って折り返していた。左右の位置を比べて、向き合う側から出し入れする。

export type EdgeEnds = { sx: number; sy: number; tx: number; ty: number; toRight: boolean }

/**
 * React Flowが渡す線の端（つなぐ先の右のつなぎ目・ことばの左のつなぎ目）と、2つの幅から、実際に使う端を決める。
 * ことばの真ん中が、つなぐ先の真ん中より右なら今までどおり。左なら、つなぐ先の左から出て、ことばの右に入る
 */
export const sideEdgeEnds = (p: {
  sourceX: number
  sourceY: number
  targetX: number
  targetY: number
  sourceWidth: number
  targetWidth: number
}): EdgeEnds => {
  const sourceCenter = p.sourceX - p.sourceWidth / 2
  const targetCenter = p.targetX + p.targetWidth / 2
  const toRight = targetCenter >= sourceCenter
  return toRight
    ? { sx: p.sourceX, sy: p.sourceY, tx: p.targetX, ty: p.targetY, toRight }
    : { sx: p.sourceX - p.sourceWidth, sy: p.sourceY, tx: p.targetX + p.targetWidth, ty: p.targetY, toRight }
}
