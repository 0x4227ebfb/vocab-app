import { useState, useRef, useCallback, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { speakingTopics } from '../data/ielts-speaking'
import { speak, isSpeechAvailable } from '../utils/speech'

function formatTime(s: number): string {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${String(sec).padStart(2, '0')}`
}

export default function SpeakingTopicPage() {
  const { topicId } = useParams<{ topicId: string }>()
  const navigate = useNavigate()

  const topic = speakingTopics.find(t => t.id === topicId)

  const [showAnswer, setShowAnswer] = useState(false)
  const [prepTime, setPrepTime] = useState(topic?.prepTimeSeconds ?? 0)
  const [speakTime, setSpeakTime] = useState(topic?.speakTimeSeconds ?? 0)
  const [phase, setPhase] = useState<'idle' | 'prep' | 'speaking' | 'done'>('idle')
  const [showTranslation, setShowTranslation] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)

  const speechAvailable = isSpeechAvailable()

  const prepTimer = useRef<ReturnType<typeof setInterval>>(undefined)
  const speakTimer = useRef<ReturnType<typeof setInterval>>(undefined)

  const clearTimers = useCallback(() => {
    if (prepTimer.current) clearInterval(prepTimer.current)
    if (speakTimer.current) clearInterval(speakTimer.current)
  }, [])

  useEffect(() => {
    return clearTimers
  }, [clearTimers])

  if (!topic) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <div className="text-[var(--color-text-muted)] mb-4">话题未找到</div>
        <button onClick={() => navigate('/speaking')} className="text-[var(--color-accent)] text-sm">
          返回列表 →
        </button>
      </div>
    )
  }

  const hasTimer = topic.prepTimeSeconds && topic.speakTimeSeconds

  const startPractice = () => {
    if (!hasTimer) return
    setPhase('prep')
    setPrepTime(topic.prepTimeSeconds!)
    setSpeakTime(topic.speakTimeSeconds!)
    setShowAnswer(false)

    prepTimer.current = setInterval(() => {
      setPrepTime(t => {
        if (t <= 1) {
          clearInterval(prepTimer.current)
          setPhase('speaking')
          speakTimer.current = setInterval(() => {
            setSpeakTime(s => {
              if (s <= 1) {
                clearInterval(speakTimer.current)
                setPhase('done')
                return 0
              }
              return s - 1
            })
          }, 1000)
          return 0
        }
        return t - 1
      })
    }, 1000)
  }

  const resetPractice = () => {
    clearTimers()
    setPhase('idle')
    setPrepTime(topic.prepTimeSeconds ?? 0)
    setSpeakTime(topic.speakTimeSeconds ?? 0)
  }

  const speakModelAnswer = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(topic.modelAnswer)
    utterance.lang = 'en-US'
    utterance.rate = 0.85
    utterance.onend = () => setIsSpeaking(false)
    utterance.onerror = () => setIsSpeaking(false)
    setIsSpeaking(true)
    window.speechSynthesis.speak(utterance)
  }

  const categoryColors: Record<string, string> = {
    part1: 'bg-[var(--color-success-bg)] text-[var(--color-success)]',
    part2: 'bg-[var(--color-accent-bg)] text-[var(--color-accent)]',
    part3: 'bg-[var(--color-danger-bg)] text-[var(--color-danger)]',
  }

  return (
    <div className="max-w-lg mx-auto px-5 py-8 animate-fade-up">
      {/* Category badge */}
      <div className="flex items-center justify-between mb-6">
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${categoryColors[topic.category]}`}>
          {topic.categoryLabel}
        </span>
        <button
          onClick={() => navigate('/speaking')}
          className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
        >
          ← 返回题目列表
        </button>
      </div>

      {/* Title */}
      <h1 className="text-xl font-semibold text-[var(--color-text)] mb-6 tracking-tight">{topic.title}</h1>

      {/* Timer section (Part 2 only) */}
      {hasTimer && (
        <div className="mb-6">
          {phase === 'idle' && (
            <button
              onClick={startPractice}
              className="w-full py-3.5 bg-[var(--color-accent)] text-white rounded-2xl font-medium text-sm hover:opacity-90 transition-all active:scale-[0.98]"
            >
              开始计时练习
            </button>
          )}
          {(phase === 'prep' || phase === 'speaking') && (
            <div className="p-5 bg-white rounded-2xl border border-[var(--color-border-light)] text-center">
              <div className="text-xs text-[var(--color-text-muted)] mb-2 uppercase tracking-widest">
                {phase === 'prep' ? '准备时间' : '回答时间'}
              </div>
              <div className={`text-5xl font-mono font-light tracking-tight tabular-nums ${phase === 'speaking' && speakTime <= 30 ? 'text-[var(--color-danger)]' : 'text-[var(--color-text)]'}`}>
                {phase === 'prep' ? formatTime(prepTime) : formatTime(speakTime)}
              </div>
              <button
                onClick={resetPractice}
                className="mt-3 text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
              >
                重置计时器
              </button>
            </div>
          )}
          {phase === 'done' && (
            <div className="p-5 bg-[var(--color-success-bg)] rounded-2xl text-center animate-scale-in">
              <div className="text-lg font-medium text-[var(--color-success)] mb-1">练习完成!</div>
              <div className="text-sm text-[var(--color-text-muted)] mb-3">你已经完成了回答</div>
              <button
                onClick={resetPractice}
                className="px-4 py-2 bg-white rounded-xl text-sm text-[var(--color-text)] hover:shadow-sm transition-all"
              >
                再练一次
              </button>
            </div>
          )}
        </div>
      )}

      {/* Prompt */}
      <div className="p-5 bg-white rounded-2xl border border-[var(--color-border-light)] mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">题目</span>
          {speechAvailable && (
            <button
              onClick={() => speak(topic.prompt, 'en-US')}
              className="w-7 h-7 flex items-center justify-center rounded-full bg-[var(--color-bg-input)] text-[var(--color-accent)] hover:bg-[var(--color-accent-bg)] transition-all duration-200"
              title="朗读题目"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
              </svg>
            </button>
          )}
        </div>
        <div className="text-sm text-[var(--color-text)] leading-relaxed whitespace-pre-line">
          {topic.prompt}
        </div>
      </div>

      {/* Tips */}
      <div className="mb-6">
        <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-3 px-1">答题提示</div>
        <div className="space-y-1.5">
          {topic.tips.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 px-4 py-2.5 bg-white rounded-xl border border-[var(--color-border-light)] text-sm text-[var(--color-text-secondary)]">
              <span className="text-[var(--color-accent)] shrink-0 mt-0.5">•</span>
              {tip}
            </div>
          ))}
        </div>
      </div>

      {/* Model answer toggle */}
      <div className="mb-6">
        {!showAnswer ? (
          <button
            onClick={() => setShowAnswer(true)}
            className="w-full py-3.5 bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] rounded-2xl font-medium text-sm hover:bg-[var(--color-bg-hover)] transition-colors"
          >
            显示范例回答
          </button>
        ) : (
          <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest">范例回答</span>
                {speechAvailable && (
                  <button
                    onClick={speakModelAnswer}
                    className={`w-7 h-7 flex items-center justify-center rounded-full transition-all duration-200 ${isSpeaking ? 'bg-[var(--color-accent)] text-white' : 'bg-[var(--color-bg-input)] text-[var(--color-accent)] hover:bg-[var(--color-accent-bg)]'}`}
                    title={isSpeaking ? '停止朗读' : '朗读范例'}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                      {isSpeaking ? (
                        <>
                          <line x1="23" y1="9" x2="17" y2="15"/>
                          <line x1="17" y1="9" x2="23" y2="15"/>
                        </>
                      ) : (
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                      )}
                    </svg>
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowAnswer(false)}
                className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text)] transition-colors"
              >
                隐藏
              </button>
            </div>
            <div className="p-5 bg-white rounded-2xl border border-[var(--color-border-light)] mb-3">
              <div className="text-sm text-[var(--color-text)] leading-relaxed whitespace-pre-line">
                {topic.modelAnswer}
              </div>
            </div>
            <button
              onClick={() => setShowTranslation(v => !v)}
              className="text-xs text-[var(--color-accent)] hover:underline px-1"
            >
              {showTranslation ? '隐藏中文翻译' : '查看中文翻译'}
            </button>
            {showTranslation && (
              <div className="mt-2 p-5 bg-[var(--color-accent-bg)]/50 rounded-2xl text-sm text-[var(--color-text-secondary)] leading-relaxed whitespace-pre-line animate-fade-in">
                {topic.modelAnswerCn}
              </div>
            )}

            {/* Key vocabulary */}
            <div className="mt-4">
              <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-2 px-1">关键词汇</div>
              <div className="flex flex-wrap gap-2">
                {topic.keyVocabulary.map((v, i) => (
                  <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--color-accent-bg)] text-[var(--color-accent)] rounded-full text-xs">
                    <span className="font-medium">{v.word}</span>
                    <span className="opacity-60">{v.meaning}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Follow-up questions */}
            {topic.followUpQuestions && topic.followUpQuestions.length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-widest mb-2 px-1">延伸思考</div>
                <div className="space-y-1.5">
                  {topic.followUpQuestions.map((q, i) => (
                    <div key={i} className="px-4 py-2.5 bg-white rounded-xl border border-[var(--color-border-light)] text-sm text-[var(--color-text-secondary)]">
                      {q}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
