// ============================================================
// Core Entities
// ============================================================

export interface RootPart {
  part: string
  meaning: string
}

export interface Word {
  id: string
  english: string
  chinese: string
  pronunciation: string
  partOfSpeech?: string
  roots?: RootPart[]
  mnemonic?: string
  collocations?: string[]
  synonyms?: string[]
}

export interface WordBank {
  id: string
  name: string
  description: string
  words: Word[]
  isBuiltin: boolean
  createdAt: number
  updatedAt: number
}

// ============================================================
// Ebbinghaus Spaced Repetition
// ============================================================

export interface ReviewEntry {
  date: string
  correct: boolean
  stage: number
}

export interface WrongRecord {
  wordId: string
  english: string
  chinese: string
  pronunciation: string
  partOfSpeech?: string
  bankId: string
  errorCount: number
  currentStage: number
  nextReviewDate: string
  lastReviewDate: string
  reviewHistory: ReviewEntry[]
}

// ============================================================
// Study Session
// ============================================================

export interface AnsweredWord {
  wordId: string
  english: string
  chinese: string
  userAnswer: string
  correct: boolean
  timeSpent: number
}

export interface StudySession {
  id: string
  bankId: string
  bankName: string
  startTime: string
  endTime: string
  totalWords: number
  correctCount: number
  wrongCount: number
  duration: number
  wordsAnswered: AnsweredWord[]
  isReviewSession: boolean
}

// ============================================================
// App Settings
// ============================================================

export interface AppSettings {
  wordsPerSession: number
  autoPronounce: boolean
  soundEnabled: boolean
  typingSoundEnabled: boolean
  wrongMode: 'auto' | 'manual'
}

// ============================================================
// Quiz State
// ============================================================

export interface CurrentQuiz {
  sessionId: string
  bankId: string
  bankName: string
  words: Word[]
  currentIndex: number
  answers: AnsweredWord[]
  startTime: string
  totalWords: number
  isReviewSession: boolean
  requeuedWordIds?: string[]
}

// ============================================================
// Top-Level State
// ============================================================

export interface AppState {
  wordBanks: WordBank[]
  wrongBook: WrongRecord[]
  sessionHistory: StudySession[]
  totalStudyTime: number
  settings: AppSettings
  currentQuiz: CurrentQuiz | null
}

// ============================================================
// Action Types for useReducer
// ============================================================

export type AppAction =
  | { type: 'LOAD_STATE'; payload: AppState }
  | { type: 'START_QUIZ'; payload: { bankId: string; words: Word[]; isReview: boolean } }
  | { type: 'SUBMIT_ANSWER'; payload: { userAnswer: string; timeSpent: number } }
  | { type: 'SKIP_WORD' }
  | { type: 'ADVANCE_NEXT' }
  | { type: 'APPEND_QUIZ_WORD'; payload: Word }
  | { type: 'COMPLETE_QUIZ' }
  | { type: 'RECORD_WRONG'; payload: { word: Word; bankId: string } }
  | { type: 'REVIEW_WORD'; payload: { wordId: string; correct: boolean } }
  | { type: 'CREATE_BANK'; payload: { name: string; description: string } }
  | { type: 'UPDATE_BANK'; payload: { bankId: string; name: string; description: string } }
  | { type: 'DELETE_BANK'; payload: { bankId: string } }
  | { type: 'ADD_WORD'; payload: { bankId: string; word: Omit<Word, 'id'> } }
  | { type: 'EDIT_WORD'; payload: { bankId: string; word: Word } }
  | { type: 'DELETE_WORD'; payload: { bankId: string; wordId: string } }
  | { type: 'UPDATE_TOTAL_TIME'; payload: { seconds: number } }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'ADD_SESSION'; payload: StudySession }
  | { type: 'RESET_PROGRESS' }

// ============================================================
// IELTS Speaking
// ============================================================

export type SpeakingCategory = 'part1' | 'part2' | 'part3'

export interface SpeakingTopic {
  id: string
  title: string
  category: SpeakingCategory
  categoryLabel: string
  prompt: string
  prepTimeSeconds?: number
  speakTimeSeconds?: number
  tips: string[]
  modelAnswer: string
  modelAnswerCn: string
  keyVocabulary: { word: string; meaning: string }[]
  followUpQuestions?: string[]
}
