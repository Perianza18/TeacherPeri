import { describe, expect, it, vi } from 'vitest'
import { closeFinishedWeeks, compareRows, forgetClosedWeeks, periodRange, rankingValues } from '../lib/rankings.js'
import Problem from '../models/Problem.js'
import WeeklyClose from '../models/WeeklyClose.js'

const range = (period, at) => Object.fromEntries(Object.entries(periodRange(period, new Date(at))).map(([key, value]) => [key, value.toISOString()]))

describe('extended ranking week', () => {
  it('keeps the same start until December 7 and restores normal weeks afterwards', () => {
    const extended = { from: '2026-11-23T06:00:00.000Z', to: '2026-12-07T06:00:00.000Z' }
    expect(range('week', '2026-11-29T06:00:00Z')).toEqual(extended)
    expect(range('week', '2026-11-30T06:00:00Z')).toEqual(extended)
    expect(range('week', '2026-12-07T05:59:59Z')).toEqual(extended)
    expect(range('week', '2026-12-07T06:00:00Z')).toEqual({ from: extended.to, to: '2026-12-14T06:00:00.000Z' })
    expect((new Date(extended.to) - new Date('2026-11-29T06:00:00Z')) / 86400e3).toBe(8)
  })

  it('counts the same approvals without resetting them and does not close on November 30', async () => {
    const aggregate = vi.spyOn(Problem, 'aggregate').mockResolvedValue([{ _id: 'member', n: 24 }])
    const find = vi.spyOn(WeeklyClose, 'find').mockReturnValue({ select: () => ({ lean: async () => [] }) })
    try {
      const before = periodRange('week', new Date('2026-11-29T06:00:00Z'))
      const after = periodRange('week', new Date('2026-11-30T06:00:00Z'))
      expect(await rankingValues('problems', before)).toEqual(await rankingValues('problems', after))
      expect(aggregate.mock.calls[0][0][0].$match.approvedAt).toEqual({ $gte: before.from, $lt: before.to })
      forgetClosedWeeks()
      await closeFinishedWeeks(new Date('2026-11-30T06:00:00Z'))
      expect(aggregate).toHaveBeenCalledTimes(2)
    } finally {
      aggregate.mockRestore()
      find.mockRestore()
      forgetClosedWeeks()
    }
  })
})

describe('«Este mes»', () => {
  it('covers the last 30 days in Mexico City, today included, across months and the extended week', () => {
    // 1 January 2027, 00:30 in Mexico City: December still counts.
    expect(range('month', '2027-01-01T06:30:00Z')).toEqual({ from: '2026-12-03T06:00:00.000Z', to: '2027-01-02T06:00:00.000Z' })
    // One hour earlier it is still 31 December there.
    expect(range('month', '2027-01-01T05:30:00Z')).toEqual({ from: '2026-12-02T06:00:00.000Z', to: '2027-01-01T06:00:00.000Z' })
    const { from, to } = periodRange('month', new Date('2026-12-05T18:00:00Z'))
    expect((to - from) / 86400e3).toBe(30)
  })
})

describe('ranking ties', () => {
  const at = (iso) => new Date(iso)
  const row = (username, value, lastSent, firstSent = lastSent) => ({ user: { _id: username, username }, value, lastSent: at(lastSent), firstSent: at(firstSent) })

  it('puts whoever sent first ahead on a tie, then the earliest first item, then the username', () => {
    const rows = [
      row('ana', 2, '2026-11-25T10:00:00Z', '2026-11-24T10:00:00Z'),
      row('zoe', 2, '2026-11-25T09:00:00Z', '2026-11-25T08:00:00Z'),
      row('beto', 3, '2026-11-28T00:00:00Z'),
      row('caro', 2, '2026-11-25T10:00:00Z', '2026-11-23T10:00:00Z'),
      row('dani', 1, '2026-11-26T00:00:00Z'),
      row('eva', 1, '2026-11-26T00:00:00Z'),
    ]
    const names = (list) => list.map((r) => r.user.username)
    const expected = ['beto', 'zoe', 'caro', 'ana', 'dani', 'eva']
    expect(names([...rows].sort(compareRows))).toEqual(expected)
    // The same order whatever order the rows come in.
    expect(names([...rows].reverse().sort(compareRows))).toEqual(expected)
    expect(names([rows[3], rows[5], rows[0], rows[4], rows[1], rows[2]].sort(compareRows))).toEqual(expected)
  })
})
