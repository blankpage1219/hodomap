// 設定画面（S-06）の、画面に依存しない処理

/** アカウント削除のボタンを押せるようにするために、入力してもらう言葉（基本設計書 4章） */
export const DELETE_WORD = '削除'

/** 入力が「削除」と一致したら押せる（前後の空白は無視する） */
export const canDeleteAccount = (input: string): boolean => input.trim() === DELETE_WORD

/** アカウント削除のときにパスワードを入れてもらう人か（メールアドレスとパスワードで登録した人） */
export const needsPasswordToDelete = (providers: readonly string[] | undefined): boolean =>
  (providers ?? []).includes('email')

/** アカウント削除を断られたときの文言（Edge Function delete-account の理由に合わせる・2026-12-17） */
export const deleteErrorMessage = (code: string): string => {
  switch (code) {
    case 'wrong_password':
      return 'パスワードが違います'
    case 'password_required':
      return 'パスワードを入れてください'
    case 'too_many_attempts':
      return 'パスワードを何度もまちがえました。15分ほど待ってから試してください'
    case 'reauth_required':
      return '安全のため、一度ログアウトしてログインし直してから、10分以内に削除してください'
    default:
      return '削除できませんでした。時間をおいて試してください'
  }
}

/** ログイン方法の表示。Supabaseのprovider名を画面の言葉にする */
export const loginMethodLabel = (providers: readonly string[] | undefined): string => {
  const labels = (providers ?? []).map((p) => (p === 'google' ? 'Google' : p === 'email' ? 'メールアドレスとパスワード' : p))
  return labels.length > 0 ? [...new Set(labels)].join('・') : '不明'
}

/**
 * 白紙のガイド（空のノードの問いかけ）を出すか（2026-12-08）。
 * Supabaseのログイン情報のメモ欄（user_metadata）に show_guide として持つので、スマホとPCで同じ設定になる。
 * まだ決めていない人は「出す」
 */
export const showGuideOf = (metadata: Readonly<Record<string, unknown>> | null | undefined): boolean =>
  metadata?.show_guide !== false

/** ご意見・不具合の報告の送り先（2026-12-25） */
export const FEEDBACK_EMAIL = 'hello@hodomap.com'

/** メールアプリを開くリンク。件名と、書き方の見本を先に入れておく（2026-12-25） */
export const feedbackMailto = (): string => {
  const subject = '【ほどマップ】ご意見・不具合の報告'
  const body = [
    '分かるところだけで大丈夫です。',
    '',
    '■ 何をしようとしたとき：',
    '',
    '■ どうなったか・困ったこと：',
    '',
    '■ 使っている端末（例：iPhone、Android、パソコン）：',
    '',
  ].join('\r\n')
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
