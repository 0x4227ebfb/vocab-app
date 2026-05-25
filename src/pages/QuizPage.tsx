import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'
import { useTimer } from '../hooks/useTimer'
import { useAudio } from '../hooks/useAudio'
import { useSpeech } from '../hooks/useSpeech'
import MascotBubble from '../components/mascot/MascotBubble'
import Confetti from '../components/confetti/Confetti'

type QuizStatus = 'active' | 'correct' | 'wrong' | 'done'

export default function QuizPage() {
  const { bankId } = useParams<{ bankId: string }>()
  const navigate = useNavigate()
  const { state, dispatch, startQuiz } = useAppContext()
  const { elapsed, start: startTimer, pause: pauseTimer, reset: resetTimer } = useTimer()
  const { click, ding, buzz, complete } = useAudio()
  const { pronounce, available } = useSpeech()

  const [input, setInput] = useState('')
  const [status, setStatus] = useState<QuizStatus>('active')
  const [showFeedback, setShowFeedback] = useState(false)
  const [lastWrong, setLastWrong] = useState('')
  const [showMascot, setShowMascot] = useState(false)
  const [showConfetti, setShowConfetti] = useState(false)
  const [showPrevModal, setShowPrevModal] = useState(false)
  const [wordStartTime, setWordStartTime] = useState(Date.now())
  const inputRef = useRef<HTMLInputElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const elapsedAtCompleteRef = useRef(0)
  const elapsedRef = useRef(elapsed)
  elapsedRef.current = elapsed

  // Save elapsed time when exiting mid-quiz (cleanup fires on unmount)
  useEffect(() => {
    elapsedAtCompleteRef.current = 0
    return () => {
      if (state.currentQuiz && elapsedRef.current > 5 && elapsedAtCompleteRef.current === 0) {
        dispatch({ type: 'UPDATE_TOTAL_TIME', payload: { seconds: elapsedRef.current } })
      }
    }
  }, [state.currentQuiz?.sessionId])

  // Start quiz
  useEffect(() => {
    if (!state.currentQuiz && bankId) {
      const isReview = bankId === 'review'
      startQuiz(bankId, isReview)
    }
  }, [state.currentQuiz, bankId, startQuiz])

  useEffect(() => {
    if (state.currentQuiz && elapsed === 0) {
      startTimer()
      setWordStartTime(Date.now())
    }
  }, [state.currentQuiz?.sessionId])

  useEffect(() => {
    if (status === 'active' || status === 'wrong') {
      setTimeout(() => inputRef.current?.focus(), 200)
    }
  }, [status, state.currentQuiz?.currentIndex])

  // Auto-pronounce on new word
  useEffect(() => {
    if (state.currentQuiz && state.settings.autoPronounce && available && status === 'active') {
      const word = state.currentQuiz.words[state.currentQuiz.currentIndex]
      if (word) pronounce(word.english)
    }
  }, [state.currentQuiz?.currentIndex, state.currentQuiz?.sessionId])

  // Tab key to pronounce
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && state.currentQuiz && status === 'active') {
        e.preventDefault()
        const word = state.currentQuiz.words[state.currentQuiz.currentIndex]
        if (word) pronounce(word.english)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [state.currentQuiz, status, pronounce])

  const quiz = state.currentQuiz

  if (!quiz) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center animate-breathe text-[var(--color-text-muted)]">加载中…</div>
      </div>
    )
  }

  const currentWord = quiz.words[quiz.currentIndex]
  const isLastWord = quiz.currentIndex >= quiz.totalWords - 1
  const progress = ((quiz.currentIndex + 1) / quiz.totalWords) * 100

  const handleSubmit = () => {
    if (!input.trim() || (status !== 'active' && status !== 'wrong') || showFeedback) return
    const timeSpent = Math.round((Date.now() - wordStartTime) / 1000)
    const isCorrect = input.toLowerCase().trim() === currentWord.english.toLowerCase().trim()

    dispatch({ type: 'SUBMIT_ANSWER', payload: { userAnswer: input, timeSpent } })

    if (isCorrect) {
      setStatus('correct')
      ding()
      setShowMascot(true)
      advanceTimerRef.current = setTimeout(() => advanceWord(), 1500)
    } else {
      buzz()
      setLastWrong(input.trim())
      setStatus('wrong')
      setInput('')
      setShowFeedback(true)
      setShowMascot(true)
      dispatch({ type: 'RECORD_WRONG', payload: { word: currentWord, bankId: quiz.bankId } })
      if (available) pronounce(currentWord.english)
      if (state.settings.wrongMode === 'auto') {
        advanceTimerRef.current = setTimeout(() => advanceWord(), 1200)
      } else {
        advanceTimerRef.current = setTimeout(() => {
          setShowMascot(false)
          setShowFeedback(false)
        }, 1500)
      }
    }
  }

  const handleSkip = () => {
    if (status !== 'active') return
    dispatch({ type: 'SKIP_WORD' })
    dispatch({ type: 'RECORD_WRONG', payload: { word: currentWord, bankId: quiz.bankId } })
    buzz()
    setLastWrong('')
    setStatus('wrong')
    setShowFeedback(true)
    setShowMascot(true)
    if (available) pronounce(currentWord.english)
    advanceTimerRef.current = setTimeout(() => advanceWord(), 1200)
  }

  const advanceWord = () => {
    const lastAnswer = quiz.answers[quiz.answers.length - 1]
    const requeued = quiz.requeuedWordIds ?? []
    const shouldRequeue = lastAnswer && !lastAnswer.correct &&
      !requeued.includes(lastAnswer.wordId) &&
      quiz.words.filter(w => w.id === lastAnswer.wordId).length < 2

    if (isLastWord && !shouldRequeue) {
      pauseTimer()
      elapsedAtCompleteRef.current = elapsed
      dispatch({ type: 'COMPLETE_QUIZ' })
      complete()
      setStatus('done')
      const finalAnswers = new Map<string, typeof quiz.answers[number]>()
      for (const a of [...quiz.answers, { wordId: currentWord.id, english: currentWord.english, chinese: currentWord.chinese, userAnswer: input, correct: status === 'correct', timeSpent: 0 }]) {
        finalAnswers.set(a.wordId, a)
      }
      const correctCount = [...finalAnswers.values()].filter(a => a.correct).length
      const accuracy = quiz.totalWords > 0 ? Math.round((correctCount / quiz.totalWords) * 100) : 0
      if (accuracy >= 70) {
        setShowConfetti(true)
      }
    } else {
      dispatch({ type: 'ADVANCE_NEXT' })
      setInput('')
      setStatus('active')
      setShowFeedback(false)
      setShowMascot(false)
      setLastWrong('')
      setWordStartTime(Date.now())
    }
  }

  const prevAnswer = quiz.currentIndex > 0 ? quiz.answers[quiz.currentIndex - 1] : null
  const prevWord = quiz.currentIndex > 0 ? quiz.words[quiz.currentIndex - 1] : null

  // ── Result view ──

  if (status === 'done') {
    // Keep only the last answer per word (handles retries)
    const lastAnswerMap = new Map<string, typeof quiz.answers[number]>()
    for (const a of quiz.answers) {
      lastAnswerMap.set(a.wordId, a)
    }
    const finalAnswers = [...lastAnswerMap.values()]
    const correctCount = finalAnswers.filter(a => a.correct).length
    const accuracy = quiz.totalWords > 0 ? Math.round((correctCount / quiz.totalWords) * 100) : 0
    const wrongWords = finalAnswers.filter(a => !a.correct)
    const session = state.sessionHistory[0]
    const emoji = accuracy >= 90 ? '🌟' : accuracy >= 70 ? '👏' : accuracy >= 50 ? '💪' : '📖'

    return (
      <div className="max-w-lg mx-auto px-5 py-10 animate-scale-in">
        <Confetti active={showConfetti} intensity={accuracy >= 90 ? 'high' : 'medium'} />
        <div className="text-center mb-10">
          <div className="text-6xl mb-5">{emoji}</div>
          <h2 className="text-2xl font-semibold text-[var(--color-text)] mb-3 tracking-tight">
            学习完成
          </h2>
          <div className="text-5xl font-light text-[var(--color-accent)] mb-2 tracking-tight">
            {accuracy}<span className="text-2xl">%</span>
          </div>
          <div className="text-[var(--color-text-muted)]">
            {correctCount} / {quiz.totalWords} 正确
            {session && <> · {Math.floor(session.duration / 60)}分{session.duration % 60}秒</>}
          </div>
        </div>

        {wrongWords.length > 0 && (
          <div className="mb-8">
            <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-3">
              需复习 · {wrongWords.length} 词
            </div>
            <div className="space-y-1.5">
              {wrongWords.map(a => (
                <div key={a.wordId} className="flex items-center justify-between px-4 py-3 bg-white rounded-xl border border-[var(--color-border-light)]">
                  <div>
                    <div className="text-sm text-[var(--color-text)]">{a.chinese}</div>
                    <div className="text-sm text-[var(--color-accent)] font-medium">{a.english}</div>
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
              if (bankId && bankId !== 'review') startQuiz(bankId)
              else startQuiz('review', true)
              setStatus('active')
              setInput('')
              resetTimer()
              startTimer()
              setWordStartTime(Date.now())
            }}
            className="flex-1 py-3.5 bg-[var(--color-text)] text-white rounded-2xl font-medium text-sm hover:bg-black transition-colors duration-300"
          >
            再来一组
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 py-3.5 bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-colors duration-300"
          >
            返回首页
          </button>
        </div>
      </div>
    )
  }

  // ── Quiz active ──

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
          <span>{Math.floor((state.totalStudyTime + elapsed) / 60)}:{String((state.totalStudyTime + elapsed) % 60).padStart(2, '0')}</span>
        </div>
        <div className="font-medium text-[var(--color-text)]">
          {quiz.currentIndex + 1}/{quiz.totalWords}
        </div>
      </div>

      {/* Thin progress bar */}
      <div className="h-[2px] bg-[var(--color-border-light)] rounded-full mb-10 overflow-hidden">
        <div
          className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Word card */}
      <div
        ref={cardRef}
        className={`relative mb-10 transition-all duration-300 ${
          status === 'wrong' ? 'animate-shake' : ''
        }`}
      >
        {/* Chinese - large */}
        <div className="text-center mb-8 animate-word-in" key={`ch-${quiz.currentIndex}`}>
          <div className="text-[2.75rem] font-semibold text-[var(--color-text)] leading-tight tracking-tight">
            {currentWord.chinese}
          </div>
          {currentWord.partOfSpeech && (
            <div className="mt-2">
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-accent-bg)] text-[var(--color-accent)]">
                {currentWord.partOfSpeech}
              </span>
            </div>
          )}
        </div>

        {/* Speaker button only */}
        <div className="flex items-center justify-center gap-3 mb-2 animate-fade-in" key={`sp-${quiz.currentIndex}`}>
          {available && (
            <button
              onClick={() => pronounce(currentWord.english)}
              className="w-9 h-9 flex items-center justify-center rounded-full bg-[var(--color-bg-input)] text-[var(--color-accent)] hover:bg-[var(--color-accent-bg)] hover:text-[var(--color-accent-light)] transition-all duration-200"
              title="按 Tab 朗读"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
              </svg>
            </button>
          )}
          <span className="text-xs text-[var(--color-text-muted)]">Tab 朗读</span>
        </div>

        {/* Feedback overlay */}
        {status === 'correct' && (
          <div className="absolute inset-0 flex items-center justify-center animate-scale-in pointer-events-none">
            <div className="flex items-center gap-2 px-5 py-2.5 bg-[var(--color-success-bg)] text-[var(--color-success)] rounded-2xl text-sm font-medium">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              正确
            </div>
          </div>
        )}

        {status === 'wrong' && showFeedback && (() => {
          const target = currentWord.english
          const typed = lastWrong
          const chars: { char: string; match: boolean }[] = []
          for (let i = 0; i < Math.max(target.length, typed.length); i++) {
            if (i < target.length && i < typed.length) {
              chars.push({ char: target[i], match: target[i].toLowerCase() === typed[i]?.toLowerCase() })
            } else if (i < target.length) {
              chars.push({ char: target[i], match: false })
            } else {
              chars.push({ char: typed[i], match: false })
            }
          }
          return (
            <div className="text-center mt-4 animate-fade-in">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-[var(--color-danger-bg)] text-[var(--color-danger)] rounded-2xl text-sm font-medium mb-3">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                再试一次
              </div>
              <div className="text-2xl font-semibold tracking-tight animate-slide-up mb-1">
                {chars.map((c, i) => (
                  <span key={i} className={c.match ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'}>{c.char}</span>
                ))}
              </div>
              {typed.length === 0 && (
                <div className="text-xl font-semibold text-[var(--color-text)] tracking-tight animate-slide-up">
                  {currentWord.english}
                </div>
              )}
            </div>
          )
        })()}
      </div>

      {/* Mascot bubble */}
      <div className="mb-5">
        <MascotBubble word={currentWord} isCorrect={status === 'correct'} visible={showMascot} />
        {showMascot && status === 'wrong' && (
          <div className="text-center mt-2 text-xs text-[var(--color-text-muted)] animate-fade-in">
            按 Enter 继续
          </div>
        )}
      </div>

      {/* Input */}
      <div className="mb-5">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => {
            const v = e.target.value
            if (v.length > input.length) click()
            setInput(v)
            if (showFeedback) setShowFeedback(false)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (showMascot && !input.trim()) {
                e.preventDefault()
                if (state.settings.wrongMode === 'manual') {
                  setShowMascot(false)
                  setShowFeedback(false)
                  return
                }
                if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current)
                advanceWord()
                return
              }
              if (input.trim() && (status === 'active' || status === 'wrong')) handleSubmit()
            }
          }}
          placeholder="输入英文单词"
          disabled={status !== 'active' && status !== 'wrong'}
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
          onClick={() => setShowPrevModal(true)}
          disabled={!prevAnswer}
          className="w-11 h-11 flex items-center justify-center rounded-2xl bg-[var(--color-bg-input)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-hover)] hover:text-[var(--color-text)] transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 17l-5-5 5-5M18 17l-5-5 5-5"/>
          </svg>
        </button>

        <button
          onClick={handleSubmit}
          disabled={!input.trim() || (status !== 'active' && status !== 'wrong')}
          className="flex-1 py-3.5 bg-[var(--color-text)] text-white rounded-2xl font-medium text-sm hover:bg-black transition-all duration-300 disabled:opacity-25 disabled:cursor-not-allowed active:scale-[0.98]"
        >
          确认
        </button>

        <button
          onClick={handleSkip}
          disabled={status !== 'active'}
          className="px-5 py-3.5 bg-[var(--color-bg-input)] text-[var(--color-text-muted)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-all duration-200 disabled:opacity-30 active:scale-[0.98]"
        >
          跳过
        </button>
      </div>

      {/* Previous word modal */}
      {showPrevModal && prevAnswer && prevWord && (
        <div
          className="fixed inset-0 z-50 bg-[var(--color-text)]/20 backdrop-blur-sm flex items-center justify-center p-5 animate-fade-in"
          onClick={() => setShowPrevModal(false)}
        >
          <div
            className="bg-white rounded-3xl p-7 w-full max-w-sm animate-scale-in shadow-[var(--color-shadow-lg)]"
            onClick={e => e.stopPropagation()}
          >
            <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-5">
              上一词回顾
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <div className="text-[var(--color-text-muted)] mb-1">释义</div>
                <div className="text-2xl font-semibold text-[var(--color-text)] tracking-tight">{prevWord.chinese}</div>
              </div>
              <div className="flex gap-6">
                <div className="flex-1">
                  <div className="text-[var(--color-text-muted)] mb-1">你的回答</div>
                  <div className={`font-medium ${prevAnswer.correct ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)] line-through'}`}>
                    {prevAnswer.userAnswer || '(空)'}
                  </div>
                </div>
                <div className="flex-1">
                  <div className="text-[var(--color-text-muted)] mb-1">正确答案</div>
                  <div className="font-semibold text-[var(--color-text)]">{prevAnswer.english}</div>
                </div>
              </div>
              <div className="pt-2 border-t border-[var(--color-border-light)]">
                <div className="text-[var(--color-text-muted)] mb-1">发音</div>
                <div className="text-[var(--color-text-secondary)] font-mono">{prevWord.pronunciation}</div>
              </div>
            </div>
            <button
              onClick={() => setShowPrevModal(false)}
              className="w-full mt-6 py-3 bg-[var(--color-bg-input)] text-[var(--color-text)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-colors"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
