// マップ画面の読み込み（基本設計書 5章「マップ：開く」）
import { readAll } from '../../lib/batch'
import { db } from '../../lib/supabase'
import { isMapType } from '../maps/listModel'
import type { EditorNode, MapType } from './model'

export type LoadedMap =
  | { kind: 'ok'; mapId: string; type: MapType; title: string | null; nodes: EditorNode[] }
  | { kind: 'notFound' } // ない・他人のもの（RLSで0件になる）・idの形がおかしい
  | { kind: 'inTrash' }

/** マップ1枚と、そのノード全部を読む */
export const loadMap = async (mapId: string): Promise<LoadedMap> => {
  const map = await db().from('maps').select('id, type, title, deleted_at').eq('id', mapId).maybeSingle()
  if (map.error) {
    // idがuuidの形でないと、DBが「形が違う」エラーを返す（22P02）。これは「見つからない」として扱う
    if (map.error.code === '22P02') return { kind: 'notFound' }
    throw map.error
  }
  if (!map.data || !isMapType(map.data.type)) return { kind: 'notFound' }
  if (map.data.deleted_at) return { kind: 'inTrash' }

  // 1回に読める行数に上限があるので、全部そろうまで続きを読む（並び順を決めないと、欠けや重なりが出る）
  const rows = await readAll(async (from, to) => {
    const { data, count, error } = await db()
      .from('nodes')
      .select('id, map_id, parent_id, is_root, content, x, y, sort_order', { count: 'exact' })
      .eq('map_id', mapId)
      .order('id')
      .range(from, to)
    if (error) throw error
    return { rows: data, total: count ?? data.length }
  })

  return {
    kind: 'ok',
    mapId,
    type: map.data.type,
    title: map.data.title,
    nodes: rows.map((r) => ({
      id: r.id,
      mapId: r.map_id,
      parentId: r.parent_id,
      isRoot: r.is_root,
      content: r.content,
      x: r.x,
      y: r.y,
      sortOrder: r.sort_order,
    })),
  }
}

/**
 * マップの名前を保存する（2026-12-17 真ん中のことばと分けた）。空なら null（真ん中の1行目を名前として出す）。
 * 100文字まで（DBの決まりと同じ）
 */
export const saveMapTitle = async (mapId: string, title: string): Promise<string | null> => {
  const cleaned = [...title.replace(/\s+/g, ' ').trim()].slice(0, MAX_TITLE).join('')
  const value = cleaned === '' ? null : cleaned
  const { error } = await db().from('maps').update({ title: value }).eq('id', mapId)
  if (error) throw error
  return value
}

export const MAX_TITLE = 100
