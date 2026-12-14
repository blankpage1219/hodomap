import { useEffect } from 'react'

const SITE = 'https://hodomap.com'
export const BASE_TITLE = 'ほどマップ｜頭の中を整える、静かなマインドマップ'

/** 検索結果やタブに出るタイトル。下のページは「ページ名｜ほどマップ」にする */
export const pageTitle = (name?: string) => (name ? `${name}｜ほどマップ` : BASE_TITLE)

/** 正式なURLの目印（canonical）。ページごとに自分のURLを指す */
export const canonicalUrl = (path: string) => `${SITE}${path === '/' ? '/' : path}`

/** ページを開いたときに、タイトルと canonical をそのページのものに変える */
export const usePageMeta = (path: string, name?: string) => {
  useEffect(() => {
    document.title = pageTitle(name)
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (link) link.href = canonicalUrl(path)
  }, [path, name])
}
