// トップ画面（S-03）の一覧で使う、画面に依存しない処理。テストしやすいようにここへ集める
import { nodeLimitMessage } from '../limits'
import { MAP_TYPES, type MapType } from '../editor/model'

/** 並べ替えの種類（要件定義書：更新日・作成日・真ん中の文字） */
export type SortKey = 'updated' | 'created' | 'title'
export const SORT_KEYS: readonly SortKey[] = ['updated', 'created', 'title']
export const SORT_LABEL: Record<SortKey, string> = {
  updated: '更新日順',
  created: '作成日順',
  title: '名前順',
}

/** 一覧の見せ方 */
export type ViewMode = 'list' | 'card'

/** 一覧の1行 */
export type MapListItem = {
  id: string
  type: MapType
  /** 真ん中のノードの文字（空のこともある） */
  rootContent: string
  /** マップの名前（2026-12-17）。付けていなければ null で、真ん中の1行目を名前として出す */
  title: string | null
  createdAt: string
  updatedAt: string
  tags: string[]
}

/** URLから読み取った一覧の条件（詳細設計書 2章：?tag=〇〇&type=〇〇&sort=〇〇）。tagはタグの名前 */
export type ListParams = { sort: SortKey; type: MapType | null; tag: string | null }

const isSortKey = (v: string | null): v is SortKey => (SORT_KEYS as readonly string[]).includes(v ?? '')
export const isMapType = (v: string | null): v is MapType => (MAP_TYPES as readonly string[]).includes(v ?? '')

/** URLの条件を読む。知らない値は無視して初期値にする（URLを手で書き換えられても壊れないように） */
export const parseListParams = (sp: URLSearchParams): ListParams => {
  const sort = sp.get('sort')
  const type = sp.get('type')
  const tag = sp.get('tag')?.trim() ?? ''
  return { sort: isSortKey(sort) ? sort : 'updated', type: isMapType(type) ? type : null, tag: tag === '' ? null : tag }
}

/** 条件をURLに戻す。初期値はURLに出さない（URLを短く保つ）。知らない値は残す */
export const withListParams = (base: URLSearchParams, next: ListParams): URLSearchParams => {
  const sp = new URLSearchParams(base)
  if (next.sort === 'updated') sp.delete('sort')
  else sp.set('sort', next.sort)
  if (next.type === null) sp.delete('type')
  else sp.set('type', next.type)
  if (next.tag === null) sp.delete('tag')
  else sp.set('tag', next.tag)
  return sp
}

/** アプリのショートカット「新しいマップ」から開いたときの目印（/maps?new=1） */
export const NEW_MAP_PARAM = 'new'

/** 目印があれば、それを取り除いたURLの条件を返す（なければ null）。形を選ぶ画面を1回だけ出すため */
export const takeNewMapRequest = (sp: URLSearchParams): URLSearchParams | null => {
  if (!sp.has(NEW_MAP_PARAM)) return null
  const rest = new URLSearchParams(sp)
  rest.delete(NEW_MAP_PARAM)
  return rest
}

export const UNTITLED = '無題のマップ'

/**
 * 出す名前：名前を付けていればその名前（2026-12-17 真ん中のことばと分けた）。
 * 付けていなければ真ん中のノードの1行目。どちらも空なら「無題のマップ」
 */
export const displayTitle = (rootContent: string, title: string | null = null): string => {
  const named = title?.trim() ?? ''
  if (named !== '') return named
  const firstLine = rootContent.trim().split('\n')[0]?.trim() ?? ''
  return firstLine === '' ? UNTITLED : firstLine
}

/** 型とタグで絞り込んで並べ替える。元の配列は変えない */
export const arrangeList = (items: readonly MapListItem[], params: ListParams): MapListItem[] => {
  const filtered = items.filter(
    (m) => (!params.type || m.type === params.type) && (!params.tag || m.tags.includes(params.tag)),
  )
  switch (params.sort) {
    case 'updated':
      return filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    case 'created':
      return filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    case 'title': {
      // 無題は最後。同じ名前なら新しい方を先に
      return filtered.sort((a, b) => {
        const ta = displayTitle(a.rootContent, a.title)
        const tb = displayTitle(b.rootContent, b.title)
        const ua = ta === UNTITLED
        const ub = tb === UNTITLED
        if (ua !== ub) return ua ? 1 : -1
        return ta.localeCompare(tb, 'ja') || b.updatedAt.localeCompare(a.updatedAt)
      })
    }
  }
}

/** 日付の出し方：今年なら「12/3」、去年以前なら「2025/12/3」 */
export const formatListDate = (iso: string, now: Date = new Date()): string => {
  const d = new Date(iso)
  const md = `${d.getMonth() + 1}/${d.getDate()}`
  return d.getFullYear() === now.getFullYear() ? md : `${d.getFullYear()}/${md}`
}

/** マップを作れなかったときの文言（DBの上限のトリガーが返すエラー：詳細設計書 6章） */
export const createErrorMessage = (message: string | undefined): string => {
  if (message?.includes('LIMIT_MAP_RATE')) return '短い時間にたくさん作りました。1分ほど待ってから作ってください'
  if (message?.includes('LIMIT_MAPS')) return 'マップは10,000枚までです。ゴミ箱のマップを完全に削除すると、また作れます'
  const nodeLimit = nodeLimitMessage(message)
  if (nodeLimit) return nodeLimit
  return 'マップを作れませんでした。通信を確かめて、もう一度試してください'
}

/** タグごとの、一覧に出ている（ゴミ箱でない）マップの枚数 */
export const countByTag = (items: readonly MapListItem[]): Map<string, number> => {
  const counts = new Map<string, number>()
  for (const m of items) for (const t of m.tags) counts.set(t, (counts.get(t) ?? 0) + 1)
  return counts
}

/** タグの名前を変えた・消したとき、一覧の各マップのタグも合わせる（読み直さずに済むように） */
export const renameTagInList = (items: readonly MapListItem[], from: string, to: string | null): MapListItem[] =>
  items.map((m) =>
    m.tags.includes(from)
      ? {
          ...m,
          tags: (to === null ? m.tags.filter((t) => t !== from) : m.tags.map((t) => (t === from ? to : t))).sort((a, b) =>
            a.localeCompare(b, 'ja'),
          ),
        }
      : m,
  )

/**
 * 一覧から1枚取り出す（ゴミ箱へ入れたとき、読み直さずに画面から消すため）。
 * 見つからなければ taken は null で、一覧はそのまま
 */
export const takeMap = (
  items: readonly MapListItem[],
  id: string,
): { rest: MapListItem[]; taken: MapListItem | null } => {
  const taken = items.find((m) => m.id === id) ?? null
  return { rest: taken ? items.filter((m) => m.id !== id) : [...items], taken }
}

/** 取り出した1枚を一覧に戻す（「元に戻す」）。もう入っていれば二重にしない。並び順は arrangeList が決める */
export const putBackMap = (items: readonly MapListItem[], item: MapListItem): MapListItem[] =>
  items.some((m) => m.id === item.id) ? [...items] : [...items, item]
