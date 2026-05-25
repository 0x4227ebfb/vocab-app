import type { AppState, AppAction, WordBank, StudySession } from '../types'
import { generateId } from '../utils/id'
import { addDays, today } from '../utils/ebbinghaus'

export const defaultSettings = {
  wordsPerSession: 50,
  autoPronounce: true,
  soundEnabled: true,
  typingSoundEnabled: true,
  wrongMode: 'auto' as const,
}

export function createInitialState(builtinBanks: WordBank[]): AppState {
  return {
    wordBanks: builtinBanks,
    wrongBook: [],
    sessionHistory: [],
    totalStudyTime: 0,
    settings: { ...defaultSettings },
    currentQuiz: null,
  }
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {

    case 'LOAD_STATE': {
      return { ...action.payload }
    }

    case 'START_QUIZ': {
      const bank = state.wordBanks.find(b => b.id === action.payload.bankId)
      const sessionId = generateId()
      const totalWords = Math.min(action.payload.words.length, state.settings.wordsPerSession)
      const quizWords = action.payload.words.slice(0, totalWords)

      return {
        ...state,
        currentQuiz: {
          sessionId,
          bankId: action.payload.bankId,
          bankName: bank?.name ?? (action.payload.isReview ? '复习模式' : '自定义'),
          words: quizWords,
          currentIndex: 0,
          answers: [],
          startTime: new Date().toISOString(),
          totalWords,
          isReviewSession: action.payload.isReview,
        },
      }
    }

    case 'SUBMIT_ANSWER': {
      if (!state.currentQuiz) return state
      const word = state.currentQuiz.words[state.currentQuiz.currentIndex]
      const isCorrect =
        action.payload.userAnswer.toLowerCase().trim() ===
        word.english.toLowerCase().trim()
      const answered = {
        wordId: word.id,
        english: word.english,
        chinese: word.chinese,
        userAnswer: action.payload.userAnswer.trim(),
        correct: isCorrect,
        timeSpent: action.payload.timeSpent,
      }
      return {
        ...state,
        currentQuiz: {
          ...state.currentQuiz,
          answers: [...state.currentQuiz.answers, answered],
        },
      }
    }

    case 'ADVANCE_NEXT': {
      if (!state.currentQuiz) return state
      const quiz = state.currentQuiz
      const nextIdx = quiz.currentIndex + 1

      // Re-queue wrong word for in-session retry
      const lastAnswer = quiz.answers[quiz.answers.length - 1]
      const requeued = quiz.requeuedWordIds ?? []
      if (
        lastAnswer &&
        !lastAnswer.correct &&
        !requeued.includes(lastAnswer.wordId) &&
        quiz.words.filter(w => w.id === lastAnswer.wordId).length < 2
      ) {
        const word = quiz.words[quiz.currentIndex]
        const newWords = [...quiz.words, word]
        const newTotal = quiz.totalWords + 1
        if (nextIdx >= quiz.totalWords) {
          return {
            ...state,
            currentQuiz: {
              ...quiz,
              words: newWords,
              totalWords: newTotal,
              currentIndex: nextIdx,
              requeuedWordIds: [...requeued, lastAnswer.wordId],
            },
          }
        }
        return {
          ...state,
          currentQuiz: {
            ...quiz,
            words: newWords,
            totalWords: newTotal,
            currentIndex: nextIdx,
            requeuedWordIds: [...requeued, lastAnswer.wordId],
          },
        }
      }

      if (nextIdx >= quiz.totalWords) return state
      return {
        ...state,
        currentQuiz: { ...quiz, currentIndex: nextIdx },
      }
    }

    case 'APPEND_QUIZ_WORD': {
      if (!state.currentQuiz) return state
      return {
        ...state,
        currentQuiz: {
          ...state.currentQuiz,
          words: [...state.currentQuiz.words, action.payload],
          totalWords: state.currentQuiz.totalWords + 1,
        },
      }
    }

    case 'SKIP_WORD': {
      if (!state.currentQuiz) return state
      const word = state.currentQuiz.words[state.currentQuiz.currentIndex]
      const skipped = {
        wordId: word.id,
        english: word.english,
        chinese: word.chinese,
        userAnswer: '',
        correct: false,
        timeSpent: 0,
      }
      return {
        ...state,
        currentQuiz: {
          ...state.currentQuiz,
          answers: [...state.currentQuiz.answers, skipped],
        },
      }
    }

    case 'COMPLETE_QUIZ': {
      if (!state.currentQuiz) return state
      const quiz = state.currentQuiz
      const endTime = new Date().toISOString()
      const duration = Math.round(
        (Date.now() - new Date(quiz.startTime).getTime()) / 1000
      )

      // Keep only the LAST answer for each word (handles retries)
      const lastAnswerMap = new Map<string, typeof quiz.answers[number]>()
      for (const a of quiz.answers) {
        lastAnswerMap.set(a.wordId, a)
      }
      const finalAnswers = [...lastAnswerMap.values()]
      const correctCount = finalAnswers.filter(a => a.correct).length
      const wrongCount = finalAnswers.length - correctCount

      // Rebuild wrongBook from final answers (RECORD_WRONG runs during quiz
      // so we must remove quiz words first, then re-add based on final results)
      let newWrongBook = [...state.wrongBook]
      if (!quiz.isReviewSession) {
        const quizWordIds = new Set(quiz.words.map(w => w.id))
        // Preserve pre-existing records (from prior sessions) before removing
        const preExisting = new Map(
          newWrongBook
            .filter(r => quizWordIds.has(r.wordId))
            .map(r => [r.wordId, r])
        )
        newWrongBook = newWrongBook.filter(r => !quizWordIds.has(r.wordId))

        for (const a of finalAnswers) {
          if (!a.correct) {
            const word = quiz.words.find(w => w.id === a.wordId)
            if (!word) continue
            const pre = preExisting.get(word.id)
            if (pre) {
              newWrongBook.push({
                ...pre,
                errorCount: pre.errorCount + 1,
                currentStage: 0,
                nextReviewDate: '',
                lastReviewDate: today(),
                reviewHistory: [
                  ...pre.reviewHistory,
                  { date: today(), correct: false, stage: pre.currentStage },
                ],
              })
            } else {
              newWrongBook.push({
                wordId: word.id,
                english: word.english,
                chinese: word.chinese,
                pronunciation: word.pronunciation,
                bankId: quiz.bankId,
                errorCount: 1,
                currentStage: 0,
                nextReviewDate: '',
                lastReviewDate: '',
                reviewHistory: [],
              })
            }
          }
        }
        // Promote stage-0 records to stage-1
        newWrongBook = newWrongBook.map(r => {
          if (r.currentStage === 0 && r.nextReviewDate === '') {
            return { ...r, currentStage: 1, nextReviewDate: addDays(today(), 1) }
          }
          return r
        })
      }

      const session: StudySession = {
        id: quiz.sessionId,
        bankId: quiz.bankId,
        bankName: quiz.bankName,
        startTime: quiz.startTime,
        endTime,
        totalWords: quiz.totalWords,
        correctCount,
        wrongCount,
        duration,
        wordsAnswered: quiz.answers,
        isReviewSession: quiz.isReviewSession,
      }

      return {
        ...state,
        currentQuiz: null,
        totalStudyTime: state.totalStudyTime + duration,
        sessionHistory: [session, ...state.sessionHistory].slice(0, 100),
        wrongBook: newWrongBook,
      }
    }

    case 'RECORD_WRONG': {
      const { word, bankId } = action.payload
      const existingIdx = state.wrongBook.findIndex(r => r.wordId === word.id)
      let newWrongBook = [...state.wrongBook]
      if (existingIdx >= 0) {
        newWrongBook[existingIdx] = {
          ...newWrongBook[existingIdx],
          errorCount: newWrongBook[existingIdx].errorCount + 1,
          lastReviewDate: today(),
        }
      } else {
        newWrongBook.push({
          wordId: word.id,
          english: word.english,
          chinese: word.chinese,
          pronunciation: word.pronunciation,
          partOfSpeech: word.partOfSpeech,
          bankId,
          errorCount: 1,
          currentStage: 0,
          nextReviewDate: '',
          lastReviewDate: '',
          reviewHistory: [],
        })
      }
      return { ...state, wrongBook: newWrongBook }
    }

    case 'REVIEW_WORD': {
      const idx = state.wrongBook.findIndex(r => r.wordId === action.payload.wordId)
      if (idx < 0) return state
      const rec = state.wrongBook[idx]
      const newWrongBook = [...state.wrongBook]

      if (action.payload.correct) {
        const newStage = rec.currentStage + 1
        const maxStage = rec.errorCount >= 5 ? 4 : 6
        if (newStage > maxStage) {
          newWrongBook.splice(idx, 1)
        } else {
          const baseIntervals = [1, 2, 4, 7, 15, 30]
          const fastIntervals = [1, 1, 2, 3, 7, 14]
          const boostIntervals = [1, 1, 1, 2, 3, 7]
          const intervals = rec.errorCount >= 5 ? boostIntervals : rec.errorCount >= 3 ? fastIntervals : baseIntervals
          newWrongBook[idx] = {
            ...rec,
            currentStage: newStage,
            nextReviewDate: addDays(today(), intervals[newStage - 1] ?? 30),
            lastReviewDate: today(),
            reviewHistory: [
              ...rec.reviewHistory,
              { date: today(), correct: true, stage: rec.currentStage },
            ],
          }
        }
      } else {
        newWrongBook[idx] = {
          ...rec,
          errorCount: rec.errorCount + 1,
          currentStage: 1,
          nextReviewDate: addDays(today(), 1),
          lastReviewDate: today(),
          reviewHistory: [
            ...rec.reviewHistory,
            { date: today(), correct: false, stage: rec.currentStage },
          ],
        }
      }
      return { ...state, wrongBook: newWrongBook }
    }

    case 'CREATE_BANK': {
      const newBank: WordBank = {
        id: generateId(),
        name: action.payload.name,
        description: action.payload.description,
        words: [],
        isBuiltin: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      return { ...state, wordBanks: [...state.wordBanks, newBank] }
    }

    case 'UPDATE_BANK': {
      return {
        ...state,
        wordBanks: state.wordBanks.map(b =>
          b.id === action.payload.bankId
            ? {
                ...b,
                name: action.payload.name,
                description: action.payload.description,
                updatedAt: Date.now(),
              }
            : b
        ),
      }
    }

    case 'DELETE_BANK': {
      return {
        ...state,
        wordBanks: state.wordBanks.filter(b => b.id !== action.payload.bankId),
      }
    }

    case 'ADD_WORD': {
      const newWord = {
        ...action.payload.word,
        id: generateId(),
      }
      return {
        ...state,
        wordBanks: state.wordBanks.map(b =>
          b.id === action.payload.bankId
            ? { ...b, words: [...b.words, newWord], updatedAt: Date.now() }
            : b
        ),
      }
    }

    case 'EDIT_WORD': {
      return {
        ...state,
        wordBanks: state.wordBanks.map(b =>
          b.id === action.payload.bankId
            ? {
                ...b,
                words: b.words.map(w =>
                  w.id === action.payload.word.id ? action.payload.word : w
                ),
                updatedAt: Date.now(),
              }
            : b
        ),
      }
    }

    case 'DELETE_WORD': {
      return {
        ...state,
        wordBanks: state.wordBanks.map(b =>
          b.id === action.payload.bankId
            ? {
                ...b,
                words: b.words.filter(w => w.id !== action.payload.wordId),
                updatedAt: Date.now(),
              }
            : b
        ),
      }
    }

    case 'UPDATE_TOTAL_TIME': {
      return { ...state, totalStudyTime: state.totalStudyTime + action.payload.seconds }
    }

    case 'UPDATE_SETTINGS': {
      return { ...state, settings: { ...state.settings, ...action.payload } }
    }

    case 'ADD_SESSION': {
      return {
        ...state,
        sessionHistory: [action.payload, ...state.sessionHistory].slice(0, 100),
        totalStudyTime: state.totalStudyTime + action.payload.duration,
      }
    }

    case 'RESET_PROGRESS': {
      return {
        ...state,
        wrongBook: [],
        sessionHistory: [],
        totalStudyTime: 0,
      }
    }

    default:
      return state
  }
}
