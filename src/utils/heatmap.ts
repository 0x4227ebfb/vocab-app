import type { StudySession } from '../types'

export interface DailyCount {
  date: string
  count: number
}

export interface DailyStats {
  date: string
  words: number
  duration: number
  accuracy: number
}

export function computeDailyStats(sessions: StudySession[], daysBack: number = 90): DailyStats[] {
  const groups = new Map<string, { words: number; duration: number; correct: number; total: number }>()

  const now = new Date()
  const startDate = new Date(now)
  startDate.setDate(startDate.getDate() - daysBack)

  for (const session of sessions) {
    const d = new Date(session.startTime)
    if (d < startDate) continue
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const existing = groups.get(key) || { words: 0, duration: 0, correct: 0, total: 0 }
    existing.words += session.totalWords
    existing.duration += session.duration
    existing.correct += session.correctCount
    existing.total += session.totalWords
    groups.set(key, existing)
  }

  const result: DailyStats[] = []
  const cursor = new Date(startDate)
  while (cursor <= now) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
    const g = groups.get(key)
    result.push({
      date: key,
      words: g?.words || 0,
      duration: g?.duration || 0,
      accuracy: g && g.total > 0 ? Math.round((g.correct / g.total) * 100) : 0,
    })
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}

export function computeDailyActivity(
  sessions: StudySession[],
  monthsBack: number = 6
): DailyCount[] {
  const counts = new Map<string, number>()

  const now = new Date()
  const startDate = new Date()
  startDate.setMonth(now.getMonth() - monthsBack)
  startDate.setDate(1)

  for (const session of sessions) {
    const d = new Date(session.startTime)
    if (d < startDate) continue
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  const result: DailyCount[] = []
  const cursor = new Date(startDate)
  while (cursor <= now) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
    result.push({ date: key, count: counts.get(key) || 0 })
    cursor.setDate(cursor.getDate() + 1)
  }
  return result
}

export function computeWeeklyActivity(
  sessions: StudySession[],
  weeksBack: number = 26
): DailyCount[] {
  const counts = new Map<string, number>()
  const now = new Date()
  const startDate = new Date(now)
  startDate.setDate(startDate.getDate() - weeksBack * 7)

  for (const session of sessions) {
    const d = new Date(session.startTime)
    if (d < startDate) continue
    const dayOfWeek = d.getDay() || 7
    const monday = new Date(d)
    monday.setDate(d.getDate() - dayOfWeek + 1)
    const key = `${monday.getFullYear()}-${String(monday.getMonth() + 1).padStart(2, '0')}-${String(monday.getDate()).padStart(2, '0')}`
    counts.set(key, (counts.get(key) || 0) + 1)
  }

  const result: DailyCount[] = []
  const cursor = new Date(startDate)
  const dayOfWeek = cursor.getDay() || 7
  cursor.setDate(cursor.getDate() - dayOfWeek + 1)
  while (cursor <= now) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
    result.push({ date: key, count: counts.get(key) || 0 })
    cursor.setDate(cursor.getDate() + 7)
  }
  return result
}

export function getHeatmapColor(count: number): string {
  if (count === 0) return 'var(--color-bg-input)'
  if (count === 1) return 'var(--color-accent-bg)'
  if (count === 2) return 'rgba(184, 149, 106, 0.35)'
  if (count === 3) return 'rgba(184, 149, 106, 0.55)'
  return 'rgba(184, 149, 106, 0.75)'
}

export function computeStreak(sessions: StudySession[]): number {
  if (sessions.length === 0) return 0
  const dates = new Set(
    sessions.map(s => {
      const d = new Date(s.startTime)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    })
  )

  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  // Must have studied yesterday or today to have a streak
  if (!dates.has(todayKey) && !dates.has(yesterdayKey)) return 0

  let streak = dates.has(todayKey) ? 1 : 0
  const cursor = new Date(today)
  cursor.setDate(cursor.getDate() - (dates.has(todayKey) ? 1 : 2))

  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`
    if (dates.has(key)) {
      streak++
      cursor.setDate(cursor.getDate() - 1)
    } else {
      break
    }
  }
  return streak
}

export const MONTH_LABELS = [
  '1月', '2月', '3月', '4月', '5月', '6月',
  '7月', '8月', '9月', '10月', '11月', '12月',
]

export const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']
