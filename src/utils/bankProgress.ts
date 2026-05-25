import type { StudySession } from '../types'

export interface BankProgress {
  correctUnique: number
  total: number
}

export function computeBankProgress(
  sessions: StudySession[],
  bankId: string,
  totalWords: number,
): BankProgress {
  const correctWords = new Set<string>()
  for (const session of sessions) {
    if (session.bankId !== bankId) continue
    for (const answer of session.wordsAnswered) {
      if (answer.correct) {
        correctWords.add(answer.wordId)
      }
    }
  }
  return {
    correctUnique: correctWords.size,
    total: totalWords,
  }
}

export function formatProgress(p: BankProgress): string {
  if (p.total === 0) return '0%'
  return `${Math.round((p.correctUnique / p.total) * 100)}%`
}
