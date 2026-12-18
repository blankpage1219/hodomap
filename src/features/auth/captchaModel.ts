// ロボットよけ（Cloudflare Turnstile）の、画面に依存しない処理（2026-12-08）
// 登録・ログイン・パスワード再設定のメールで、ロボットによる大量の偽登録やメールの連打を防ぐ。
// 鍵（サイトキー）が .env.local にないときは、ロボットよけを使わず今までどおり動く

/** 公開してよい「サイトキー」。秘密の鍵（シークレットキー）はSupabaseの管理画面にだけ入れる */
export const captchaSiteKey = (env: Record<string, unknown> = import.meta.env): string | null => {
  const key = env.VITE_TURNSTILE_SITE_KEY
  return typeof key === 'string' && key.trim() !== '' ? key.trim() : null
}

/**
 * 送る前の点検。ロボットよけを使っていて、まだ確認が終わっていなければ、画面に出す文を返す。
 * 見えない確認なので、ふつうは画面を開いて数秒で終わっている
 */
export const captchaProblem = (enabled: boolean, token: string | null): string | null =>
  enabled && !token ? '確認をしています。数秒待ってから、もう一度押してください' : null

/**
 * ロボットよけの確認に失敗したときの文（2026-12-17）。番号はCloudflareの失敗の番号（load は読み込めなかったとき）。
 * 番号を出すのは、問い合わせのときに原因を調べられるようにするため
 */
export const captchaFailureMessage = (code: string): string =>
  code === 'load'
    ? 'ロボットよけの確認を読み込めませんでした。通信を確かめてください。広告ブロックを使っていれば、止めてみてください。'
    : code === 'timeout'
      ? 'ロボットよけの確認に時間がかかっています。'
      : `ロボットよけの確認がうまくいっていません（番号 ${code}）。`

/** 押したあと待っても、ロボットよけの確認が終わらなかったとき（2026-12-18） */
export const CAPTCHA_TIMEOUT_MESSAGE =
  'ロボットよけの確認が終わりませんでした。下の「もう一度確認する」を押すか、ページを開き直して試してください'
