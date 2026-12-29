import { describe, expect, it, vi } from 'vitest'
import { chunk, readAll } from './batch'

/** 1回にmax行までしか返さないDBのまね */
const fakeDb = (count: number, max: number) => {
  const rows = Array.from({ length: count }, (_, i) => i)
  return vi.fn(async (from: number, to: number) => ({
    rows: rows.slice(from, Math.min(to + 1, from + max)),
    total: count,
  }))
}

describe('readAll', () => {
  it('1,000行までなら1回で読み終わる', async () => {
    const db = fakeDb(1000, 1000)
    expect(await readAll(db)).toHaveLength(1000)
    expect(db).toHaveBeenCalledTimes(1)
  })
  it('1,000行を超えても、欠けも重なりもなく全部読む', async () => {
    const all = await readAll(fakeDb(5000, 1000))
    expect(all).toEqual(Array.from({ length: 5000 }, (_, i) => i))
  })
  it('DBの上限がもっと小さくても、全部読む', async () => {
    expect(await readAll(fakeDb(1200, 500))).toHaveLength(1200)
  })
  it('0行なら空。途中で行が減っても止まる', async () => {
    expect(await readAll(fakeDb(0, 1000))).toEqual([])
    const shrinking = async (from: number) => ({ rows: from === 0 ? [1, 2] : [], total: 5 })
    expect(await readAll(shrinking)).toEqual([1, 2])
  })
})

describe('chunk', () => {
  it('順番を保って分ける', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(chunk([], 2)).toEqual([])
  })
})
