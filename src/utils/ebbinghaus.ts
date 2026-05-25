import type { WrongRecord } from '../types'

export const INTERVALS = [1, 2, 4, 7, 15, 30]

export const STAGE_LABELS = [
  '未安排',
  '第1天',
  '第2天',
  '第4天',
  '第7天',
  '第15天',
  '第30天',
]

export function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function getWordsDueForReview(wrongBook: WrongRecord[]): WrongRecord[] {
  const todayStr = today()
  return wrongBook.filter(
    r => r.currentStage > 0 && r.nextReviewDate <= todayStr
  )
}

export function getDueCount(wrongBook: WrongRecord[]): number {
  return getWordsDueForReview(wrongBook).length
}
