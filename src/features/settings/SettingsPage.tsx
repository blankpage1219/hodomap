// S-06 設定画面（基本設計書 4章）：メールアドレス、ログイン方法、パスワードの変更、ログアウト、アカウント削除
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { failureCode, sendReauthCode, updatePassword } from '../auth/authApi'
import { authErrorMessage, checkNewPassword } from '../auth/authModel'
import { NEW_PASSWORD_HINT, PasswordInput } from '../auth/PasswordInput'
import { deleteAccount, saveShowGuide, signOut } from './settingsApi'
import { canDeleteAccount, DELETE_WORD, deleteErrorMessage, FEEDBACK_EMAIL, feedbackMailto, loginMethodLabel, needsPasswordToDelete, showGuideOf } from './settingsModel'
import styles from './SettingsPage.module.css'

export const SettingsPage = () => {
  const navigate = useNavigate()
  const { session } = useSession()
  const user = session?.user
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const logout = async () => {
    setLoggingOut(true)
    try {
      await signOut()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <main className="page">
      <Link to="/maps">← 一覧</Link>
      <h1>設定</h1>

      <section className={styles.section} aria-labelledby="account-title">
        <h2 id="account-title" className={styles.heading}>
          アカウント
        </h2>
        <dl className={styles.info}>
          <dt>メールアドレス</dt>
          <dd>{user?.email ?? '—'}</dd>
          <dt>ログイン方法</dt>
          <dd>{user ? loginMethodLabel(user.app_metadata?.providers as string[] | undefined) : '—'}</dd>
        </dl>
        <button type="button" className="secondary" disabled={loggingOut} onClick={() => void logout()}>
          {loggingOut ? 'ログアウトしています…' : 'ログアウト'}
        </button>
      </section>

      {user && <GuideSection initial={showGuideOf(user.user_metadata)} />}

      {user && ((user.app_metadata?.providers as string[] | undefined) ?? []).includes('email') && (
        <PasswordSection email={user.email ?? ''} />
      )}

      <section className={styles.section} aria-labelledby="feedback-title">
        <h2 id="feedback-title" className={styles.heading}>
          ご意見・不具合の報告
        </h2>
        <p className="sub">困ったことや、使いにくいところがあれば教えてください。メールアプリが開きます。</p>
        <p>
          <a href={feedbackMailto()}>メールで送る</a>
        </p>
        <p className="sub">開かないときは、{FEEDBACK_EMAIL} へ送ってください。</p>
      </section>

      <section className={styles.section} aria-labelledby="danger-title">
        <h2 id="danger-title" className={styles.heading}>
          アカウントの削除
        </h2>
        <p className="sub">
          アカウントと、すべてのマップ・タグを完全に削除します。ゴミ箱にも残らず、元に戻せません。
        </p>
        <button type="button" className={styles.danger} onClick={() => setConfirmOpen(true)}>
          アカウントを削除
        </button>
      </section>

      <DeleteAccountDialog
        open={confirmOpen}
        withPassword={needsPasswordToDelete(user?.app_metadata?.providers as string[] | undefined)}
        onClose={() => setConfirmOpen(false)}
        onDeleted={async () => {
          await signOut('local').catch(() => undefined)
          navigate('/', { replace: true })
        }}
      />
    </main>
  )
}

/**
 * 白紙のガイドのオン・オフ（2026-12-08）。慣れた人は消せるようにする。
 * 押したらすぐ画面に反映し、保存に失敗したら元に戻す
 */
const GuideSection = ({ initial }: { initial: boolean }) => {
  const [on, setOn] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggle = async (next: boolean) => {
    setOn(next)
    setBusy(true)
    setError(null)
    try {
      await saveShowGuide(next)
    } catch {
      setOn(!next)
      setError('保存できませんでした。時間をおいて試してください')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.section} aria-labelledby="guide-title">
      <h2 id="guide-title" className={styles.heading}>
        ガイド
      </h2>
      <label className={styles.switchRow}>
        <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void toggle(e.target.checked)} />
        空のことばに問いかけを出す
      </label>
      <p className="sub">「何があった？」「なぜそうなった？」のような問いかけを、書く前の空のことばに薄く出します。慣れたらオフにできます。</p>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

/**
 * パスワードを決める・変える（2026-12-07）。メールアドレスで登録した人だけに出す。
 * 前のメールのリンクだけの方式で作ったアカウントはパスワードがないので、ここで初めて決めることもできる
 * 2026-12-18：ログインから24時間以上たっていたら、メールに届く確認コードを入れてもらう（Secure password change）。
 *   ロックしていないスマホを触られても、パスワードを変えて乗っ取られないように
 */
const PasswordSection = ({ email }: { email: string }) => {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  // 確認コードを送ったあと（null＝まだ送っていない）
  const [code, setCode] = useState<string | null>(null)

  const reset = () => {
    setPassword('')
    setConfirm('')
    setCode(null)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const problem = checkNewPassword(password, email, confirm)
    if (problem) {
      setError(problem)
      return
    }
    if (code !== null && code.trim() === '') {
      setError('メールに届いた確認コードを入れてください')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await updatePassword(password, code?.trim() || undefined)
      reset()
      setOpen(false)
      setDone(true)
    } catch (err) {
      const failure = failureCode(err)
      if (failure === 'reauthentication_needed' && code === null) {
        // ログインから時間がたっているので、本人確認のコードをメールに送る
        try {
          await sendReauthCode()
          setCode('')
        } catch (sendErr) {
          setError(authErrorMessage(failureCode(sendErr), '確認コードを送れませんでした。時間をおいて試してください'))
        }
      } else {
        setError(authErrorMessage(failure, 'パスワードを変えられませんでした。時間をおいて試してください'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className={styles.section} aria-labelledby="password-title">
      <h2 id="password-title" className={styles.heading}>
        パスワード
      </h2>
      {open ? (
        <form className={styles.passwordForm} onSubmit={submit} noValidate>
          <PasswordInput
            label="新しいパスワード"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            disabled={busy}
            hint={NEW_PASSWORD_HINT}
          />
          <PasswordInput label="新しいパスワード（確認用）" value={confirm} onChange={setConfirm} autoComplete="new-password" disabled={busy} />
          {code !== null && (
            <div className={styles.codeField}>
              <p className="sub">
                安全のため、{email} に確認コードを送りました。届いた数字を入れて、もう一度「このパスワードにする」を押してください。
              </p>
              <label>
                確認コード
                <input
                  value={code}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  disabled={busy}
                  onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, ''))}
                />
              </label>
            </div>
          )}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          <div className={styles.dialogActions}>
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => {
                reset()
                setOpen(false)
              }}
            >
              やめる
            </button>
            <button type="submit" disabled={busy}>
              {busy ? '変えています…' : 'このパスワードにする'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {done && (
            <p role="status" className="sub">
              パスワードを変えました。
            </p>
          )}
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setDone(false)
              setOpen(true)
            }}
          >
            パスワードを変える
          </button>
        </>
      )}
    </section>
  )
}

/** 「削除」と入力しないとボタンを押せない確認ダイアログ（2026-12-04決定） */
// 2026-12-17：パスワードがある人は、パスワードも入れてもらう（本人の確かめ直し。確かめるのはEdge Function）
const DeleteAccountDialog = ({
  open,
  onClose,
  onDeleted,
  withPassword,
}: {
  open: boolean
  onClose: () => void
  onDeleted: () => Promise<void>
  withPassword: boolean
}) => {
  const ref = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  const close = () => {
    if (busy) return
    setText('')
    setPassword('')
    setError(null)
    onClose()
  }

  const ready = canDeleteAccount(text) && (!withPassword || password.length > 0)

  const submit = async () => {
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      await deleteAccount(withPassword ? password : null)
      await onDeleted()
    } catch (e) {
      setError(deleteErrorMessage(e instanceof Error ? e.message : ''))
      setPassword('')
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="delete-account-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <h2 id="delete-account-title" className={styles.dialogTitle}>
        アカウントを削除しますか？
      </h2>
      <p>すべてのマップとタグが完全に消えます。元に戻せません。</p>
      <label className={styles.confirmLabel}>
        続けるには「{DELETE_WORD}」と入力してください
        <input
          value={text}
          disabled={busy}
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault()
              void submit()
            }
          }}
        />
      </label>
      {withPassword && (
        <PasswordInput label="本人の確認のため、パスワード" value={password} onChange={setPassword} autoComplete="current-password" disabled={busy} />
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.dialogActions}>
        <button type="button" className="secondary" disabled={busy} onClick={close}>
          やめる
        </button>
        <button type="button" className={styles.dangerFilled} disabled={!ready || busy} onClick={() => void submit()}>
          {busy ? '削除しています…' : '完全に削除する'}
        </button>
      </div>
    </dialog>
  )
}
