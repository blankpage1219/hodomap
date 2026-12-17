// トップ画面の、マップ1枚ごとの「ゴミ箱へ入れる」ボタン（2026-12-17）。
// 前は「…」のメニューだったが、中身が「ゴミ箱へ入れる」だけだったので、ゴミ箱のマークを直接出す（諒さん）。
// 押すとすぐゴミ箱へ入り、下に「元に戻す」が6秒出る。30日は戻せるので確認の画面は出さない（2026-12-08の決定）。
// 複製など、ほかの操作が増えたら「…」のメニューに戻す。ドラッグで左のゴミ箱へ落とすのはPCだけの近道
import styles from './MapListPage.module.css'

type Props = {
  /** 読み上げ用。どのマップのボタンかを伝える */
  title: string
  onTrash: () => void
}

export const MapTrashButton = ({ title, onTrash }: Props) => (
  <button type="button" className={styles.itemTrash} aria-label={`「${title}」をゴミ箱へ入れる`} title="ゴミ箱へ入れる" onClick={onTrash}>
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h16" />
      <path d="M9 7V4.5h6V7" />
      <path d="M6.5 7l1 12.5h9l1-12.5" />
      <path d="M10 11v5.5M14 11v5.5" />
    </svg>
  </button>
)
