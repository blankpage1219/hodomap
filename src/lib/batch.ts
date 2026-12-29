// たくさんの行を、小分けにして読み書きする
// Supabaseは1回に返す行数に上限がある（初期設定は1,000行）。超えた分はエラーにならず、黙って欠ける

/** 1回に読む行数 */
export const PAGE_SIZE = 1000

/** 1回の削除で送るidの数。idはURLに並ぶので、多すぎるとURLが長くなりすぎて失敗する */
export const DELETE_CHUNK = 100

export const chunk = <T>(items: readonly T[], size: number): T[][] => {
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}

/**
 * 全部の行を読み終わるまで、続きを読む。totalは1回目に数えた全体の行数。
 * 1,000行以下なら、読むのは1回だけ（ふつうのマップは今までと同じ速さ）
 */
export const readAll = async <T>(
  readPage: (from: number, to: number) => Promise<{ rows: T[]; total: number }>,
): Promise<T[]> => {
  const all: T[] = []
  for (;;) {
    const { rows, total } = await readPage(all.length, all.length + PAGE_SIZE - 1)
    all.push(...rows)
    if (all.length >= total || rows.length === 0) return all
  }
}
