// ロボットよけ（Turnstile）の合言葉の受け取り（2026-12-18）
// 自動入力でメールとパスワードが一瞬で入ると、確認が終わる前にボタンを押せてしまい、
// 「確認をしています。数秒待ってから、もう一度押してください」で止まっていた（諒さんのスマホ）。
// 押したときにまだ合言葉がなければ、エラーにせず届くまで待って、そのまま送る。
import { useCallback, useRef, useState } from 'react'

/** 待つ長さの上限。Captcha.tsx は15秒で止まったとみなして作り直すので、それより少し長く */
export const CAPTCHA_WAIT_MS = 20000

export const useCaptchaToken = (enabled: boolean) => {
  const tokenRef = useRef<string | null>(null)
  const waiters = useRef<((token: string | null) => void)[]>([])
  // 数字を変えると Captcha が確認をやり直す（合言葉は1回しか使えないので、使ったら取り直す）
  const [round, setRound] = useState(0)

  /** Captcha に渡す。合言葉が届いたら、待っている送信に渡す */
  const onToken = useCallback((token: string | null) => {
    tokenRef.current = token
    if (token) {
      const list = waiters.current
      waiters.current = []
      for (const resolve of list) resolve(token)
    }
  }, [])

  /**
   * 合言葉を1つ使う。まだ届いていなければ、届くまで待つ。
   * ロボットよけを使っていないときは undefined、待っても届かなかったときは null
   */
  const take = useCallback(
    async (waitMs: number = CAPTCHA_WAIT_MS): Promise<string | undefined | null> => {
      if (!enabled) return undefined
      const token =
        tokenRef.current ??
        (await new Promise<string | null>((resolve) => {
          waiters.current.push(resolve)
          window.setTimeout(() => {
            waiters.current = waiters.current.filter((w) => w !== resolve)
            resolve(null)
          }, waitMs)
        }))
      if (token === null) return null
      tokenRef.current = null
      setRound((n) => n + 1)
      return token
    },
    [enabled],
  )

  return { onToken, round, take }
}
