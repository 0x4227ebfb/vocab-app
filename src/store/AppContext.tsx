import React, { createContext, useContext, useReducer, useEffect, useCallback, useRef } from 'react'
import type { AppState, AppAction, Word, WordBank } from '../types'
import { appReducer, createInitialState } from './reducer'
import { saveState, loadState } from '../utils/storage'
import { shuffle } from '../utils/shuffle'
import { cet4Bank } from '../data/cet4'
import { cet6Bank } from '../data/cet6'
import { ieltsBank } from '../data/ielts'

const BUILTIN_BANKS = [cet4Bank, cet6Bank, ieltsBank]

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<AppAction>
  startQuiz: (bankId: string, isReview?: boolean) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function mergeBanks(loaded: WordBank[], builtin: WordBank[]): WordBank[] {
  const custom = loaded.filter(b => !b.isBuiltin)
  // Always use fresh builtin data (allows updates)
  return [...builtin, ...custom]
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, null, () => {
    const saved = loadState()
    if (saved) {
      return {
        ...saved,
        wordBanks: mergeBanks(saved.wordBanks, BUILTIN_BANKS),
        currentQuiz: saved.currentQuiz ? restoreQuizWords(saved.currentQuiz, mergeBanks(saved.wordBanks, BUILTIN_BANKS)) : null,
      }
    }
    return createInitialState(BUILTIN_BANKS)
  })

  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => saveState(state), 500)
    return () => clearTimeout(saveTimerRef.current)
  }, [state])

  const startQuiz = useCallback((bankId: string, isReview = false) => {
    if (isReview) {
      const dueWords = state.wrongBook.filter(
        r => r.currentStage > 0 && r.nextReviewDate <= new Date().toISOString().split('T')[0]
      )
      if (dueWords.length === 0) return
      const sorted = [...dueWords].sort((a, b) => b.errorCount - a.errorCount)
      const words: Word[] = sorted.map(r => ({
        id: r.wordId,
        english: r.english,
        chinese: r.chinese,
        pronunciation: r.pronunciation,
      }))
      dispatch({ type: 'START_QUIZ', payload: { bankId: 'review', words, isReview: true } })
      return
    }

    const bank = state.wordBanks.find(b => b.id === bankId)
    if (!bank || bank.words.length === 0) return

    const selected = shuffle(bank.words).slice(0, state.settings.wordsPerSession)
    dispatch({ type: 'START_QUIZ', payload: { bankId, words: selected, isReview: false } })
  }, [state.wordBanks, state.wrongBook, state.settings.wordsPerSession])

  return (
    <AppContext.Provider value={{ state, dispatch, startQuiz }}>
      {children}
    </AppContext.Provider>
  )
}

function restoreQuizWords(quiz: NonNullable<AppState['currentQuiz']>, banks: WordBank[]): NonNullable<AppState['currentQuiz']> {
  // Try to restore words from word banks
  if (quiz.isReviewSession) {
    return quiz // review words are already denormalized in the quiz
  }
  const bank = banks.find(b => b.id === quiz.bankId)
  if (bank) {
    const words = quiz.answers.map(a => {
      const found = bank.words.find(w => w.id === a.wordId)
      return found ?? { id: a.wordId, english: a.english, chinese: a.chinese, pronunciation: '' }
    })
    return { ...quiz, words }
  }
  return quiz
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useAppContext must be used within AppProvider')
  return ctx
}
