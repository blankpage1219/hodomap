// 保存の仕組み（SaveQueue）が使う、Supabaseへの実際の送り先
import { chunk, DELETE_CHUNK } from '../../lib/batch'
import { db } from '../../lib/supabase'
import type { Transport } from './saveQueue'

export const supabaseTransport: Transport = {
  upsert: async (rows) => {
    const { error } = await db().from('nodes').upsert(rows)
    if (error) throw new Error(error.message)
  },
  remove: async (ids) => {
    // 途中で失敗しても、もう一度全部送れば同じ結果になる（消えたidは無視される）
    for (const part of chunk(ids, DELETE_CHUNK)) {
      const { error } = await db().from('nodes').delete().in('id', part)
      if (error) throw new Error(error.message)
    }
  },
}
