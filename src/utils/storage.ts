import type { AppState } from '../types'

const STORAGE_KEY = 'vocab-app-state'

export function saveState(state: AppState): void {
  try {
    // Don't persist active quiz words (they're denormalized from banks)
    const toSave = {
      ...state,
      currentQuiz: state.currentQuiz
        ? { ...state.currentQuiz, words: [] }
        : null,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave))
  } catch {
    console.warn('localStorage 存储空间不足')
  }
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AppState
  } catch {
    return null
  }
}
