import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'
import { useTimer } from '../hooks/useTimer'
import { useAudio } from '../hooks/useAudio'
import { speak } from '../utils/speech'
import { shuffle } from '../utils/shuffle'
import { generateId } from '../utils/id'
import type { Word, StudySession, AnsweredWord } from '../types'
import Confetti from '../components/confetti/Confetti'

type DictStatus = 'listening' | 'typing' | 'correct' | 'wrong' | 'done'

export default function DictationPage() {
  const { bankId } = useParams<{ bankId: string }>()
  const navigate = useNavigate()
  const { state, dispatch } = useAppContext()
  const { elapsed, start: startTimer, pause: pauseTimer, reset: resetTimer } = useTimer()
  const { click, ding, buzz } = useAudio()

  const [words, setWords] = useState<Word[]>([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<DictStatus>('listening')
  const [answers, setAnswers] = useState<AnsweredWord[]>([])
  const [showConfetti, setShowConfetti] = useState(false)
  const [replayCount, setReplayCount] = useState(0)
  const [sessionId] = useState(() => generateId())
  const [startTime] = useState(() => new Date().toISOString())

  const inputRef = useRef<HTMLInputElement>(null)
  const elapsedRef = useRef(elapsed)
  elapsedRef.current = elapsed

  // Save elapsed time when exiting mid-dictation
  useEffect(() => {
    return () => {
      if (status !== 'done' && elapsedRef.current > 5) {
        dispatch({ type: 'UPDATE_TOTAL_TIME', payload: { seconds: elapsedRef.current } })
      }
    }
  }, [sessionId, status])

  // Load words
  useEffect(() => {
    if (!bankId || words.length > 0) return
    const bank = state.wordBanks.find(b => b.id === bankId)
    if (!bank || bank.words.length === 0) {
      navigate('/')
      return
    }
    const selected = shuffle(bank.words).slice(0, state.settings.wordsPerSession)
    setWords(selected)
  }, [bankId])

  // Start timer and auto-pronounce
  useEffect(() => {
    if (words.length > 0 && elapsed === 0) {
      startTimer()
    }
  }, [words.length])

  useEffect(() => {
    if (words.length > 0 && status === 'listening') {
      const t = setTimeout(() => {
        speak(words[currentIdx].english)
        setStatus('typing')
      }, 600)
      return () => clearTimeout(t)
    }
  }, [currentIdx, status, words])

  // Focus input
  useEffect(() => {
    if (status === 'typing' || status === 'wrong') {
      setTimeout(() => inputRef.current?.focus(), 150)
    }
  }, [status, currentIdx])

  const currentWord = words[currentIdx]
  const isLastWord = currentIdx >= words.length - 1
  const progress = words.length > 0 ? ((currentIdx + 1) / words.length) * 100 : 0

  const handleSubmit = useCallback(() => {
    if (!currentWord || !input.trim() || (status !== 'typing' && status !== 'wrong')) return

    const isCorrect = input.toLowerCase().trim() === currentWord.english.toLowerCase().trim()

    const answered: AnsweredWord = {
      wordId: currentWord.id,
      english: currentWord.english,
      chinese: currentWord.chinese,
      userAnswer: input.trim(),
      correct: isCorrect,
      timeSpent: 0,
    }

    setAnswers(prev => [...prev, answered])

    if (isCorrect) {
      setStatus('correct')
      ding()
      setTimeout(() => advanceWord(), 800)
    } else {
      buzz()
      setStatus('wrong')
      setInput('')
      setTimeout(() => {
        setStatus('typing')
      }, 2000)
    }
  }, [currentWord, input, status])

  const handleReplay = useCallback(() => {
    if (currentWord) {
      speak(currentWord.english)
      setReplayCount(c => c + 1)
    }
  }, [currentWord])

  const handleSkip = useCallback(() => {
    if (!currentWord || status !== 'typing') return

    const answered: AnsweredWord = {
      wordId: currentWord.id,
      english: currentWord.english,
      chinese: currentWord.chinese,
      userAnswer: '',
      correct: false,
      timeSpent: 0,
    }
    setAnswers(prev => [...prev, answered])
    buzz()
    setStatus('wrong')
    setTimeout(() => advanceWord(), 1000)
  }, [currentWord, status])

  const advanceWord = useCallback(() => {
    if (isLastWord) {
      pauseTimer()
      setStatus('done')

      const endTime = new Date().toISOString()
      const duration = Math.round((Date.now() - new Date(startTime).getTime()) / 1000)
      const finalAnswers = new Map<string, AnsweredWord>()
      for (const a of answers) {
        finalAnswers.set(a.wordId, a)
      }
      const uniqueAnswers = [...finalAnswers.values()]
      const correctCount = uniqueAnswers.filter(a => a.correct).length

      const session: StudySession = {
        id: sessionId,
        bankId: bankId || '',
        bankName: state.wordBanks.find(b => b.id === bankId)?.name || '听写模式',
        startTime,
        endTime,
        totalWords: words.length,
        correctCount,
        wrongCount: words.length - correctCount,
        duration,
        wordsAnswered: answers,
        isReviewSession: false,
      }

      dispatch({ type: 'ADD_SESSION', payload: session })

      const accuracy = words.length > 0 ? Math.round((correctCount / words.length) * 100) : 0
      if (accuracy >= 70) {
        setShowConfetti(true)
      }
    } else {
      setCurrentIdx(i => i + 1)
      setInput('')
      setStatus('listening')
      setReplayCount(0)
    }
  }, [isLastWord, answers, words, sessionId, startTime, bankId])

  // Tab key to replay
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && currentWord && (status === 'typing' || status === 'wrong')) {
        e.preventDefault()
        handleReplay()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [currentWord, status, handleReplay])

  if (words.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center animate-breathe text-[var(--color-text-muted)]">加载中…</div>
      </div>
    )
  }

  // ── Result ──
  if (status === 'done') {
    const finalMap = new Map<string, AnsweredWord>()
    for (const a of answers) { finalMap.set(a.wordId, a) }
    const unique = [...finalMap.values()]
    const correctCount = unique.filter(a => a.correct).length
    const accuracy = words.length > 0 ? Math.round((correctCount / words.length) * 100) : 0
    const wrongAnswers = unique.filter(a => !a.correct)

    return (
      <div className="max-w-lg mx-auto px-5 py-10 animate-scale-in">
        <Confetti active={showConfetti} intensity={accuracy >= 90 ? 'high' : 'medium'} />

        <div className="text-center mb-10">
          <div className="text-6xl mb-5">{accuracy >= 90 ? '🎧' : accuracy >= 70 ? '👂' : '📻'}</div>
          <h2 className="text-2xl font-semibold text-[var(--color-text)] mb-3 tracking-tight">听写完成</h2>
          <div className="text-5xl font-light text-[var(--color-accent)] mb-2 tracking-tight">
            {accuracy}<span className="text-2xl">%</span>
          </div>
          <div className="text-[var(--color-text-muted)]">
            {correctCount} / {words.length} 正确
          </div>
        </div>

        {wrongAnswers.length > 0 && (
          <div className="mb-8">
            <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-3">
              需复习 · {wrongAnswers.length} 词
            </div>
            <div className="space-y-1.5">
              {wrongAnswers.map(a => (
                <div key={a.wordId} className="flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-[var(--color-border-light)]">
                  <div>
                    <div className="text-sm font-medium text-[var(--color-accent)]">{a.english}</div>
                    <div className="text-sm text-[var(--color-text-muted)]">{a.chinese}</div>
                  </div>
                  <div className="text-xs text-[var(--color-danger)] line-through">
                    {a.userAnswer || '未答'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={() => {
              const bank = state.wordBanks.find(b => b.id === bankId)
              if (bank) {
                setWords(shuffle(bank.words).slice(0, state.settings.wordsPerSession))
                setCurrentIdx(0)
                setAnswers([])
                setInput('')
                setStatus('listening')
                resetTimer()
                startTimer()
              }
            }}
            className="flex-1 py-3.5 bg-[var(--color-text)] text-white rounded-2xl font-medium text-sm hover:bg-black transition-colors"
          >
            再来一组
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 py-3.5 bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-colors"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  // ── Active ──
  return (
    <div className="max-w-lg mx-auto px-5 min-h-[calc(100vh-3rem)] flex flex-col justify-center animate-fade-in select-none">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-6 text-xs text-[var(--color-text-muted)]">
        <button onClick={() => navigate('/')} className="hover:text-[var(--color-text)] transition-colors flex items-center gap-1">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          退出
        </button>
        <div className="flex items-center gap-4 font-mono tabular-nums">
          <span>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
          <span className="opacity-50">|</span>
          <span>听写</span>
        </div>
        <div className="font-medium text-[var(--color-text)]">
          {currentIdx + 1}/{words.length}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-[2px] bg-[var(--color-border-light)] rounded-full mb-12 overflow-hidden">
        <div className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
      </div>

      {/* Audio icon */}
      <div className="text-center mb-8">
        <button
          onClick={handleReplay}
          className="w-24 h-24 mx-auto flex items-center justify-center rounded-full bg-[var(--color-accent-bg)] text-[var(--color-accent)] hover:bg-[var(--color-accent)]/15 hover:scale-105 active:scale-95 transition-all duration-300 animate-breathe"
        >
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
          </svg>
        </button>
        <div className="text-xs text-[var(--color-text-muted)] mt-3">点击或按 Tab 重听{replayCount > 0 && ` (${replayCount})`}</div>
      </div>

      {/* Status feedback */}
      {status === 'correct' && (
        <div className="text-center mb-4 animate-scale-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded-2xl text-sm font-medium">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            正确
          </div>
        </div>
      )}

      {status === 'wrong' && (
        <div className="text-center mb-4 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-danger-bg)] text-[var(--color-danger)] rounded-2xl text-sm font-medium mb-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            正确答案
          </div>
          <div className="text-2xl font-semibold text-[var(--color-text)] tracking-tight">
            {currentWord.english}
          </div>
          <div className="text-sm text-[var(--color-text-muted)] mt-1">
            {currentWord.chinese}
            {currentWord.partOfSpeech && <span className="ml-2 text-[11px] text-[var(--color-accent)]">({currentWord.partOfSpeech})</span>}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="mb-5">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={e => {
            const v = e.target.value
            if (v.length > input.length) click()
            setInput(v)
          }}
          onKeyDown={e => {
            if (e.key === 'Enter' && input.trim() && (status === 'typing' || status === 'wrong')) handleSubmit()
          }}
          placeholder="输入你听到的单词"
          disabled={status !== 'typing' && status !== 'wrong'}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          className="w-full px-5 py-4 bg-[var(--color-bg-input)] border-2 border-transparent rounded-2xl text-lg text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] placeholder:font-light focus:border-[var(--color-accent)]/40 focus:bg-white transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-center tracking-wide"
        />
      </div>

      {/* Buttons */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={handleReplay}
          className="w-11 h-11 flex items-center justify-center rounded-2xl bg-[var(--color-bg-input)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text)] transition-all duration-200"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
          </svg>
        </button>

        <button
          onClick={handleSubmit}
          disabled={!input.trim() || (status !== 'typing' && status !== 'wrong')}
          className="flex-1 py-3.5 bg-[var(--color-text)] text-white rounded-2xl font-medium text-sm hover:bg-black transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed active:scale-[0.98]"
        >
          确认
        </button>

        <button
          onClick={handleSkip}
          disabled={status !== 'typing'}
          className="px-5 py-3.5 bg-[var(--color-bg-input)] text-[var(--color-text-muted)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-all duration-200 disabled:opacity-30 active:scale-[0.98]"
        >
          跳过
        </button>
      </div>
    </div>
  )
}
