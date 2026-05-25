import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppContext } from '../store/AppContext'
import { getWordsDueForReview, STAGE_LABELS, today } from '../utils/ebbinghaus'
import { speak } from '../utils/speech'

type Filter = 'all' | 'due'

export default function WrongBookPage() {
  const navigate = useNavigate()
  const { state, startQuiz, dispatch } = useAppContext()
  const [filter, setFilter] = useState<Filter>('all')

  const todayStr = today()
  const dueWords = getWordsDueForReview(state.wrongBook)

  const filtered = state.wrongBook.filter(r => {
    if (filter === 'due') return r.currentStage > 0 && r.nextReviewDate <= todayStr
    return true
  })

  const dueSet = new Set(dueWords.map(r => r.wordId))
  const sorted = [...filtered].sort((a, b) => {
    const aDue = dueSet.has(a.wordId) ? 0 : 1
    const bDue = dueSet.has(b.wordId) ? 0 : 1
    if (aDue !== bDue) return aDue - bDue
    return b.errorCount - a.errorCount
  })

  return (
    <div className="max-w-lg mx-auto px-5 py-6 animate-fade-up">
      {dueWords.length > 0 && (
        <button
          onClick={() => { startQuiz('review', true); navigate('/quiz/review') }}
          className="w-full mb-3 p-5 bg-[var(--color-accent-bg)] rounded-2xl text-left hover:bg-[var(--color-accent-bg)]/80 transition-all duration-300 group"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-[var(--color-accent)]">艾宾浩斯复习</div>
              <div className="text-sm text-[var(--color-accent-light)] mt-1">{dueWords.length} 个单词待复习</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[var(--color-accent)]/10 flex items-center justify-center text-[var(--color-accent)] group-hover:bg-[var(--color-accent)]/20 transition-all">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
          </div>
        </button>
      )}

      {state.wrongBook.length > 0 && (
        <button
          onClick={() => {
            const words = state.wrongBook.map(r => ({
              id: r.wordId,
              english: r.english,
              chinese: r.chinese,
              pronunciation: r.pronunciation,
              partOfSpeech: r.partOfSpeech,
            }))
            dispatch({ type: 'START_QUIZ', payload: { bankId: 'review-all', words, isReview: true } })
            navigate('/quiz/review')
          }}
          className="w-full mb-6 p-5 bg-white rounded-2xl text-left border border-[var(--color-border-light)] hover:border-[var(--color-accent)]/30 hover:shadow-sm transition-all duration-300 group"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-[var(--color-text)]">复习全部错词</div>
              <div className="text-sm text-[var(--color-text-muted)] mt-1">{state.wrongBook.length} 个错词</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-[var(--color-bg-input)] flex items-center justify-center text-[var(--color-text-muted)] group-hover:bg-[var(--color-text)] group-hover:text-white transition-all">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            </div>
          </div>
        </button>
      )}

      <div className="flex gap-2 mb-6">
        {(['all', 'due'] as Filter[]).map(k => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              filter === k
                ? 'bg-[var(--color-text)] text-white'
                : 'bg-white text-[var(--color-text-muted)] hover:text-[var(--color-text)] border border-[var(--color-border-light)] hover:border-[var(--color-border)]'
            }`}
          >
            {k === 'all' ? '全部' : '待复习'}
            {k === 'due' && dueWords.length > 0 && (
              <span className="ml-1.5 text-xs opacity-70">{dueWords.length}</span>
            )}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-4xl mb-4">✨</div>
          <div className="text-[var(--color-text-secondary)] font-medium">错词本为空</div>
          <div className="text-sm text-[var(--color-text-muted)] mt-1">继续保持！</div>
        </div>
      ) : (
        <div className="space-y-1.5">
          {sorted.map((record, i) => (
            <div
              key={record.wordId}
              className="bg-white rounded-2xl px-5 py-4 border border-[var(--color-border-light)] hover:shadow-[var(--color-shadow-md)] hover:border-transparent transition-all duration-300"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex items-center justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    {dueSet.has(record.wordId) && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-danger)] shrink-0" title="待复习" />
                    )}
                    <span className="font-semibold text-[var(--color-text)]">{record.english}</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); speak(record.english) }}
                      className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                      </svg>
                    </button>
                  </div>
                  <div className="text-sm text-[var(--color-text-muted)]">{record.chinese}</div>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <div className="text-sm font-medium text-[var(--color-danger)]">{record.errorCount}次</div>
                  <div className="text-xs text-[var(--color-text-muted)] mt-0.5">
                    {STAGE_LABELS[record.currentStage] ?? `阶段${record.currentStage}`}
                  </div>
                </div>
              </div>
              {record.nextReviewDate && (
                <div className="mt-2 pt-2 border-t border-[var(--color-border-light)] text-xs text-[var(--color-text-muted)]">
                  下次复习：{record.nextReviewDate}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
