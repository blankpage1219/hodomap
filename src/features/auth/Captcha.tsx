// ロボットよけ（Cloudflare Turnstile）の部品（2026-12-08）
// 「見えない確認」：ふつうは何も出ず、怪しいときだけチェックボックスが出る（appearance: interaction-only）
// 確認が終わると onToken に合言葉（トークン）を渡す。合言葉は1回しか使えないので、送ったあとは resetKey を変えて取り直す
// 2026-12-17：確認に失敗したまま止まっていた（諒さんのスマホで「確認をしています」が出続けた）。
//   読み込めなかったときは3秒後に2回まで読み直す。確認の失敗はTurnstileが自分でやり直す（retry: auto）。
//   それでも通らないあいだは、失敗の番号と「もう一度確認する」ボタンを出す（番号で原因を調べられるように）
import { useEffect, useRef, useState } from 'react'
import { captchaFailureMessage } from './captchaModel'

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  remove: (id: string) => void
}

const RELOAD_DELAY_MS = 3000
const MAX_RELOADS = 2
// この時間たっても成功も失敗も返ってこなければ、止まったとみなす（2026-12-17 本番で、返事がないまま止まるのを確認）
const STALL_MS = 15000
declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let loading: Promise<TurnstileApi> | null = null

/** Turnstileの読み込みは1回だけ（画面を行き来しても読み直さない） */
const loadTurnstile = (): Promise<TurnstileApi> => {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SCRIPT_URL
    s.async = true
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing')))
    s.onerror = () => {
      loading = null // 通信が切れていたときは、次に開いたときにもう一度読む
      reject(new Error('turnstile load failed'))
    }
    document.head.appendChild(s)
  })
  return loading
}

type Props = {
  siteKey: string
  onToken: (token: string | null) => void
  /** 数字を変えると、確認をやり直す（送ったあと・失敗したあと） */
  resetKey: number
}

export const Captcha = ({ siteKey, onToken, resetKey }: Props) => {
  const box = useRef<HTMLDivElement>(null)
  // 最新の onToken を覚えておく（部品を作り直さずに済むように）
  const tokenRef = useRef(onToken)
  useEffect(() => {
    tokenRef.current = onToken
  })
  // 失敗の番号（読み込めなかったときは load）。通ったら消す
  const [failure, setFailure] = useState<string | null>(null)
  // 数字を変えると、部品を作り直して確認をやり直す（自動の読み直しと「もう一度確認する」）
  const [attempt, setAttempt] = useState(0)
  const reloads = useRef(0)

  useEffect(() => {
    let id: string | null = null
    let alive = true
    let timer: number | undefined
    let stall: number | undefined
    tokenRef.current(null)
    loadTurnstile()
      .then((api) => {
        if (!alive || !box.current) return
        id = api.render(box.current, {
          sitekey: siteKey,
          appearance: 'interaction-only',
          language: 'ja',
          retry: 'auto',
          callback: (token: string) => {
            if (stall) window.clearTimeout(stall)
            setFailure(null)
            tokenRef.current(token)
          },
          'expired-callback': () => tokenRef.current(null),
          'error-callback': (code: string) => {
            if (stall) window.clearTimeout(stall)
            tokenRef.current(null)
            setFailure(String(code || 'error'))
            return true // こちらで扱ったことをTurnstileに伝える（やり直しはTurnstileに任せる）
          },
        })
        // 返事がないまま止まったら、1回だけ自動で作り直す。それでもだめなら「もう一度確認する」を出す
        stall = window.setTimeout(() => {
          if (!alive) return
          setFailure('timeout')
          if (reloads.current < MAX_RELOADS) {
            reloads.current += 1
            setAttempt((a) => a + 1)
          }
        }, STALL_MS)
      })
      .catch(() => {
        if (!alive) return
        setFailure('load')
        // 通信が切れていたときは、少し待って読み直す
        if (reloads.current < MAX_RELOADS) {
          reloads.current += 1
          timer = window.setTimeout(() => setAttempt((a) => a + 1), RELOAD_DELAY_MS)
        }
      })
    return () => {
      alive = false
      if (timer) window.clearTimeout(timer)
      if (stall) window.clearTimeout(stall)
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [siteKey, resetKey, attempt])

  return (
    <div>
      <div ref={box} />
      {failure && (
        <p className="sub" role="status">
          {captchaFailureMessage(failure)}{' '}
          <button
            type="button"
            className="secondary"
            onClick={() => {
              reloads.current = 0
              setFailure(null)
              setAttempt((a) => a + 1)
            }}
          >
            もう一度確認する
          </button>
        </p>
      )}
    </div>
  )
}
