// 設定画面のSupabaseの呼び出し（基本設計書 5章・詳細設計書 7章）
import { db } from '../../lib/supabase'

/**
 * アカウントを削除する。画面からは直接消せないので、Edge Function（delete-account）に頼む。
 * 誰を消すかはログイン中の証明（トークン）からEdge Functionが決める。画面からidは渡さない。
 * パスワードがある人は、本人の確かめ直しのためにパスワードを一緒に送る（2026-12-17）。
 * 断られたときは、Edge Functionが返す理由（password_required・wrong_password など）を投げる
 */
export const deleteAccount = async (password: string | null): Promise<void> => {
  const { data, error } = await db().functions.invoke<{ ok: boolean }>('delete-account', {
    method: 'POST',
    body: password ? { password } : {},
  })
  if (error) throw new Error(await deleteFailureCode(error))
  if (!data?.ok) throw new Error('delete_failed')
}

/** Edge Functionの断りの理由を取り出す（取れなければ delete_failed） */
const deleteFailureCode = async (error: unknown): Promise<string> => {
  const context = (error as { context?: unknown }).context
  if (context instanceof Response) {
    try {
      const body = (await context.json()) as { error?: unknown }
      if (typeof body.error === 'string') return body.error
    } catch {
      // 中身がJSONでなければ、下の決まった理由にする
    }
  }
  return 'delete_failed'
}

/** ログアウト。アカウント削除のあとは、サーバー側のログイン情報がもうないので、この端末の分だけ消す */
export const signOut = async (scope: 'global' | 'local' = 'global'): Promise<void> => {
  await db().auth.signOut({ scope })
}

/** 白紙のガイドを出すかを保存する（ログイン情報のメモ欄 user_metadata の show_guide） */
export const saveShowGuide = async (on: boolean): Promise<void> => {
  const { error } = await db().auth.updateUser({ data: { show_guide: on } })
  if (error) throw error
}
