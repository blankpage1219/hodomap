import { describe, expect, it } from 'vitest'
import { captchaFailureMessage, captchaProblem, captchaSiteKey } from './captchaModel'

describe('captchaSiteKey（ロボットよけの鍵）', () => {
  it('鍵がなければ使わない', () => {
    expect(captchaSiteKey({})).toBeNull()
    expect(captchaSiteKey({ VITE_TURNSTILE_SITE_KEY: '' })).toBeNull()
    expect(captchaSiteKey({ VITE_TURNSTILE_SITE_KEY: '   ' })).toBeNull()
  })
  it('鍵があれば前後の空白を落として使う', () => {
    expect(captchaSiteKey({ VITE_TURNSTILE_SITE_KEY: ' 1x00000000000000000000AA ' })).toBe('1x00000000000000000000AA')
  })
})

describe('captchaProblem（送る前の点検）', () => {
  it('ロボットよけを使っていなければ、いつでも送れる', () => {
    expect(captchaProblem(false, null)).toBeNull()
  })
  it('使っていて確認が終わっていれば送れる', () => {
    expect(captchaProblem(true, 'token')).toBeNull()
  })
  it('使っていて確認がまだなら、待つように伝える', () => {
    expect(captchaProblem(true, null)).toContain('数秒待って')
  })
})

describe('captchaFailureMessage（確認に失敗したとき）', () => {
  it('読み込めなかったとき', () => {
    expect(captchaFailureMessage('load')).toContain('読み込めませんでした')
  })
  it('返事がないまま止まったとき', () => {
    expect(captchaFailureMessage('timeout')).toContain('時間がかかっています')
  })
  it('Cloudflareの番号を出す', () => {
    expect(captchaFailureMessage('110200')).toContain('番号 110200')
  })
})
