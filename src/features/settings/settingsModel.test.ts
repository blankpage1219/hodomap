import { describe, expect, it } from 'vitest'
import { canDeleteAccount, deleteErrorMessage, feedbackMailto, loginMethodLabel, needsPasswordToDelete, showGuideOf } from './settingsModel'

describe('canDeleteAccount', () => {
  it('「削除」と入れたときだけ押せる', () => {
    expect(canDeleteAccount('削除')).toBe(true)
    expect(canDeleteAccount(' 削除 ')).toBe(true)
    expect(canDeleteAccount('')).toBe(false)
    expect(canDeleteAccount('さくじょ')).toBe(false)
    expect(canDeleteAccount('削除する')).toBe(false)
  })
})

describe('loginMethodLabel', () => {
  it('providerを画面の言葉にする', () => {
    expect(loginMethodLabel(['email'])).toBe('メールアドレスとパスワード')
    expect(loginMethodLabel(['google', 'email'])).toBe('Google・メールアドレスとパスワード')
  })
  it('分からなければ「不明」', () => {
    expect(loginMethodLabel(undefined)).toBe('不明')
    expect(loginMethodLabel([])).toBe('不明')
  })
})

describe('showGuideOf', () => {
  it('まだ決めていない人は出す', () => {
    expect(showGuideOf(undefined)).toBe(true)
    expect(showGuideOf({})).toBe(true)
  })
  it('オフにした人だけ出さない', () => {
    expect(showGuideOf({ show_guide: false })).toBe(false)
    expect(showGuideOf({ show_guide: true })).toBe(true)
  })
})

describe('needsPasswordToDelete', () => {
  it('メールアドレスとパスワードの人だけ', () => {
    expect(needsPasswordToDelete(['email'])).toBe(true)
    expect(needsPasswordToDelete(['google', 'email'])).toBe(true)
    expect(needsPasswordToDelete(['google'])).toBe(false)
    expect(needsPasswordToDelete(undefined)).toBe(false)
  })
})

describe('deleteErrorMessage', () => {
  it('理由ごとの文言', () => {
    expect(deleteErrorMessage('wrong_password')).toBe('パスワードが違います')
    expect(deleteErrorMessage('too_many_attempts')).toContain('15分')
    expect(deleteErrorMessage('reauth_required')).toContain('ログインし直して')
    expect(deleteErrorMessage('delete_failed')).toContain('時間をおいて')
    expect(deleteErrorMessage('なにか')).toContain('時間をおいて')
  })
})

describe('feedbackMailto', () => {
  it('送り先・件名・書き方の見本が入る', () => {
    const url = new URL(feedbackMailto())
    expect(url.protocol).toBe('mailto:')
    expect(url.pathname).toBe('hello@hodomap.com')
    expect(url.searchParams.get('subject')).toBe('【ほどマップ】ご意見・不具合の報告')
    expect(url.searchParams.get('body')).toContain('■ 何をしようとしたとき')
  })
})
