// DBの上限（トリガー）が返すエラーを、画面の言葉に直す（詳細設計書 6章・2026-12-17に1人あたりの上限を追加）
// 上限の数を変えるときは、supabase/migrations の関数と一緒に変える

export const MAX_NODES_PER_MAP = 5000
export const MAX_NODES_PER_USER = 10000

/** ことば（ノード）の上限に届いたときの文言。上限のエラーでなければ null */
export const nodeLimitMessage = (message: string | undefined): string | null => {
  if (message?.includes('LIMIT_USER_NODES'))
    return `ことばは全部で${MAX_NODES_PER_USER.toLocaleString('ja-JP')}個までです。ゴミ箱のマップを完全に削除するか、いらないことばを消すと、また書けます`
  if (message?.includes('LIMIT_NODES'))
    return `1枚のマップに置けることばは${MAX_NODES_PER_MAP.toLocaleString('ja-JP')}個までです。別のマップに分けてください`
  return null
}
