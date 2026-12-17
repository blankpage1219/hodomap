// ツリーの形の線（2026-12-17）。向き合う側から出し入れする曲線。どちら側にするかは sideEdge.ts
import { BaseEdge, getBezierPath, Position, useInternalNode, type EdgeProps } from '@xyflow/react'
import { sideEdgeEnds } from './sideEdge'

export const SideEdge = ({ id, source, target, sourceX, sourceY, targetX, targetY, style, markerEnd }: EdgeProps) => {
  const s = useInternalNode(source)
  const t = useInternalNode(target)
  const e = sideEdgeEnds({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourceWidth: s?.measured.width ?? 0,
    targetWidth: t?.measured.width ?? 0,
  })
  const [path] = getBezierPath({
    sourceX: e.sx,
    sourceY: e.sy,
    sourcePosition: e.toRight ? Position.Right : Position.Left,
    targetX: e.tx,
    targetY: e.ty,
    targetPosition: e.toRight ? Position.Left : Position.Right,
  })
  return <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />
}
