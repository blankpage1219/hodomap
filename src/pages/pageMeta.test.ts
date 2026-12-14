import { describe, expect, it } from 'vitest'
import { BASE_TITLE, canonicalUrl, pageTitle } from './pageMeta'

describe('pageMeta', () => {
  it('トップは基本のタイトル、ほかは「ページ名｜ほどマップ」', () => {
    expect(pageTitle()).toBe(BASE_TITLE)
    expect(pageTitle('利用規約')).toBe('利用規約｜ほどマップ')
  })
  it('canonical はページごとのURL', () => {
    expect(canonicalUrl('/')).toBe('https://hodomap.com/')
    expect(canonicalUrl('/privacy')).toBe('https://hodomap.com/privacy')
  })
})
